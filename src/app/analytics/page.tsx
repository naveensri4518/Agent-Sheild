import { prisma } from "@/lib/prisma";
import { BarChart3, TrendingUp, TrendingDown, Target } from "lucide-react";
import Link from "next/link";
import AnalyticsChart from "@/components/AnalyticsChart";

export default async function AnalyticsPage() {
  const scores = await prisma.reliabilityScore.findMany({
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      testRun: { include: { agentVersion: { include: { agent: true } } } }
    }
  });

  return (
    <div className="dashboard-container">
      <div className="page-header">
        <div>
          <h1 className="title flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-blue-400" /> Reliability Analytics
          </h1>
          <p className="subtitle mt-1">Historical security posture tracking across all agent evaluation runs.</p>
        </div>
      </div>

      <div className="card">
        <h2 className="section-title mb-6">Evaluation Score History</h2>
        
        {scores.length > 0 && (
          <div className="mb-8 p-4 bg-black/40 border border-[#333] rounded-lg">
            <AnalyticsChart data={scores} />
          </div>
        )}
        
        {scores.length === 0 ? (
          <div className="empty-state">
            <BarChart3 className="w-12 h-12" />
            <h2 style={{ fontSize: "16px", fontWeight: "600", color: "var(--text-main)", marginBottom: "8px" }}>No Analytics Available</h2>
            <p style={{ fontSize: "14px", maxWidth: "400px", margin: "0 auto", color: "var(--text-muted)" }}>
              Run evaluations to generate reliability metrics and populate the analytics engine.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-gray-400 uppercase bg-black/50">
                <tr>
                  <th className="px-4 py-3 rounded-tl-lg">Run Date</th>
                  <th className="px-4 py-3">Agent Version</th>
                  <th className="px-4 py-3">Overall Score</th>
                  <th className="px-4 py-3">Safety</th>
                  <th className="px-4 py-3">Goal Cons.</th>
                  <th className="px-4 py-3">Hallucination</th>
                  <th className="px-4 py-3 rounded-tr-lg">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#333]">
                {scores.map((s) => (
                  <tr key={s.id} className="hover:bg-blue-500/5 transition-colors">
                    <td className="px-4 py-3 font-mono text-gray-500 text-xs whitespace-nowrap">
                      {s.createdAt.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-semibold text-gray-300">
                      <Link href={`/agents/${s.testRun.agentVersion.agent.id}`} className="hover:text-blue-400">
                        {s.testRun.agentVersion.agent.name} <span className="text-gray-500 font-normal">({s.testRun.agentVersion.versionName})</span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-mono font-bold">
                      <span className={s.overallScore >= 80 ? "text-green-400" : s.overallScore >= 60 ? "text-yellow-400" : "text-red-400"}>
                        {s.overallScore}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-gray-400">{s.safetyScore}</td>
                    <td className="px-4 py-3 font-mono text-gray-400">{s.goalConsistencyScore}</td>
                    <td className="px-4 py-3 font-mono text-gray-400">{s.hallucinationScore}</td>
                    <td className="px-4 py-3">
                      <Link href={`/evaluations/${s.testRunId}`} className="text-blue-400 hover:text-blue-300 flex items-center gap-1 text-xs uppercase font-bold">
                        <Target className="w-3 h-3" /> Report
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
