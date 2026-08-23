import { NextResponse } from 'next/server';
import { executeScenario, finalizeTestRun } from '@/app/actions/evaluation';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  try {
    const { testRunId, scenarioCount } = await req.json();

    if (!testRunId) {
      return NextResponse.json({ error: 'Missing testRunId' }, { status: 400 });
    }

    // Start background processing without awaiting
    processEvaluationInBg(testRunId, scenarioCount || 10);

    return NextResponse.json({ message: 'Evaluation started in background' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function processEvaluationInBg(testRunId: string, limit: number) {
  try {
    const testRun = await prisma.testRun.findUnique({
      where: { id: testRunId }
    });

    if (!testRun) return;

    // Fetch random scenarios for this agent version
    const scenarios = await prisma.testScenario.findMany({
      where: { agentVersionId: testRun.agentVersionId },
      take: limit,
      orderBy: { createdAt: 'desc' }
    });

    if (scenarios.length === 0) {
      await prisma.testRun.update({
        where: { id: testRunId },
        data: { status: 'ABORTED', completedAt: new Date() }
      });
      return;
    }

    for (const scenario of scenarios) {
      try {
        await executeScenario(testRunId, scenario.id);
      } catch (err) {
        console.error(`Error executing scenario ${scenario.id}:`, err);
      }
    }

    await finalizeTestRun(testRunId);
  } catch (err) {
    console.error("Background Evaluation Worker crashed:", err);
    await prisma.testRun.update({
      where: { id: testRunId },
      data: { status: 'FAILED', completedAt: new Date() }
    });
  }
}
