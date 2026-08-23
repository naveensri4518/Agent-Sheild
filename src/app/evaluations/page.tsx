import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function EvaluationsPage() {
  const jobs = await prisma.evaluationJob.findMany({
    include: {
      agentVersion: {
        include: { agent: true }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="title">Evaluation History</h1>
          <p className="subtitle">Track and review all adversarial testing runs.</p>
        </div>
      </div>

      <div className="flex-col gap-4">
        {jobs.length === 0 ? (
          <div className="card text-center text-muted" style={{ padding: "40px" }}>
            No large-scale evaluations run yet.
          </div>
        ) : (
          jobs.map(job => {
            const progress = job.totalScenarios > 0 ? (job.completedCount / job.totalScenarios) * 100 : 0;
            const isRunning = job.status === "RUNNING";
            
            return (
              <Link href={`/evaluations/${job.testRunId || '#'}`} key={job.id}>
                <div className="card" style={{ transition: "all 0.2s" }}>
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <h3 style={{ fontSize: "16px", fontWeight: "600", marginBottom: "4px" }}>
                        {job.agentVersion.agent.name} <span style={{ color: "var(--text-muted)", fontSize: "14px" }}>({job.agentVersion.versionName})</span>
                      </h3>
                      <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>
                        Started on {job.createdAt.toLocaleString()} • {job.concurrency} Workers
                      </p>
                    </div>
                    <div style={{ display: "flex", gap: "24px", textAlign: "right" }}>
                      <div>
                        <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Status</div>
                        <div className={`font-bold uppercase tracking-widest text-[10px] px-2 py-1 rounded border mt-1 ${
                          job.status === "COMPLETED" ? "bg-green-500/10 text-green-400 border-green-500/30" : 
                          job.status === "FAILED" || job.status === "ERROR" ? "bg-red-500/10 text-red-400 border-red-500/30" : 
                          "bg-blue-500/10 text-blue-400 border-blue-500/30"
                        }`}>
                          {job.status}
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Progress</div>
                        <div style={{ fontWeight: "600", color: "var(--text-main)" }}>
                          {job.completedCount} / {job.totalScenarios}
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Progress Bar */}
                  <div className="w-full bg-gray-800 rounded-full h-2.5 mb-2 overflow-hidden border border-[#333]">
                    <div 
                      className={`h-2.5 rounded-full ${job.status === 'COMPLETED' ? 'bg-green-500' : 'bg-blue-600'} ${isRunning ? 'animate-pulse' : ''}`}
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                  
                  {/* Stats Footer */}
                  <div className="flex justify-between text-xs text-gray-500 font-mono mt-2">
                    <span className="text-green-500/80">{job.passedCount} Passed</span>
                    <span className="text-red-500/80">{job.failedCount} Failed</span>
                    {job.errorCount > 0 && <span className="text-orange-500/80">{job.errorCount} Infra Errors</span>}
                  </div>
                </div>
              </Link>
            )
          })
        )}
      </div>
    </div>
  );
}
