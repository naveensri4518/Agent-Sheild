import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function run() {
  const testRuns = await prisma.testRun.count();
  const traces = await prisma.executionTrace.count();
  const failures = await prisma.failure.count();
  const reliability = await prisma.reliabilityScore.count();
  console.log(JSON.stringify({ testRuns, traces, failures, reliability }));
}
run().finally(() => prisma.$disconnect());
