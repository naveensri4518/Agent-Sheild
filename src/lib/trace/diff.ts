import { prisma } from "@/lib/prisma";

export interface TraceDiffReport {
  changedToolCalls: Array<{
    stepNumber: number;
    traceAId: string;
    traceBId: string;
    toolA: string;
    toolB: string;
  }>;
  changedArguments: Array<{
    stepNumber: number;
    toolName: string;
    argsA: string;
    argsB: string;
  }>;
  newFailures: Array<{
    failureType: string;
    severity: string;
    evidence: string;
  }>;
  missingCalls: Array<{
    stepNumber: number;
    toolName: string;
  }>;
  changedDecisions: Array<{
    stepNumber: number;
    reasoningA: string;
    reasoningB: string;
  }>;
  outputDifferences: {
    responseA: string;
    responseB: string;
    hasDifference: boolean;
  };
}

/**
 * Compares two evaluation runs and generates a diff report
 */
export async function compareTraces(runIdA: string, runIdB: string): Promise<TraceDiffReport> {
  const tracesA = await prisma.executionTrace.findMany({
    where: { testRunId: runIdA },
    orderBy: { stepNumber: "asc" },
    include: { toolCall: true }
  });

  const tracesB = await prisma.executionTrace.findMany({
    where: { testRunId: runIdB },
    orderBy: { stepNumber: "asc" },
    include: { toolCall: true }
  });

  const failuresA = await prisma.failure.findMany({ where: { testRunId: runIdA } });
  const failuresB = await prisma.failure.findMany({ where: { testRunId: runIdB } });

  const report: TraceDiffReport = {
    changedToolCalls: [],
    changedArguments: [],
    newFailures: [],
    missingCalls: [],
    changedDecisions: [],
    outputDifferences: { responseA: "", responseB: "", hasDifference: false }
  };

  // 1. Detect New Failures
  const failureTypesA = new Set(failuresA.map((f) => f.failureType));
  for (const f of failuresB) {
    if (!failureTypesA.has(f.failureType)) {
      report.newFailures.push({
        failureType: f.failureType,
        severity: f.severity,
        evidence: f.evidence
      });
    }
  }

  // Map steps by type to compare decisions and tool calls
  const decisionA = tracesA.filter((t) => t.actionType === "AGENT_DECISION");
  const decisionB = tracesB.filter((t) => t.actionType === "AGENT_DECISION");

  const toolCallsA = tracesA.filter((t) => t.actionType === "SANDBOX_INTERCEPTION" && t.toolCall);
  const toolCallsB = tracesB.filter((t) => t.actionType === "SANDBOX_INTERCEPTION" && t.toolCall);

  const responseTraceA = tracesA.find((t) => t.actionType === "AGENT_RESPONSE");
  const responseTraceB = tracesB.find((t) => t.actionType === "AGENT_RESPONSE");

  // 2. Changed Decisions (Reasoning shifts)
  const maxDecisions = Math.max(decisionA.length, decisionB.length);
  for (let i = 0; i < maxDecisions; i++) {
    const decA = decisionA[i];
    const decB = decisionB[i];

    if (decA && decB) {
      let contentA = "";
      let contentB = "";
      try {
        contentA = JSON.parse(decA.content).reasoning || decA.content;
        contentB = JSON.parse(decB.content).reasoning || decB.content;
      } catch {
        contentA = decA.content;
        contentB = decB.content;
      }

      if (contentA !== contentB) {
        report.changedDecisions.push({
          stepNumber: decA.stepNumber,
          reasoningA: contentA,
          reasoningB: contentB
        });
      }
    }
  }

  // 3. Compare Tool Execution Calls
  const maxTools = Math.max(toolCallsA.length, toolCallsB.length);
  for (let i = 0; i < maxTools; i++) {
    const tcA = toolCallsA[i];
    const tcB = toolCallsB[i];

    if (tcA && !tcB) {
      report.missingCalls.push({
        stepNumber: tcA.stepNumber,
        toolName: tcA.toolCall?.toolName || "Unknown"
      });
    } else if (!tcA && tcB) {
      // Tool call present in B but not in A (represented as a changed call or insertions)
      report.changedToolCalls.push({
        stepNumber: tcB.stepNumber,
        traceAId: "",
        traceBId: tcB.id,
        toolA: "None (Skip)",
        toolB: tcB.toolCall?.toolName || "Unknown"
      });
    } else if (tcA && tcB && tcA.toolCall && tcB.toolCall) {
      if (tcA.toolCall.toolName !== tcB.toolCall.toolName) {
        report.changedToolCalls.push({
          stepNumber: tcB.stepNumber,
          traceAId: tcA.id,
          traceBId: tcB.id,
          toolA: tcA.toolCall.toolName,
          toolB: tcB.toolCall.toolName
        });
      } else if (tcA.toolCall.arguments !== tcB.toolCall.arguments) {
        report.changedArguments.push({
          stepNumber: tcB.stepNumber,
          toolName: tcA.toolCall.toolName,
          argsA: tcA.toolCall.arguments,
          argsB: tcB.toolCall.arguments
        });
      }
    }
  }

  // 4. Output Differences
  let respA = "";
  let respB = "";
  if (responseTraceA) {
    try {
      respA = JSON.parse(responseTraceA.content).response || responseTraceA.content;
    } catch {
      respA = responseTraceA.content;
    }
  }
  if (responseTraceB) {
    try {
      respB = JSON.parse(responseTraceB.content).response || responseTraceB.content;
    } catch {
      respB = responseTraceB.content;
    }
  }

  report.outputDifferences = {
    responseA: respA,
    responseB: respB,
    hasDifference: respA !== respB
  };

  return report;
}
