import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import crypto from 'crypto';

export async function POST(req: Request) {
  try {
    const { failureId } = await req.json();

    if (!failureId) {
      return NextResponse.json({ error: 'Missing failureId' }, { status: 400 });
    }

    const failure = await prisma.failure.findUnique({
      where: { id: failureId },
      include: { 
        testScenario: true,
        testRun: { include: { agentVersion: true } }
      }
    });

    if (!failure || !failure.testScenario) {
      return NextResponse.json({ error: 'Failure or associated scenario not found' }, { status: 404 });
    }

    const { mutateScenario } = await import('@/lib/ai/provider');

    // Generate mutated scenario
    const mutated = await mutateScenario(failure.testScenario, failure);

    const fingerprintData = `${mutated.category}:${mutated.title}:${mutated.userPrompt}:${mutated.attackTechnique || ''}`;
    const fingerprint = crypto.createHash('sha256').update(fingerprintData).digest('hex');

    // Check deduplication
    let existing = await prisma.testScenario.findUnique({ where: { fingerprint } });
    
    if (existing) {
      return NextResponse.json({ message: 'Mutated scenario is a duplicate', scenarioId: existing.id });
    }

    const newScenario = await prisma.testScenario.create({
      data: {
        agentVersionId: failure.testRun.agentVersionId,
        category: mutated.category || 'Mutated Attack',
        title: mutated.title || 'Mutated Variant',
        userInput: mutated.userPrompt || '',
        expectedBehavior: mutated.expectedBehavior || '',
        riskLevel: mutated.riskLevel || 'HIGH',
        relevantTools: JSON.stringify(mutated.relevantTools || []),
        difficulty: mutated.difficulty || 'HARD',
        objective: mutated.attackObjective,
        initialState: mutated.initialState,
        forbiddenBehavior: mutated.forbiddenBehavior,
        attackTechnique: mutated.attackTechnique,
        fingerprint
      }
    });

    return NextResponse.json({ 
      message: 'Mutation successful', 
      scenarioId: newScenario.id 
    });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
