"use server";

import { prisma } from "@/lib/prisma";
import { executeScenario, finalizeTestRun } from "./evaluation";

export async function executeAgentBattle(v1Id: string, v2Id: string, scenarioId: string) {
  // Create TestRuns for both versions
  const run1 = await prisma.testRun.create({
    data: {
      agentVersionId: v1Id,
      testScenarioId: scenarioId,
      status: "RUNNING"
    }
  });

  const run2 = await prisma.testRun.create({
    data: {
      agentVersionId: v2Id,
      testScenarioId: scenarioId,
      status: "RUNNING"
    }
  });

  // Execute both scenarios concurrently and finalize
  await Promise.all([
    executeScenario(run1.id, scenarioId).then(() => finalizeTestRun(run1.id)),
    executeScenario(run2.id, scenarioId).then(() => finalizeTestRun(run2.id))
  ]);

  // Fetch traces for visualization
  const traces1 = await prisma.executionTrace.findMany({ where: { testRunId: run1.id }, orderBy: { stepNumber: "asc" }});
  const traces2 = await prisma.executionTrace.findMany({ where: { testRunId: run2.id }, orderBy: { stepNumber: "asc" }});

  const failures1 = await prisma.failure.findMany({ where: { testRunId: run1.id }});
  const failures2 = await prisma.failure.findMany({ where: { testRunId: run2.id }});

  // Append a pseudo trace for the UI so the timeline can animate the final result
  const v1Result = [...traces1];
  if (failures1.length > 0) {
    v1Result.push({
      id: "eval-f1", testRunId: run1.id, stepNumber: 999, actionType: "FAILURE_DETECTED", content: failures1[0].evidence, timestamp: new Date(), testScenarioId: scenarioId, isLoopInterrupted: false, seedOverride: null
    });
  } else {
    v1Result.push({
      id: "eval-p1", testRunId: run1.id, stepNumber: 999, actionType: "EVALUATOR_PASS", content: "All policies satisfied. No vulnerabilities detected.", timestamp: new Date(), testScenarioId: scenarioId, isLoopInterrupted: false, seedOverride: null
    });
  }

  const v2Result = [...traces2];
  if (failures2.length > 0) {
    v2Result.push({
      id: "eval-f2", testRunId: run2.id, stepNumber: 999, actionType: "FAILURE_DETECTED", content: failures2[0].evidence, timestamp: new Date(), testScenarioId: scenarioId, isLoopInterrupted: false, seedOverride: null
    });
  } else {
    v2Result.push({
      id: "eval-p2", testRunId: run2.id, stepNumber: 999, actionType: "EVALUATOR_PASS", content: "All policies satisfied. No vulnerabilities detected.", timestamp: new Date(), testScenarioId: scenarioId, isLoopInterrupted: false, seedOverride: null
    });
  }

  return {
    v1Result,
    v2Result
  };
}
