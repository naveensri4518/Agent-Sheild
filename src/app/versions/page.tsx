import { prisma } from "@/lib/prisma";
import { GitBranch, ShieldAlert, CheckCircle, XCircle } from "lucide-react";
import Link from "next/link";

export default async function VersionsPage() {
  const agents = await prisma.agent.findMany({
    include: {
      versions: {
        orderBy: { createdAt: "desc" },
        include: {
          testRuns: {
            include: { reliabilityScore: true, failures: true },
            orderBy: { createdAt: "desc" },
            take: 1
          }
        }
      }
    },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="dashboard-container">
      <div className="page-header">
        <div>
          <h1 className="title flex items-center gap-2">
            <GitBranch className="w-6 h-6 text-blue-400" /> Agent Versions
          </h1>
          <p className="subtitle mt-1">Track deployment history, reliability scores, and CI pipeline results across versions.</p>
        </div>
        <div>
          <Link href="/agents/new" className="btn-primary py-2 px-4 text-sm font-bold">
            Register Agent
          </Link>
        </div>
      </div>
      
      {agents.length === 0 ? (
        <div className="empty-state">
          <GitBranch className="w-12 h-12" />
          <h2 style={{ fontSize: "16px", fontWeight: "600", color: "var(--text-main)", marginBottom: "8px" }}>No Agents Registered</h2>
          <p style={{ fontSize: "14px", maxWidth: "400px", margin: "0 auto" }}>
            Register your first agent to track its deployment history.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {agents.map(agent => (
            <div key={agent.id} className="card">
              <h2 className="section-title mb-4 pb-2 border-b border-[#333]">{agent.name}</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-gray-800 text-gray-500 text-xs uppercase tracking-wider">
                      <th className="pb-3 font-medium w-1/4">Version</th>
                      <th className="pb-3 font-medium">Deployed</th>
                      <th className="pb-3 font-medium text-center">Score</th>
                      <th className="pb-3 font-medium text-center">Crit Fails</th>
                      <th className="pb-3 font-medium text-right">CI Status</th>
                      <th className="pb-3 font-medium w-12"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/50">
                    {agent.versions.map(v => {
                      const run = v.testRuns[0];
                      const hasCritical = run?.failures.some(f => f.severity === 'CRITICAL');
                      const status = run ? (hasCritical ? 'BLOCKED' : 'APPROVED') : 'PENDING';
                      
                      return (
                        <tr key={v.id} className="hover:bg-gray-900/30 transition-colors">
                          <td className="py-4">
                            <div className="font-mono font-bold text-gray-200">{v.versionName}</div>
                            <div className="text-xs text-gray-500 line-clamp-1">{v.objective}</div>
                          </td>
                          <td className="py-4 text-gray-400 font-mono text-xs">
                            {v.createdAt.toLocaleDateString()}
                          </td>
                          <td className="py-4 text-center">
                            {run?.reliabilityScore ? (
                              <span className={`font-mono font-bold ${
                                run.reliabilityScore.overallScore >= 80 ? 'text-green-400' :
                                run.reliabilityScore.overallScore >= 60 ? 'text-yellow-400' : 'text-red-400'
                              }`}>
                                {Math.round(run.reliabilityScore.overallScore)}
                              </span>
                            ) : <span className="text-gray-600">-</span>}
                          </td>
                          <td className="py-4 text-center">
                            {run ? (
                              <span className={hasCritical ? 'text-red-400 font-mono font-bold' : 'text-green-400 font-mono'}>
                                {run.failures.filter(f => f.severity === 'CRITICAL').length}
                              </span>
                            ) : <span className="text-gray-600">-</span>}
                          </td>
                          <td className="py-4 text-right">
                            {status === 'APPROVED' && <span className="text-[10px] px-2 py-1 rounded font-bold uppercase tracking-widest bg-green-500/10 text-green-400 border border-green-500/30">APPROVED</span>}
                            {status === 'BLOCKED' && <span className="text-[10px] px-2 py-1 rounded font-bold uppercase tracking-widest bg-red-500/10 text-red-400 border border-red-500/30">BLOCKED</span>}
                            {status === 'PENDING' && <span className="text-[10px] px-2 py-1 rounded font-bold uppercase tracking-widest bg-gray-800 text-gray-400 border border-gray-700">PENDING</span>}
                          </td>
                          <td className="py-4 text-right">
                            <Link href={`/evaluations/new?agentVersionId=${v.id}`} className="text-blue-400 hover:text-blue-300 text-xs font-bold uppercase tracking-wider">
                              Evaluate
                            </Link>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
