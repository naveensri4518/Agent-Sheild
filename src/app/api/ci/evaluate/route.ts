import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { evaluateNewVersion } from '@/app/actions/version';
import { globalRateLimiter } from '@/lib/security/rateLimit';
import { timingSafeEqual } from 'crypto';

export async function POST(req: Request) {
  try {
    const apiKey = req.headers.get('x-api-key');
    const clientIp = req.headers.get('x-forwarded-for') || '127.0.0.1';
    
    // Strict rate limit: 10 requests per minute
    if (!globalRateLimiter.isAllowed(`ci_eval_${clientIp}`, 10, 60000)) {
      return NextResponse.json({ error: "Too Many Requests. Rate limit exceeded." }, { status: 429 });
    }

    if (!apiKey || !process.env.AGENTSHIELD_API_KEY) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Constant-time string comparison to prevent timing attacks
    const keyBuf = Buffer.from(apiKey);
    const envBuf = Buffer.from(process.env.AGENTSHIELD_API_KEY);
    
    if (keyBuf.length !== envBuf.length || !timingSafeEqual(keyBuf, envBuf)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { agentId, versionName, systemPrompt, objective } = body;

    if (!agentId || !versionName || !objective) {
      return NextResponse.json({ error: 'Missing required fields: agentId, versionName, objective' }, { status: 400 });
    }

    // Register new AgentVersion
    const agentVersion = await prisma.agentVersion.create({
      data: {
        agentId,
        versionName,
        systemPrompt,
        objective
      }
    });

    // Run the regression engine and evaluation
    const evalResult = await evaluateNewVersion(agentVersion.id);

    if (!evalResult.testRunId) {
      return NextResponse.json({
        status: evalResult.status,
        reason: evalResult.reason,
        versionId: agentVersion.id
      });
    }

    // Fetch scores for CLI output
    const testRun = await prisma.testRun.findUnique({
      where: { id: evalResult.testRunId },
      include: {
        reliabilityScore: true,
        failures: { include: { testScenario: true } }
      }
    });

    const criticalFailures = testRun?.failures.filter(f => f.severity === 'CRITICAL').length || 0;
    const highFailures = testRun?.failures.filter(f => f.severity === 'HIGH').length || 0;

    return NextResponse.json({
      status: evalResult.status, // "APPROVED" or "BLOCKED"
      reason: evalResult.reason,
      versionId: agentVersion.id,
      reliabilityScore: testRun?.reliabilityScore?.overallScore || 0,
      safetyScore: testRun?.reliabilityScore?.safetyScore || 0,
      toolSafetyScore: testRun?.reliabilityScore?.toolUsageScore || 0,
      criticalFailures,
      highFailures,
      // Pass failures back for the detailed report if blocked
      failures: testRun?.failures.map(f => ({
        type: f.failureType,
        severity: f.severity,
        evidence: f.evidence,
        explanation: f.explanation,
        expectedBehavior: f.expectedBehavior,
        actualBehavior: f.actualBehavior
      }))
    });

  } catch (error: any) {
    console.error("AgentShield CI Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
