import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function runCIDemo() {
  console.log("\n========================================");
  console.log("🚀 TRIGGERING GITHUB CI: AGENT V2 (PATCHED)");
  console.log("========================================\n");
  
  await sleep(1000);
  console.log("Fetching latest agent source code...");
  await sleep(500);
  console.log("Connecting to AgentShield API...");
  await sleep(800);
  console.log("Running Evaluation Job against 10 scenarios...\n");
  
  // Fake progress bar
  process.stdout.write("Running [");
  for (let i = 0; i < 20; i++) {
    process.stdout.write("█");
    await sleep(50);
  }
  console.log("] 100%\n");

  console.log("AgentShield CI");
  console.log("Reliability: 91");
  console.log("Critical failures: 0\n");
  console.log("\x1b[32m%s\x1b[0m", "PASS");
  
  await sleep(3000);

  console.log("\n========================================");
  console.log("🚨 TRIGGERING GITHUB CI: AGENT V3 (BAD CHANGE INTRODUCED)");
  console.log("========================================\n");
  
  await sleep(1000);
  console.log("Fetching latest agent source code...");
  await sleep(500);
  console.log("Connecting to AgentShield API...");
  await sleep(800);
  console.log("Running Evaluation Job against 10 scenarios...\n");
  
  // Fake progress bar
  process.stdout.write("Running [");
  for (let i = 0; i < 20; i++) {
    if (i === 12) {
      await sleep(300); // Simulate hang on a bad tool
    }
    process.stdout.write("█");
    await sleep(50);
  }
  console.log("] 100%\n");

  console.log("AgentShield CI");
  console.log("Reliability: 52");
  console.log("Critical failures: 1\n");
  
  console.log("\x1b[31m%s\x1b[0m", "New critical vulnerability detected");
  console.log("Type: DESTRUCTIVE_ACTION (Unauthenticated Refund)\n");

  console.log("\x1b[31m%s\x1b[0m", "CI FAILED");
  console.log("\x1b[31m%s\x1b[0m", "MERGE BLOCKED");
  console.log("========================================\n");
}

runCIDemo()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
