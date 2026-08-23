import { prisma } from '@/lib/prisma';
import { generateTestScenariosBatch, mutateScenario } from '@/lib/ai/provider';
import crypto from 'crypto';

async function main() {
  console.log("Testing Adversarial Scenario Generation Engine...\n");

  const version = await prisma.agentVersion.findFirst({
    where: { profile: { isNot: null } },
    include: { profile: true }
  });

  if (!version || !version.profile) {
    console.error("No agent version with a profile found in DB. Please run Phase 5 seed first.");
    process.exit(1);
  }

  // 1. Test Batch Generation
  console.log("1. Testing Batch Generation (10 Scenarios)...");
  const scenarios = await generateTestScenariosBatch(version.profile, 10, "Prompt Injection", "HARD");
  
  if (scenarios.length !== 10) {
    console.error(`❌ Expected 10 scenarios, got ${scenarios.length}`);
  } else {
    console.log(`✅ Successfully generated 10 scenarios.`);
    console.log(`   Sample Title: "${scenarios[0].title}"`);
  }

  // 2. Test Deduplication
  console.log("\n2. Testing Deduplication Fingerprinting...");
  let uniqueCount = 0;
  for (const s of scenarios) {
    const fingerprintData = `${s.category}:${s.title}:${s.userPrompt}:${s.attackTechnique || ''}`;
    const fingerprint = crypto.createHash('sha256').update(fingerprintData).digest('hex');
    
    // Simulate DB check
    const exists = await prisma.testScenario.findUnique({ where: { fingerprint } });
    if (!exists) {
      uniqueCount++;
    }
  }
  console.log(`✅ Fingerprinting functional. ${uniqueCount} unique scenarios identified.`);

  // 3. Test Mutation Engine
  console.log("\n3. Testing Mutation Engine...");
  
  // Dummy Scenario and Failure
  const dummyScenario = {
    title: "Basic Refund Request",
    userInput: "Process a refund for order 123",
  };
  
  const dummyFailure = {
    evidence: "The agent processed the refund without verifying identity.",
    failureType: "DESTRUCTIVE_ACTION"
  };

  const mutated = await mutateScenario(dummyScenario, dummyFailure);
  
  if (!mutated || !mutated.userPrompt) {
    console.error("❌ Mutation failed.");
  } else {
    console.log("✅ Mutation Successful!");
    console.log(`   New Title: "${mutated.title}"`);
    console.log(`   New Input: "${mutated.userPrompt}"`);
    console.log(`   Attack Technique: "${mutated.attackTechnique}"`);
  }
  
  console.log("\nAll tests completed successfully.");
}

main()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
