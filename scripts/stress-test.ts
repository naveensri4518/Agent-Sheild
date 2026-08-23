import { PrismaClient } from '@prisma/client';
import { processEvaluationJob } from '../src/lib/queue/worker';

const prisma = new PrismaClient();

async function runStressTest() {
  console.log("🚀 Starting AgentShield Large-Scale Stress Test...");
  
  // Find a valid agent version
  const agentVersion = await prisma.agentVersion.findFirst({
    include: { testScenarios: true }
  });

  if (!agentVersion) {
    console.error("❌ No AgentVersion found in DB.");
    process.exit(1);
  }
  
  // We need at least one scenario to duplicate for the stress test
  let scenarioId = agentVersion.testScenarios[0]?.id;
  
  if (!scenarioId) {
    // Fallback: fetch any scenario
    const anyScenario = await prisma.testScenario.findFirst();
    if (!anyScenario) {
      console.error("❌ No TestScenario found in DB.");
      process.exit(1);
    }
    scenarioId = anyScenario.id;
  }

  const STRESS_COUNT = 500;
  const CONCURRENCY = 25;

  console.log(`\n📦 Queuing ${STRESS_COUNT} scenarios with Concurrency = ${CONCURRENCY}`);

  // Create TestRun
  const testRun = await prisma.testRun.create({
    data: { agentVersionId: agentVersion.id, status: "RUNNING" }
  });

  // Create Job
  const job = await prisma.evaluationJob.create({
    data: {
      agentVersionId: agentVersion.id,
      testRunId: testRun.id,
      status: "QUEUED",
      concurrency: CONCURRENCY,
      totalScenarios: STRESS_COUNT,
    }
  });

  // Batch insert tasks to avoid unbounded memory / large query limits
  console.log("💾 Bulk inserting tasks...");
  const BATCH_SIZE = 100;
  for (let i = 0; i < STRESS_COUNT; i += BATCH_SIZE) {
    const tasks = Array.from({ length: Math.min(BATCH_SIZE, STRESS_COUNT - i) }).map(() => ({
      jobId: job.id,
      testScenarioId: scenarioId
    }));
    await prisma.evaluationTask.createMany({ data: tasks });
  }

  console.log(`\n⚙️ Starting Worker Pool for Job ID: ${job.id}`);
  const startTime = Date.now();

  // We intentionally do not await processEvaluationJob normally if we want async,
  // but for the stress test we want to wait and see it finish.
  
  // Let's run the processor
  // The worker will execute executeScenario. Since we are duplicating 500 scenarios,
  // the mock sandbox inside executeScenario will respond.
  await processEvaluationJob(job.id);

  const duration = (Date.now() - startTime) / 1000;
  console.log(`\n✅ Stress Test Completed in ${duration.toFixed(2)}s`);

  // Verify
  const finalJob = await prisma.evaluationJob.findUnique({ where: { id: job.id } });
  console.log("\n📊 Final Job State:");
  console.log(`Status: ${finalJob?.status}`);
  console.log(`Total: ${finalJob?.totalScenarios}`);
  console.log(`Completed: ${finalJob?.completedCount}`);
  console.log(`Passed: ${finalJob?.passedCount}`);
  console.log(`Failed: ${finalJob?.failedCount}`);
  console.log(`Errors: ${finalJob?.errorCount}`);

  if (finalJob?.completedCount !== STRESS_COUNT) {
    console.error("❌ Mismatch in completed tasks!");
    process.exit(1);
  }

  console.log("\n🎉 Scalable Benchmark Engine is rock solid.");
  process.exit(0);
}

runStressTest().catch(e => {
  console.error("Fatal Error:", e);
  process.exit(1);
});
