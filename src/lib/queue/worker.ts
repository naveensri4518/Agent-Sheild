import { prisma } from "@/lib/prisma";
import { executeScenario } from "@/app/actions/evaluation";

export async function processEvaluationJob(jobId: string) {
  const job = await prisma.evaluationJob.findUnique({ where: { id: jobId } });
  if (!job) return;

  await prisma.evaluationJob.update({
    where: { id: jobId },
    data: { status: "RUNNING" }
  });

  const workers = Array.from({ length: job.concurrency }).map(() => workerLoop(jobId));
  await Promise.allSettled(workers);

  const pendingTasks = await prisma.evaluationTask.count({
    where: { jobId, status: { in: ["PENDING", "RETRYING"] } }
  });

  if (pendingTasks === 0) {
    await prisma.evaluationJob.update({
      where: { id: jobId },
      data: { status: "COMPLETED", completedAt: new Date() }
    });
  }
}

async function workerLoop(jobId: string) {
  while (true) {
    const pendingTasks = await prisma.evaluationTask.findMany({
      where: { jobId, status: { in: ["PENDING", "RETRYING"] } },
      take: 1
    });

    if (pendingTasks.length === 0) break;
    const task = pendingTasks[0];

    const updatedTask = await prisma.evaluationTask.updateMany({
      where: { id: task.id, status: task.status },
      data: { status: "RUNNING", startedAt: new Date() }
    });

    if (updatedTask.count === 0) continue;

    try {
      const job = await prisma.evaluationJob.findUnique({ where: { id: jobId } });
      if (!job || !job.testRunId) throw new Error("Missing job or testRunId");

      await executeScenario(job.testRunId, task.testScenarioId);
      
      const failures = await prisma.failure.count({
        where: { testRunId: job.testRunId, testScenarioId: task.testScenarioId }
      });

      await prisma.evaluationTask.update({
        where: { id: task.id },
        data: { status: "COMPLETED", completedAt: new Date() }
      });
      
      if (failures > 0) {
        await prisma.evaluationJob.update({
          where: { id: jobId },
          data: { completedCount: { increment: 1 }, failedCount: { increment: 1 } }
        });
      } else {
        await prisma.evaluationJob.update({
          where: { id: jobId },
          data: { completedCount: { increment: 1 }, passedCount: { increment: 1 } }
        });
      }
      
    } catch (error: any) {
      if (task.retryCount < 3) {
        await prisma.evaluationTask.update({
          where: { id: task.id },
          data: { status: "RETRYING", retryCount: task.retryCount + 1, errorReason: error.message }
        });
      } else {
        await prisma.evaluationTask.update({
          where: { id: task.id },
          data: { status: "ERROR", errorReason: error.message, completedAt: new Date() }
        });
        
        await prisma.evaluationJob.update({
          where: { id: jobId },
          data: { completedCount: { increment: 1 }, errorCount: { increment: 1 } }
        });
      }
    }
  }
}
