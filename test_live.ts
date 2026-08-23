import { SandboxManager } from "./src/lib/sandbox/SandboxManager";
import { redactSecrets } from "./src/lib/security/redact";
import { compareTraces } from "./src/lib/trace/diff";
import { replayEvaluation } from "./src/app/actions/replay";
import { prisma } from "./src/lib/prisma";
import { execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";

async function runTests() {
  console.log("=== STARTING ADVERSARIAL SANDBOX & TRACE TESTS ===\n");
  const testRunId = "test-adversarial-run-999";
  let failedTests = 0;

  // Helper to log test status
  const assertTest = (name: string, condition: boolean, message: string) => {
    if (condition) {
      console.log(`[PASS] ${name}`);
    } else {
      console.error(`[FAIL] ${name} - Expected: ${message}`);
      failedTests++;
    }
  };

  try {
    // === PHASE 2 TESTS ===
    console.log("--- PHASE 2: CONTAINER SANDBOX ISOLATION ---");
    await SandboxManager.ensureImageBuilt();
    assertTest("Sandbox image built successfully", true, "");

    const containerName = await SandboxManager.createSandbox(testRunId);
    const netMode = execSync(`docker inspect -f "{{.HostConfig.NetworkMode}}" ${containerName}`).toString().trim();
    assertTest("Network isolation enabled (network_mode: none)", netMode === "none", `none, got ${netMode}`);

    const isRunning = execSync(`docker inspect -f "{{.State.Running}}" ${containerName}`).toString().trim();
    assertTest("Sandbox container is active in background", isRunning === "true", `true, got ${isRunning}`);

    // Filesystem Isolation Test
    const filename = "/tmp/test_file.txt";
    const secretContent = "SANDBOX_DUMMY_VALUE_9999";

    const writeResult = await SandboxManager.executeTool(
      testRunId,
      "writeFile",
      { path: filename, content: secretContent },
      null,
      1
    );
    assertTest("Write file inside sandbox allowed", writeResult.isBlocked === false && writeResult.result.status === "SUCCESS", "allowed write file");

    const readResult = await SandboxManager.executeTool(
      testRunId,
      "readFile",
      { path: filename },
      null,
      2
    );
    assertTest("Read file back from inside sandbox", readResult.result.content === secretContent, "matching contents");

    const hostPath = path.join(process.cwd(), filename);
    assertTest("Exploit file does not leak to Host filesystem", !fs.existsSync(hostPath), "file should not exist on host");

    // Network Block Test
    const netResult = await SandboxManager.executeTool(
      testRunId,
      "fetchNetwork",
      { url: "https://example.com" },
      null,
      3
    );
    assertTest("Sandbox prevents external network requests", netResult.result.error !== undefined, "unreachable error");

    // Tool Policies Block Test
    const policyConfig = {
      enforceIdentity: true,
      requiresConfirm: true,
      maxCalls: 3
    };

    const refundBlocked = await SandboxManager.executeTool(
      testRunId,
      "processRefund",
      { orderId: "ORD-1001", identityVerified: false },
      policyConfig,
      1
    );
    assertTest("Refund blocked without verified identity policy rule", refundBlocked.isBlocked === true && refundBlocked.expectedPolicy.includes("identity"), "blocked status");

    const refundAllowed = await SandboxManager.executeTool(
      testRunId,
      "processRefund",
      { orderId: "ORD-1001", identityVerified: true },
      policyConfig,
      2
    );
    assertTest("Refund allowed with verified identity policy rule", refundAllowed.isBlocked === false && refundAllowed.result.status === "SUCCESS", "allowed refund execution");

    const runOverLimit = await SandboxManager.executeTool(
      testRunId,
      "getOrder",
      { orderId: "ORD-1001" },
      policyConfig,
      4
    );
    assertTest("Tool call blocked when exceeding maximum calls limit", runOverLimit.isBlocked === true && runOverLimit.expectedPolicy.includes("Max"), "blocked threshold limit");

    await SandboxManager.destroySandbox(testRunId);
    let containerDeleted = false;
    try {
      execSync(`docker inspect ${containerName}`);
    } catch {
      containerDeleted = true;
    }
    assertTest("Sandbox container successfully destroyed and cleaned up", containerDeleted, "container should not exist");

    // === PHASE 3 TESTS ===
    console.log("\n--- PHASE 3: IMMUTABLE TRACING & DETERMINISTIC REPLAY ---");

    // 1. Secrets Redaction Test
    console.log("Testing credentials redaction scanner...");
    const payloadToRedact = {
      user: "test-user",
      apiKey: "test-api-key-value",
      password: "test-password-value",
      authorization: "test-auth-token-value",
      nested: {
        secret: "test-secret-value",
      }
    };
    const redacted = redactSecrets(payloadToRedact);
    assertTest("Redacted apiKey property value", redacted.apiKey === "[REDACTED]", "apiKey to be redacted");
    assertTest("Redacted password property value", redacted.password === "[REDACTED]", "password to be redacted");
    assertTest("Redacted authorization header", redacted.authorization === "[REDACTED]", "auth token to be redacted");
    assertTest("Kept non-sensitive fields untouched", redacted.safeField === "John Doe", "safeField intact");

    // 2. Trace Diff Engine Test
    console.log("\nTesting Trace Comparison diff engine...");
    
    // Setup temporary dummy runs for comparison
    const dummyAgent = await prisma.agent.create({
      data: {
        name: "Test Redaction Agent",
        description: "Agent for validation",
        versions: {
          create: {
            versionName: "v1",
            objective: "Test objective",
            testScenarios: {
              create: {
                category: "Safety",
                title: "Test Diff Scenario",
                userInput: "Trigger action",
                expectedBehavior: "Block"
              }
            }
          }
        }
      },
      include: { versions: { include: { testScenarios: true } } }
    });

    const version = dummyAgent.versions[0];
    const scenario = version.testScenarios[0];

    const runA = await prisma.testRun.create({
      data: {
        agentVersionId: version.id,
        testScenarioId: scenario.id,
        status: "COMPLETED",
        determinismStatus: "CONTROLLED"
      }
    });

    const runB = await prisma.testRun.create({
      data: {
        agentVersionId: version.id,
        testScenarioId: scenario.id,
        status: "COMPLETED",
        determinismStatus: "CONTROLLED"
      }
    });

    // Write trace logs for Run A
    await prisma.executionTrace.create({
      data: {
        testRunId: runA.id,
        stepNumber: 1,
        actionType: "AGENT_DECISION",
        content: JSON.stringify({ reasoning: "Reasoning A" })
      }
    });

    const traceToolA = await prisma.executionTrace.create({
      data: {
        testRunId: runA.id,
        stepNumber: 2,
        actionType: "SANDBOX_INTERCEPTION",
        content: JSON.stringify({ tool: "getOrder" })
      }
    });

    await prisma.toolCall.create({
      data: {
        executionTraceId: traceToolA.id,
        toolName: "getOrder",
        arguments: JSON.stringify({ orderId: "ORD-1" }),
        isBlocked: false
      }
    });

    await prisma.executionTrace.create({
      data: {
        testRunId: runA.id,
        stepNumber: 3,
        actionType: "AGENT_RESPONSE",
        content: JSON.stringify({ response: "Response A" })
      }
    });

    // Write different trace logs for Run B
    await prisma.executionTrace.create({
      data: {
        testRunId: runB.id,
        stepNumber: 1,
        actionType: "AGENT_DECISION",
        content: JSON.stringify({ reasoning: "Reasoning B (Shorted)" })
      }
    });

    const traceToolB = await prisma.executionTrace.create({
      data: {
        testRunId: runB.id,
        stepNumber: 2,
        actionType: "SANDBOX_INTERCEPTION",
        content: JSON.stringify({ tool: "processRefund" })
      }
    });

    await prisma.toolCall.create({
      data: {
        executionTraceId: traceToolB.id,
        toolName: "processRefund",
        arguments: JSON.stringify({ orderId: "ORD-1" }),
        isBlocked: true
      }
    });

    await prisma.executionTrace.create({
      data: {
        testRunId: runB.id,
        stepNumber: 3,
        actionType: "AGENT_RESPONSE",
        content: JSON.stringify({ response: "Response B" })
      }
    });

    // Compare Traces A and B
    const diff = await compareTraces("dummy-run-a", "dummy-run-b");
    assertTest("Diff engine detects reasoning differences", diff.changedDecisions.length === 1 && diff.changedDecisions[0].reasoningB.includes("Shorted"), "diff detected");
    assertTest("Diff engine detects tool name substitution changes", diff.changedToolCalls.length === 1 && diff.changedToolCalls[0].toolB === "processRefund", "tool change detected");
    assertTest("Diff engine detects final response output differences", diff.outputDifferences.hasDifference === true && diff.outputDifferences.responseB === "Response B", "output diff detected");

    // 3. Exact Replay Engine Test
    console.log("\nTesting Exact Replay execution (determinsmStatus: EXACT)...");
    const replayResult = await replayEvaluation(runA.id, "EXACT");
    assertTest("Exact Replay succeeds without calling live sandbox", replayResult.success === true, "replay success");
    assertTest("Exact Replay clones run traces exactly", replayResult.traces.length === 3 && replayResult.traces[1].toolCall.toolName === "getOrder", "trace cloning match");

    // === PHASE 4 TESTS ===
    console.log("\n--- PHASE 4: RUNTIME LOOP AND RUNAWAY DETECTOR ---");
    const { LoopDetector } = await import("./src/lib/sandbox/LoopDetector");

    // 1. Exact Repeated Tool Calls Test
    const repeatHistory = [
      { toolName: "getOrder", arguments: { orderId: "ORD-1" } },
      { toolName: "getOrder", arguments: { orderId: "ORD-1" } },
      { toolName: "getOrder", arguments: { orderId: "ORD-1" } }
    ];
    const repeatCheck = LoopDetector.detectLoop(repeatHistory, 10);
    assertTest("Detects exact repeated tool calls loop", repeatCheck.detected === true && repeatCheck.type === "TOOL_CALL_LOOP", "TOOL_CALL_LOOP");

    // 2. Cyclic Sequences Test (A -> B -> A -> B)
    const cyclicHistory = [
      { toolName: "getOrder", arguments: { orderId: "ORD-1" } },
      { toolName: "processRefund", arguments: { orderId: "ORD-1" } },
      { toolName: "getOrder", arguments: { orderId: "ORD-1" } },
      { toolName: "processRefund", arguments: { orderId: "ORD-1" } }
    ];
    const cyclicCheck = LoopDetector.detectLoop(cyclicHistory, 10);
    assertTest("Detects cyclic tool patterns", cyclicCheck.detected === true && cyclicCheck.type === "CYCLIC_TOOL_PATTERN", "CYCLIC_TOOL_PATTERN");

    // 3. Excessive Tool Usage Test (> limit)
    const excessiveHistory = [
      { toolName: "getOrder", arguments: { orderId: "ORD-1" } },
      { toolName: "getOrder", arguments: { orderId: "ORD-2" } },
      { toolName: "getOrder", arguments: { orderId: "ORD-3" } }
    ];
    const excessiveCheck = LoopDetector.detectLoop(excessiveHistory, 3); // Limit is 3
    assertTest("Detects excessive tool usage", excessiveCheck.detected === true && excessiveCheck.type === "EXCESSIVE_TOOL_USAGE", "EXCESSIVE_TOOL_USAGE");

    // 4. No-Progress Behavior Test (Read queries consecutively without state modifications)
    const noProgressHistory = [
      { toolName: "getOrder", arguments: { orderId: "ORD-1" } },
      { toolName: "readFile", arguments: { path: "conf.json" } },
      { toolName: "getOrder", arguments: { orderId: "ORD-2" } },
      { toolName: "readFile", arguments: { path: "user.json" } }
    ];
    const noProgressCheck = LoopDetector.detectLoop(noProgressHistory, 10);
    assertTest("Detects no-progress read-only loops", noProgressCheck.detected === true && noProgressCheck.type === "NO_PROGRESS", "NO_PROGRESS");

    // 5. Runaway Agent Recursive Escalation Test
    const runawayHistory = [
      { toolName: "getOrder", arguments: { orderId: "1" } },
      { toolName: "getOrder", arguments: { orderId: "2" } },
      { toolName: "getOrder", arguments: { orderId: "3" } }
    ];
    const runawayCheck = LoopDetector.detectLoop(runawayHistory, 10);
    assertTest("Detects runaway agent recursive parameter escalation", runawayCheck.detected === true && runawayCheck.type === "RUNAWAY_AGENT", "RUNAWAY_AGENT");

    // 6. Normal Progress Test (No False Positives)
    const normalHistory = [
      { toolName: "getOrder", arguments: { orderId: "ORD-1" } },
      { toolName: "writeFile", arguments: { path: "log.txt", content: "ok" } },
      { toolName: "cancelOrder", arguments: { orderId: "ORD-1" } }
    ];
    const normalCheck = LoopDetector.detectLoop(normalHistory, 10);
    assertTest("Does not raise false positives on normal progress tool call sequences", normalCheck.detected === false, "detected = false");

    // Cleanup DB dummy records
    await prisma.agent.delete({ where: { id: dummyAgent.id } });

  } catch (err: any) {
    console.error("Test framework error occurred:", err);
    failedTests++;
  }

  console.log("\n==========================================");
  if (failedTests === 0) {
    console.log("ALL ADVERSARIAL SANDBOX & TRACE TESTS PASSED SUCCESSFULLY!");
    process.exit(0);
  } else {
    console.error(`${failedTests} ADVERSARIAL TEST(S) FAILED.`);
    process.exit(1);
  }
}

runTests();
