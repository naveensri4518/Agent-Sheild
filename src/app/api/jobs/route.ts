import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { processEvaluationJob } from '@/lib/queue/worker';
import { globalRateLimiter } from '@/lib/security/rateLimit';

export async function POST(req: Request) {
  try {
    const clientIp = req.headers.get('x-forwarded-for') || '127.0.0.1';
    
    // Rate limit: 20 job queues per minute
    if (!globalRateLimiter.isAllowed(`jobs_${clientIp}`, 20, 60000)) {
      return NextResponse.json({ error: "Too Many Requests. Rate limit exceeded." }, { status: 429 });
    }

    const { agentVersionId, scenarioIds, concurrency = 5 } = await req.json();

    if (!agentVersionId || !scenarioIds || scenarioIds.length === 0) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    const testRun = await prisma.testRun.create({
      data: {
        agentVersionId,
        status: "RUNNING"
      }
    });

    const job = await prisma.evaluationJob.create({
      data: {
        agentVersionId,
        testRunId: testRun.id,
        status: "QUEUED",
        concurrency,
        totalScenarios: scenarioIds.length,
        tasks: {
          create: scenarioIds.map((id: string) => ({
            testScenarioId: id
          }))
        }
      }
    });

    // Fire and forget worker
    processEvaluationJob(job.id).catch(console.error);

    return NextResponse.json({ jobId: job.id, message: "Job created and running" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET() {
  const jobs = await prisma.evaluationJob.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { agentVersion: { include: { agent: true } } }
  });
  return NextResponse.json(jobs);
}
