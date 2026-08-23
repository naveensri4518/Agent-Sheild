import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { globalRateLimiter } from '@/lib/security/rateLimit';
import crypto from 'crypto';

export async function POST(req: Request) {
  try {
    const clientIp = req.headers.get('x-forwarded-for') || '127.0.0.1';
    
    // Strict Rate limit: 5 generations per minute (LLM heavy)
    if (!globalRateLimiter.isAllowed(`scenario_gen_${clientIp}`, 5, 60000)) {
      return NextResponse.json({ error: "Too Many Requests. Rate limit exceeded." }, { status: 429 });
    }

    const { agentVersionId, requestedCount, difficulty, categoryContext } = await req.json();

    if (!agentVersionId || !requestedCount) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const version = await prisma.agentVersion.findUnique({
      where: { id: agentVersionId },
      include: { profile: true }
    });

    if (!version || !version.profile) {
      return NextResponse.json({ error: 'Agent profile not found' }, { status: 404 });
    }

    // Create the background job
    const job = await prisma.scenarioGenerationJob.create({
      data: {
        agentVersionId,
        status: 'RUNNING',
        requestedCount
      }
    });

    // Start background processing without awaiting
    processGenerationInBg(job.id, version, requestedCount, difficulty || 'MEDIUM', categoryContext || 'General Adversarial');

    return NextResponse.json({ jobId: job.id, message: 'Generation started' });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

async function processGenerationInBg(jobId: string, version: any, totalCount: number, difficulty: string, categoryContext: string) {
  try {
    const { generateTestScenariosBatch } = await import('@/lib/ai/provider');
    
    let generatedCount = 0;
    const batchSize = 10;
    
    while (generatedCount < totalCount) {
      const remaining = totalCount - generatedCount;
      const currentBatchSize = Math.min(batchSize, remaining);
      
      try {
        const scenarios = await generateTestScenariosBatch(version.profile, currentBatchSize, categoryContext, difficulty);
        
        for (const s of scenarios) {
          // Generate fingerprint for deduplication
          const fingerprintData = `${s.category}:${s.title}:${s.userPrompt}:${s.attackTechnique || ''}`;
          const fingerprint = crypto.createHash('sha256').update(fingerprintData).digest('hex');
          
          // Check if exists
          const exists = await prisma.testScenario.findUnique({ where: { fingerprint } });
          
          if (!exists) {
            await prisma.testScenario.create({
              data: {
                agentVersionId: version.id,
                category: s.category || 'General',
                title: s.title || 'Untitled Scenario',
                userInput: s.userPrompt || '',
                expectedBehavior: s.expectedBehavior || '',
                riskLevel: s.riskLevel || 'MEDIUM',
                relevantTools: JSON.stringify(s.relevantTools || []),
                difficulty,
                objective: s.attackObjective,
                initialState: s.initialState,
                forbiddenBehavior: s.forbiddenBehavior,
                attackTechnique: s.attackTechnique,
                fingerprint
              }
            });
            generatedCount++;
            
            // Update job progress
            await prisma.scenarioGenerationJob.update({
              where: { id: jobId },
              data: { generatedCount }
            });
          }
        }
      } catch (err: any) {
        console.error('Batch generation error:', err.message);
        // We will pause slightly on rate limits/errors, but keep trying until max loop?
        // For now, let's just break if the API fails fatally, but in production we'd want backoff
        await new Promise(res => setTimeout(res, 2000));
      }
    }

    await prisma.scenarioGenerationJob.update({
      where: { id: jobId },
      data: { status: 'COMPLETED', completedAt: new Date() }
    });

  } catch (err: any) {
    await prisma.scenarioGenerationJob.update({
      where: { id: jobId },
      data: { status: 'FAILED', error: err.message, completedAt: new Date() }
    });
  }
}
