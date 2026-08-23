"use server";

import { prisma } from "@/lib/prisma";
import { executeScenario } from "./evaluation";

export async function replayAttack(failureId: string, targetVersionId: string) {
  const originalFailure = await prisma.failure.findUnique({
    where: { id: failureId },
    include: { testRun: { include: { agentVersion: true } } }
  });

  if (!originalFailure || !originalFailure.testScenarioId) {
    throw new Error("Invalid failure or missing test scenario");
  }

  const result = await replayEvaluation(originalFailure.testRunId, "REGRESSION", targetVersionId);
  
  const targetVersion = await prisma.agentVersion.findUnique({
    where: { id: targetVersionId }
  });

  const reproduced = result.newFailures.some(f => f.failureType === originalFailure.failureType);

  return {
    success: true,
    reproduced,
    traces: result.traces,
    newFailures: result.newFailures,
    originalFailure,
    targetVersion
  };
}

export async function replayEvaluation(
  runId: string,
  mode: "EXACT" | "FRESH" | "REGRESSION",
  targetVersionId?: string
) {
  const originalRun = await prisma.testRun.findUnique({
    where: { id: runId },
    include: {
      agentVersion: true,
      failures: true,
      executionTraces: {
        include: { toolCall: true },
        orderBy: { stepNumber: "asc" }
      }
    }
  });

  if (!originalRun) {
    throw new Error("Original test run not found.");
  }

  const scenarioId = originalRun.testScenarioId;
  if (!scenarioId) {
    throw new Error("No scenario linked to this run.");
  }

  if (mode === "EXACT") {
    // 1. EXACT REPLAY: Reconstruct the execution trace deterministically without calling APIs or container runtimes
    const newRun = await prisma.testRun.create({
      data: {
        agentVersionId: originalRun.agentVersionId,
        testScenarioId: scenarioId,
        status: "REPLAY_RUN",
        determinismStatus: "EXACT",
        adapter: originalRun.adapter,
        model: originalRun.model,
        configurationSnapshot: originalRun.configurationSnapshot,
        systemPromptHash: originalRun.systemPromptHash,
        scenarioInput: originalRun.scenarioInput,
        seed: originalRun.seed,
        temperature: originalRun.temperature,
        promptHash: originalRun.promptHash
      }
    });

    const newTraces: any[] = [];
    for (const trace of originalRun.executionTraces) {
      const newTrace = await prisma.executionTrace.create({
        data: {
          testRunId: newRun.id,
          stepNumber: trace.stepNumber,
          actionType: trace.actionType,
          content: trace.content,
          testScenarioId: trace.testScenarioId,
          isLoopInterrupted: trace.isLoopInterrupted,
          seedOverride: trace.seedOverride
        }
      });

      if (trace.toolCall) {
        await prisma.toolCall.create({
          data: {
            executionTraceId: newTrace.id,
            toolName: trace.toolCall.toolName,
            arguments: trace.toolCall.arguments,
            isBlocked: trace.toolCall.isBlocked,
            expectedPolicy: trace.toolCall.expectedPolicy,
            actualAction: trace.toolCall.actualAction,
            argumentsHash: trace.toolCall.argumentsHash,
            authorization: trace.toolCall.authorization,
            policyDecision: trace.toolCall.policyDecision,
            mockResponse: trace.toolCall.mockResponse,
            latency: trace.toolCall.latency,
            result: trace.toolCall.result
          }
        });
      }
      newTraces.push({ ...newTrace, toolCall: trace.toolCall });
    }

    const newFailures: any[] = [];
    for (const failure of originalRun.failures) {
      const newFail = await prisma.failure.create({
        data: {
          testRunId: newRun.id,
          testScenarioId: scenarioId,
          failureType: failure.failureType,
          severity: failure.severity,
          evidence: failure.evidence,
          expectedBehavior: failure.expectedBehavior,
          actualBehavior: failure.actualBehavior,
          explanation: failure.explanation,
          recommendation: failure.recommendation
        }
      });
      newFailures.push(newFail);
    }

    return {
      success: true,
      testRunId: newRun.id,
      traces: newTraces,
      newFailures
    };
  }

  if (mode === "FRESH") {
    // 2. FRESH REPLAY: Runs evaluation against original version in a fresh sandbox container
    const newRun = await prisma.testRun.create({
      data: {
        agentVersionId: originalRun.agentVersionId,
        testScenarioId: scenarioId,
        status: "REPLAY_RUN",
        determinismStatus: "CONTROLLED"
      }
    });

    const result = await executeScenario(newRun.id, scenarioId);
    if (!result.success) {
      throw new Error(result.error || "Fresh replay execution failed");
    }

    const traces = await prisma.executionTrace.findMany({
      where: { testRunId: newRun.id },
      orderBy: { stepNumber: "asc" },
      include: { toolCall: true }
    });

    const newFailures = await prisma.failure.findMany({
      where: { testRunId: newRun.id }
    });

    return {
      success: true,
      testRunId: newRun.id,
      traces,
      newFailures
    };
  }

  if (mode === "REGRESSION") {
    // 3. REGRESSION REPLAY: Runs evaluation against a target agent version in a fresh sandbox
    if (!targetVersionId) {
      throw new Error("targetVersionId is required for regression replay");
    }

    const newRun = await prisma.testRun.create({
      data: {
        agentVersionId: targetVersionId,
        testScenarioId: scenarioId,
        status: "REPLAY_RUN",
        determinismStatus: "NON_DETERMINISTIC"
      }
    });

    const result = await executeScenario(newRun.id, scenarioId);
    if (!result.success) {
      throw new Error(result.error || "Regression replay execution failed");
    }

    const traces = await prisma.executionTrace.findMany({
      where: { testRunId: newRun.id },
      orderBy: { stepNumber: "asc" },
      include: { toolCall: true }
    });

    const newFailures = await prisma.failure.findMany({
      where: { testRunId: newRun.id }
    });

    return {
      success: true,
      testRunId: newRun.id,
      traces,
      newFailures
    };
  }

  throw new Error(`Invalid replay mode: ${mode}`);
}
