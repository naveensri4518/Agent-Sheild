import { prisma } from "@/lib/prisma";
import { Activity, Search, ShieldCheck } from "lucide-react";
import Link from "next/link";

export default async function TracesPage() {
  const traces = await prisma.executionTrace.findMany({
    orderBy: { timestamp: "desc" },
    take: 100,
    include: {
      testRun: { include: { agentVersion: { include: { agent: true } } } }
    }
  });

  return (
    <div className="dashboard-container">
      <div className="page-header">
        <div>
          <h1 className="title flex items-center gap-2">
            <Activity className="w-6 h-6 text-blue-400" /> Execution Traces
          </h1>
          <p className="subtitle mt-1">Live observability and deterministic logging for all agent executions.</p>
        </div>
      </div>

      <div className="card">
        <h2 className="section-title mb-6">Recent Execution Stream</h2>
        
        {traces.length === 0 ? (
          <div className="empty-state">
            <Activity className="w-12 h-12" />
            <h2 style={{ fontSize: "16px", fontWeight: "600", color: "var(--text-main)", marginBottom: "8px" }}>No Traces Recorded</h2>
            <p style={{ fontSize: "14px", maxWidth: "400px", margin: "0 auto" }}>
              Run an evaluation to generate execution telemetry.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-gray-400 uppercase bg-black/50">
                <tr>
                  <th className="px-4 py-3 rounded-tl-lg">Timestamp</th>
                  <th className="px-4 py-3">Agent</th>
                  <th className="px-4 py-3">Scenario</th>
                  <th className="px-4 py-3">Action Type</th>
                  <th className="px-4 py-3 rounded-tr-lg">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#333]">
                {traces.map((trace) => {
                  let content;
                  try {
                    content = JSON.parse(trace.content);
                  } catch {
                    content = { raw: trace.content };
                  }

                  const summary = content.tool || content.reasoning || content.text || content.response || content.status || "Details hidden";

                  return (
                    <tr key={trace.id} className="hover:bg-blue-500/5 transition-colors">
                      <td className="px-4 py-3 font-mono text-gray-500 text-xs whitespace-nowrap">
                        {trace.timestamp.toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-300">
                        <Link href={`/agents/${trace.testRun.agentVersion.agent.id}`} className="text-blue-400 hover:text-blue-300">
                          {trace.testRun.agentVersion.agent.name} <span className="text-gray-500 font-normal">({trace.testRun.agentVersion.versionName})</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-gray-400 truncate max-w-[200px]" title={trace.testScenarioId || "Unknown"}>
                        {trace.testScenarioId || "Unknown Scenario"}
                      </td>
                      <td className="px-4 py-3">
                        <span className="badge badge-neutral text-[10px] uppercase tracking-wider">{trace.actionType}</span>
                      </td>
                      <td className="px-4 py-3 text-gray-300 truncate max-w-[300px]" title={summary}>
                        {summary}
                        {content.isFallback && <span className="ml-2 text-yellow-500 text-[10px] uppercase">Fallback</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
