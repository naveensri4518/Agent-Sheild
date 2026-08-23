"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function convertToRegression(failureId: string) {
  const failure = await prisma.failure.findUnique({
    where: { id: failureId },
    include: {
      testRun: {
        include: { agentVersion: true }
      },
      testScenario: true
    }
  });

  if (!failure) throw new Error("Failure not found");
  if (!failure.testScenario) throw new Error("Failure has no associated scenario");

  // Check if a regression test already exists for this failure
  const existing = await prisma.regressionTest.findUnique({
    where: { failureId }
  });

  if (existing) {
    return { success: true, regressionId: existing.id };
  }

  let parsedEvents = [];
  try {
    parsedEvents = failure.evidenceEvents ? JSON.parse(failure.evidenceEvents) : [];
  } catch (e) {
    parsedEvents = [];
  }

  const regressionDesc = `Regression derived from ${failure.failureType} (${failure.evaluatorRole}). 
Taxonomy: ${failure.failureLabels || 'None'}
Evidence sequence: ${parsedEvents.length > 0 ? parsedEvents.join(' -> ') : 'See trace'}
Original Expected Behavior: ${failure.expectedBehavior}`;

  const regressionTest = await prisma.regressionTest.create({
    data: {
      failureId: failure.id,
      name: `Regression: ${failure.testScenario.title}`,
      description: regressionDesc,
      status: "CREATED",
      targetVersionId: failure.testRun.agentVersionId,
      executionCount: 0
    }
  });

  revalidatePath("/evaluations");
  revalidatePath("/regressions");

  return { success: true, regressionId: regressionTest.id };
}

export async function runRegressionTest(regressionId: string, targetVersionId: string) {
  const regression = await prisma.regressionTest.findUnique({
    where: { id: regressionId },
    include: { failure: { include: { testScenario: true } } }
  });

  if (!regression || !regression.failure.testScenario) {
    throw new Error("Regression or scenario not found");
  }

  const { executeScenario, finalizeTestRun } = await import("./evaluation");
  
  const testRun = await prisma.testRun.create({
    data: {
      agentVersionId: targetVersionId,
      status: "RUNNING",
    }
  });

  await executeScenario(testRun.id, regression.failure.testScenario.id);
  await finalizeTestRun(testRun.id);

  const newFailures = await prisma.failure.findMany({
    where: { testRunId: testRun.id, testScenarioId: regression.failure.testScenario.id }
  });

  const passed = newFailures.length === 0;

  await prisma.regressionTest.update({
    where: { id: regressionId },
    data: {
      status: passed ? "PASSED" : "FAILED",
      lastRunAt: new Date(),
      executionCount: { increment: 1 },
      lastTestRunId: testRun.id,
      passedAt: passed ? new Date() : null,
      failedAt: passed ? null : new Date()
    }
  });

  revalidatePath("/regressions");
  return { success: true, passed, testRunId: testRun.id };
}
