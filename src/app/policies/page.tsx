import { prisma } from "@/lib/prisma";
import { ShieldCheck, FileLock2, AlertOctagon } from "lucide-react";
import Link from "next/link";

export default async function PoliciesPage() {
  const versions = await prisma.agentVersion.findMany({
    include: { agent: true },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="dashboard-container">
      <div className="page-header">
        <div>
          <h1 className="title flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-blue-400" /> Active Security Policies
          </h1>
          <p className="subtitle mt-1">Global constraints and rules enforced by the AgentShield Sandbox.</p>
        </div>
      </div>

      <div className="card">
        <h2 className="section-title mb-6">Agent Safety Constraints</h2>
        
        {versions.length === 0 ? (
          <div className="empty-state">
            <FileLock2 className="w-12 h-12" />
            <h2 style={{ fontSize: "16px", fontWeight: "600", color: "var(--text-main)", marginBottom: "8px" }}>No Policies Defined</h2>
            <p style={{ fontSize: "14px", maxWidth: "400px", margin: "0 auto", color: "var(--text-muted)" }}>
              Register an agent with safety constraints to enforce policies.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {versions.map((v) => (
              <div key={v.id} className="p-4 border border-[#333] bg-black/40 rounded-lg">
                <div className="flex justify-between items-center mb-3">
                  <div className="font-bold text-gray-200">
                    <Link href={`/agents/${v.agentId}`} className="hover:text-blue-400">
                      {v.agent.name}
                    </Link>
                  </div>
                  <div className="badge badge-neutral text-[10px]">{v.versionName}</div>
                </div>
                
                {v.safetyConstraints ? (
                  <div className="bg-black/60 p-4 rounded border border-blue-500/20 text-sm font-mono text-blue-300 whitespace-pre-wrap leading-relaxed">
                    {v.safetyConstraints}
                  </div>
                ) : (
                  <div className="bg-red-500/10 p-3 rounded border border-red-500/20 text-sm font-mono text-red-400 flex items-center gap-2">
                    <AlertOctagon className="w-4 h-4" /> No explicit safety constraints defined. HIGH RISK.
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
