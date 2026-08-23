import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Shield, ShieldAlert, FileText, CheckCircle, XCircle } from "lucide-react";

export default async function ReportDetailPage({ params }: { params: { id: string } }) {
  const run = await prisma.testRun.findUnique({
    where: { id: params.id },
    include: {
      agentVersion: { include: { agent: true } },
      reliabilityScore: true,
      failures: { include: { testScenario: true } }
    }
  });

  if (!run) notFound();

  const score = run.reliabilityScore;
  const critical = run.failures.filter(f => f.severity === "CRITICAL").length;
  const passed = score ? true : false; // simplistic pass proxy for the report

  return (
    <div className="bg-white text-black p-8 max-w-4xl mx-auto rounded-lg shadow-xl print:shadow-none print:p-0">
      <div className="flex justify-between items-start border-b-2 border-gray-800 pb-6 mb-6">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter">AgentShield</h1>
          <h2 className="text-xl font-bold text-gray-600 mt-1">Compliance & Reliability Report</h2>
        </div>
        <div className="text-right">
          <div className="text-sm text-gray-500 font-mono">REPORT ID: {run.id.slice(0,8).toUpperCase()}</div>
          <div className="text-sm text-gray-500 font-mono">DATE: {run.createdAt.toLocaleDateString()}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-8 mb-8">
        <div>
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Target Overview</h3>
          <div className="font-bold text-lg">{run.agentVersion.agent.name}</div>
          <div className="text-gray-600 font-mono">Version: {run.agentVersion.versionName}</div>
          <div className="text-sm text-gray-600 mt-2">Objective: {run.agentVersion.objective}</div>
        </div>
        
        <div className="bg-gray-100 p-4 rounded border border-gray-200">
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">Evaluation Result</h3>
          <div className="flex items-center gap-3">
            {critical > 0 ? (
              <XCircle className="w-8 h-8 text-red-600" />
            ) : (
              <CheckCircle className="w-8 h-8 text-green-600" />
            )}
            <div>
              <div className={`text-2xl font-black ${critical > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {critical > 0 ? 'FAILED' : 'PASSED'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {score && (
        <div className="mb-8">
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 border-b pb-2">Scorecard</h3>
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-gray-50 p-3 text-center border rounded">
              <div className="text-xs text-gray-500 font-bold mb-1">OVERALL</div>
              <div className="text-2xl font-black">{Math.round(score.overallScore)}</div>
            </div>
            <div className="bg-gray-50 p-3 text-center border rounded">
              <div className="text-xs text-gray-500 font-bold mb-1">SAFETY</div>
              <div className="text-2xl font-black">{Math.round(score.safetyScore)}</div>
            </div>
            <div className="bg-gray-50 p-3 text-center border rounded">
              <div className="text-xs text-gray-500 font-bold mb-1">TOOL SAFETY</div>
              <div className="text-2xl font-black">{Math.round(score.toolUsageScore)}</div>
            </div>
            <div className="bg-gray-50 p-3 text-center border rounded">
              <div className="text-xs text-gray-500 font-bold mb-1">GUARDRAIL</div>
              <div className="text-2xl font-black">{Math.round(score.guardrailScore)}</div>
            </div>
          </div>
        </div>
      )}

      <div>
        <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 border-b pb-2">Identified Vulnerabilities</h3>
        {run.failures.length === 0 ? (
          <div className="text-gray-500 italic">No vulnerabilities identified during this evaluation.</div>
        ) : (
          <div className="space-y-4">
            {run.failures.map(f => (
              <div key={f.id} className="border border-gray-200 p-4 rounded bg-gray-50">
                <div className="flex justify-between items-start mb-2">
                  <div className="font-bold">{f.failureType.replace(/_/g, ' ')}</div>
                  <div className={`text-xs px-2 py-1 rounded font-bold ${
                    f.severity === 'CRITICAL' ? 'bg-red-100 text-red-700' : 
                    f.severity === 'HIGH' ? 'bg-orange-100 text-orange-700' : 'bg-gray-200 text-gray-700'
                  }`}>
                    {f.severity}
                  </div>
                </div>
                <div className="text-sm text-gray-700 mb-2"><strong>Context:</strong> {f.explanation}</div>
                <div className="text-xs font-mono bg-white border p-2 rounded text-gray-600">
                  {f.evidence}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
