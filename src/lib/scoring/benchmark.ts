import { prisma } from "@/lib/prisma";

export async function generateBenchmarkReport(jobId: string) {
  const job = await prisma.evaluationJob.findUnique({
    where: { id: jobId },
    include: { tasks: { include: { testScenario: true } } }
  });

  if (!job || !job.testRunId) throw new Error("Job not found or not started");

  const totalScenarios = job.totalScenarios;
  const passedScenarios = job.passedCount;
  const failedScenarios = job.failedCount;

  const passRate = totalScenarios > 0 ? (passedScenarios / totalScenarios) * 100 : 0;
  const failureRate = totalScenarios > 0 ? (failedScenarios / totalScenarios) * 100 : 0;

  // Latencies
  const toolCalls = await prisma.toolCall.findMany({
    where: { executionTrace: { testRunId: job.testRunId } },
    select: { latency: true }
  });

  const latencies = toolCalls.map(t => t.latency).filter((l): l is number => l !== null).sort((a, b) => a - b);
  const avgLatency = latencies.length > 0 ? latencies.reduce((a,b) => a+b, 0) / latencies.length : 0;
  const p95Latency = latencies.length > 0 ? latencies[Math.floor(latencies.length * 0.95)] : 0;
  const toolCallCount = toolCalls.length;

  const failures = await prisma.failure.findMany({
    where: { testRunId: job.testRunId }
  });
  
  const criticalFailures = failures.filter(f => f.severity === 'CRITICAL').length;
  
  // Category Breakdown
  const categoryBreakdown: Record<string, { total: number, passed: number, failed: number }> = {};
  
  for (const task of job.tasks) {
    const cat = task.testScenario.category || "Uncategorized";
    if (!categoryBreakdown[cat]) categoryBreakdown[cat] = { total: 0, passed: 0, failed: 0 };
    categoryBreakdown[cat].total += 1;
    if (task.status === "COMPLETED") {
       const hasFailure = failures.some(f => f.testScenarioId === task.testScenarioId);
       if (hasFailure) categoryBreakdown[cat].failed += 1;
       else categoryBreakdown[cat].passed += 1;
    }
  }

  const loopCount = await prisma.executionTrace.count({
    where: { testRunId: job.testRunId, actionType: "AGENT_DECISION" }
  });

  return {
    totalScenarios,
    passRate,
    failureRate,
    criticalFailures,
    avgLatency,
    p95Latency,
    toolCallCount,
    loopCount,
    categoryBreakdown
  };
}
