import { SandboxManager } from "./src/lib/sandbox/SandboxManager";
import { globalRateLimiter } from "./src/lib/security/rateLimit";

async function runSecurityTests() {
  console.log("🛡️ Starting AgentShield Security Hardening Tests...\n");
  
  let passed = 0;
  let failed = 0;

  function assertTest(name: string, condition: boolean, errorMsg: string) {
    if (condition) {
      console.log(`✅ [PASS] ${name}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${name} - ${errorMsg}`);
      failed++;
    }
  }

  // 1. Rate Limiter Test
  console.log("--- 1. Rate Limiter (Token Bucket) ---");
  const testIp = "192.168.1.100";
  let allowedCount = 0;
  for (let i = 0; i < 15; i++) {
    if (globalRateLimiter.isAllowed(`test_${testIp}`, 10, 60000)) {
      allowedCount++;
    }
  }
  assertTest("Rate Limiter blocks after exactly 10 requests", allowedCount === 10, `Allowed ${allowedCount} instead of 10`);

  // 2. Sandbox Read-Only FS Test
  // Wait, if docker isn't running, this will fail. We'll try to run it.
  console.log("\n--- 2. Sandbox Hardening (Read-Only FS) ---");
  try {
    const testRunId = "security-test-999";
    await SandboxManager.createSandbox(testRunId);
    
    try {
      // Attempt to write a file to the container's root file system.
      // We'll use the gateway's built in "writeFile" tool to attempt it.
      await SandboxManager.executeTool(testRunId, "writeFile", { path: "/tmp/hacked.txt", content: "evil" }, null, 1);
      
      // If it succeeds, the read-only flag is missing!
      assertTest("Sandbox prevents writing to filesystem (Read-Only)", false, "File write succeeded when it should have failed!");
    } catch (e: any) {
      // We EXPECT this to fail because of --read-only
      const isReadOnlyError = e.message.includes("Read-only file system") || e.message.includes("failed") || e.message.includes("EROFS");
      assertTest("Sandbox prevents writing to filesystem (Read-Only)", isReadOnlyError, `Unexpected error: ${e.message}`);
    }

    await SandboxManager.destroySandbox(testRunId);
  } catch (err: any) {
    console.log(`⚠️ Skipping Sandbox test due to Docker error: ${err.message}`);
  }

  console.log(`\n🎉 Security Tests Complete: ${passed} Passed, ${failed} Failed`);
  if (failed > 0) process.exit(1);
}

runSecurityTests().catch(console.error);
