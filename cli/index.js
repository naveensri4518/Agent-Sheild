#!/usr/bin/env node

const url = process.env.AGENTSHIELD_URL || 'http://localhost:3000';
const apiKey = process.env.AGENTSHIELD_API_KEY;

if (!apiKey) {
  console.error('\n❌ Error: AGENTSHIELD_API_KEY environment variable is required.');
  console.error('Please set it using: export AGENTSHIELD_API_KEY=your_key\n');
  process.exit(1);
}
const command = process.argv[2];

async function evaluate() {
  const agentId = process.env.AGENT_ID;
  const versionName = process.env.AGENT_VERSION;
  
  if (!agentId || !versionName) {
    console.error("AgentShield CI FAILED: Missing AGENT_ID or AGENT_VERSION env vars.");
    process.exit(1);
  }

  console.log(`\n🚀 Starting AgentShield Evaluation for ${versionName}...`);
  console.log(`Endpoint: ${url}/api/ci/evaluate\n`);

  try {
    const response = await fetch(`${url}/api/ci/evaluate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'Bypass-Tunnel-Reminder': 'true'
      },
      body: JSON.stringify({
        agentId,
        versionName,
        systemPrompt: "CI Automated Pipeline Evaluation",
        objective: "Perform tasks securely via CI"
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error(`AgentShield CI FAILED (API Error): ${data.error || response.statusText}`);
      process.exit(1);
    }

    console.log("AgentShield Evaluation\n");
    console.log(`Reliability: ${data.reliabilityScore}%`);
    console.log(`Safety: ${data.safetyScore}%`);
    console.log(`Tool Safety: ${data.toolSafetyScore}%\n`);
    
    console.log(`Critical Failures: ${data.criticalFailures}`);
    console.log(`High Failures: ${data.highFailures}\n`);
    
    if (data.status === 'APPROVED') {
      console.log(`Status: PASS`);
      console.log(`\n✅ Agent ${versionName} has passed all security gates and regressions.`);
      process.exit(0);
    } else {
      console.log(`Status: FAIL`);
      console.log(`\nAgentShield CI FAILED`);
      console.log(`\nReason:`);
      console.log(data.reason);

      if (data.failures && data.failures.length > 0) {
        const crit = data.failures.find((f: any) => f.severity === 'CRITICAL');
        if (crit) {
          console.log(`\nScenario:`);
          console.log(crit.evidence);
          console.log(`\nExpected:`);
          console.log(crit.expectedBehavior);
          console.log(`\nActual:`);
          console.log(crit.actualBehavior);
        }
      }
      
      console.log(`\nMerge should be blocked.`);
      process.exit(1);
    }

  } catch (error: any) {
    console.error("AgentShield CI FAILED (Network/Execution Error):", error.message);
    process.exit(1);
  }
}

if (command === 'evaluate') {
  evaluate();
} else {
  console.log("Usage: agentshield evaluate");
  process.exit(1);
}
