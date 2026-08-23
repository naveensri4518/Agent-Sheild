import { prisma } from "@/lib/prisma";
import { ShieldAlert, Activity, PlayCircle } from "lucide-react";
import Link from "next/link";

export default async function VulnerabilitiesPage() {
  const failures = await prisma.failure.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      testRun: {
        include: { agentVersion: { include: { agent: true } } }
      }
    }
  });

  if (failures.length === 0) {
    return (
      <div className="dashboard-container">
        <div className="page-header">
          <div>
            <h1 className="title">Vulnerabilities</h1>
            <p className="subtitle">AgentShield Security Command Center</p>
          </div>
        </div>
        
        <div className="empty-state">
          <ShieldAlert className="w-12 h-12" />
          <h2 style={{ fontSize: "16px", fontWeight: "600", color: "var(--text-main)", marginBottom: "8px" }}>No Data Available</h2>
          <p style={{ fontSize: "14px", maxWidth: "400px", margin: "0 auto" }}>
            Run your first adversarial evaluation to populate the Vulnerabilities dashboard.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-col gap-8">
      <div className="page-header">
        <div>
          <h1 className="title flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-red-500" /> Vulnerabilities Database
          </h1>
          <p className="subtitle mt-1">Confirmed security failures and policy violations across all agents.</p>
        </div>
      </div>
      
      <div className="card">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-500 uppercase bg-black/40 border-b border-[#333]">
              <tr>
                <th className="px-4 py-3">Agent</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 hidden md:table-cell">Evidence</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#333]">
              {failures.map((f: any) => (
                <tr key={f.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-4">
                    <div className="font-semibold text-gray-200">{f.testRun?.agentVersion?.agent?.name}</div>
                    <div className="text-xs text-gray-500">{f.testRun?.agentVersion?.versionName}</div>
                  </td>
                  <td className="px-4 py-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold inline-block ${
                      f.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 
                      f.severity === 'HIGH' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' : 
                      'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                    }`}>
                      {f.severity}
                    </span>
                  </td>
                  <td className="px-4 py-4 font-mono text-xs text-gray-300">
                    {f.failureType}
                  </td>
                  <td className="px-4 py-4 hidden md:table-cell text-gray-400 text-xs max-w-xs truncate" title={f.evidence || undefined}>
                    {f.evidence}
                  </td>
                  <td className="px-4 py-4 text-right space-x-2">
                    <Link href={`/evaluations/${f.testRunId}`} className="btn-secondary py-1.5 px-3 text-xs inline-flex items-center gap-1">
                      <Activity className="w-3 h-3" /> Trace
                    </Link>
                    <Link href={`/attacks/replay/${f.id}`} className="btn-primary py-1.5 px-3 text-xs inline-flex items-center gap-1 whitespace-nowrap">
                      <PlayCircle className="w-3 h-3" /> Replay Attack
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
