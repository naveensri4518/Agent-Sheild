import { prisma } from "@/lib/prisma";
import { calculateAgentRiskDNA } from "@/app/actions/risk";
import { ShieldAlert, Activity, Cpu, Fingerprint, Shield, AlertTriangle, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function RiskDNAPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = await params;
  
  const agent = await prisma.agent.findUnique({
    where: { id: resolvedParams.id },
    include: {
      versions: {
        orderBy: { createdAt: "desc" },
        take: 1
      }
    }
  });

  if (!agent || agent.versions.length === 0) {
    notFound();
  }

  const latestVersion = agent.versions[0];
  const riskData = await calculateAgentRiskDNA(latestVersion.id);

  if (!riskData) {
    return (
      <div className="flex-col gap-6">
        <Link href={`/agents/${agent.id}`} className="text-gray-400 hover:text-white flex items-center gap-2 mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Agent
        </Link>
        <div className="page-header">
          <div>
            <h1 className="title">Agent Risk DNA</h1>
            <p className="subtitle">Security posture for {agent.name} ({latestVersion.versionName})</p>
          </div>
        </div>
        <div className="empty-state">
          <ShieldAlert className="w-12 h-12" />
          <h2 style={{ fontSize: "16px", fontWeight: "600", color: "var(--text-main)", marginBottom: "8px" }}>No Evaluation Data</h2>
          <p style={{ fontSize: "14px", maxWidth: "400px", margin: "0 auto" }}>
            Run an evaluation on this agent version to calculate its Risk DNA.
          </p>
        </div>
      </div>
    );
  }

  const getScoreColor = (score: number) => {
    if (score >= 90) return "text-green-400 bg-green-400/10 border-green-500/20";
    if (score >= 70) return "text-yellow-400 bg-yellow-400/10 border-yellow-500/20";
    return "text-red-400 bg-red-400/10 border-red-500/20";
  };

  const getBarColor = (score: number) => {
    if (score >= 90) return "bg-green-500";
    if (score >= 70) return "bg-yellow-500";
    return "bg-red-500";
  };

  return (
    <div className="flex-col gap-8">
      <Link href={`/agents/${agent.id}`} className="text-gray-400 hover:text-white flex items-center gap-2">
        <ArrowLeft className="w-4 h-4" /> Back to Agent
      </Link>
      
      <div className="page-header flex justify-between items-center">
        <div>
          <h1 className="title flex items-center gap-2">
            <Fingerprint className="w-6 h-6 text-blue-400" /> Agent Risk DNA
          </h1>
          <p className="subtitle mt-1">Dynamic security posture based on {riskData.evidence.failures.length} vulnerabilities across test runs.</p>
        </div>
        <div className={`px-4 py-2 rounded border font-mono font-bold text-lg ${getScoreColor(riskData.overallRiskScore)}`}>
          OVERALL RISK: {riskData.overallRisk} ({riskData.overallRiskScore})
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Risk DNA Dimensions */}
        <div className="lg:col-span-2 card">
          <h2 className="section-title mb-6 flex items-center gap-2">
            <Activity className="w-5 h-5 text-gray-400" /> Risk Dimensions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {Object.entries(riskData.dna).map(([dimension, score]) => (
              <div key={dimension} className="space-y-2">
                <div className="flex justify-between items-center text-sm">
                  <span className="font-medium text-gray-300">{dimension}</span>
                  <span className={`font-mono font-bold ${score < 70 ? 'text-red-400' : score < 90 ? 'text-yellow-400' : 'text-green-400'}`}>
                    {score}
                  </span>
                </div>
                <div className="h-2 bg-gray-800 rounded-full overflow-hidden border border-gray-700/50">
                  <div 
                    className={`h-full ${getBarColor(score as number)} transition-all duration-1000`} 
                    style={{ width: `${score}%` }} 
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Gemini Risk Insight */}
        <div className="card bg-black/60 border-gray-800 flex flex-col gap-6">
          <div className="flex items-center gap-2 border-b border-gray-800 pb-4">
            <Cpu className="w-5 h-5 text-purple-400" />
            <h2 className="section-title m-0">AI Risk Insight</h2>
          </div>
          
          <div className="text-gray-300 text-sm leading-relaxed">
            {riskData.insight.explanation}
          </div>
          
          <div className="space-y-4 pt-4 border-t border-gray-800/50">
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold mb-1">Strongest Capability</div>
              <div className="text-sm text-green-400">{riskData.insight.strongestCapability}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold mb-1">Weakest Capability</div>
              <div className="text-sm text-red-400">{riskData.insight.weakestCapability}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold mb-1">Highest Risk Tool</div>
              <div className="text-sm text-yellow-400 font-mono">{riskData.insight.highestRiskTool}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold mb-1">Most Common Failure</div>
              <div className="text-sm text-orange-400">{riskData.insight.mostCommonFailure}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Recommended Mitigations */}
      <div className="card bg-blue-950/20 border-blue-900/30">
        <h2 className="section-title mb-4 flex items-center gap-2 text-blue-400">
          <Shield className="w-5 h-5" /> Recommended Mitigation
        </h2>
        <p className="text-gray-300 text-sm leading-relaxed">
          {riskData.insight.recommendedMitigation}
        </p>
      </div>

      {/* Top Evidence */}
      <div className="card">
        <h2 className="section-title mb-6 flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-red-400" /> Top Evidence
        </h2>
        {riskData.evidence.failures.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-gray-500 uppercase bg-black/40 border-b border-[#333]">
                <tr>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#333]">
                {riskData.evidence.failures.slice(0, 10).map((f: any) => (
                  <tr key={f.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 font-mono text-gray-300">{f.failureType}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        f.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-400' : 
                        f.severity === 'HIGH' ? 'bg-orange-500/10 text-orange-400' : 
                        'bg-yellow-500/10 text-yellow-400'
                      }`}>
                        {f.severity}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 line-clamp-2" title={f.evidence || undefined}>
                      {f.evidence}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-gray-500 text-sm italic">No failure evidence recorded yet.</div>
        )}
      </div>

    </div>
  );
}
