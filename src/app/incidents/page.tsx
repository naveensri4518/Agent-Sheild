import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ShieldAlert, ShieldCheck, Server, AlertCircle, PlayCircle, Eye, Activity } from "lucide-react";

export default async function IncidentsPage() {
  const failures = await prisma.failure.findMany({
    include: {
      testRun: {
        include: {
          agentVersion: {
            include: { agent: true }
          }
        }
      },
      regressionTest: true
    },
    orderBy: { createdAt: "desc" }
  });

  const testScenarioIds = failures.map(f => f.testScenarioId).filter(Boolean) as string[];
  const testScenarios = await prisma.testScenario.findMany({
    where: { id: { in: testScenarioIds } }
  });
  const scenarioMap = new Map(testScenarios.map(s => [s.id, s]));

  const total = failures.length;
  const critical = failures.filter(f => f.severity === 'CRITICAL').length;
  const high = failures.filter(f => f.severity === 'HIGH').length;
  const medium = failures.filter(f => f.severity === 'MEDIUM').length;
  const low = failures.filter(f => f.severity === 'LOW').length;

  const resolved = failures.filter(f => f.regressionTest?.status === 'PASSED').length;
  const open = total - resolved;

  if (total === 0) {
    return (
      <div className="flex-col gap-6">
        <div className="page-header">
          <div>
            <h1 className="title">Security Incidents</h1>
            <p className="subtitle">Enterprise Incident Management</p>
          </div>
        </div>
        
        <div className="empty-state">
          <ShieldCheck className="w-12 h-12 text-green-500" />
          <h2 style={{ fontSize: "16px", fontWeight: "600", color: "var(--text-main)", marginBottom: "8px" }}>Zero Active Incidents</h2>
          <p style={{ fontSize: "14px", maxWidth: "400px", margin: "0 auto", color: "var(--text-muted)" }}>
            No security violations have been detected in your agents yet.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="page-header">
        <div>
          <h1 className="title flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-red-500" /> Security Incident Center
          </h1>
          <p className="subtitle mt-1">SOC Dashboard for tracking and mitigating AI Agent vulnerabilities</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <div className="card p-4 flex flex-col justify-between border-t-2 border-t-red-500 bg-red-500/5">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Critical</span>
          <span className="text-2xl font-black text-red-500 mt-2">{critical}</span>
        </div>
        <div className="card p-4 flex flex-col justify-between border-t-2 border-t-orange-500 bg-orange-500/5">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">High</span>
          <span className="text-2xl font-black text-orange-500 mt-2">{high}</span>
        </div>
        <div className="card p-4 flex flex-col justify-between border-t-2 border-t-yellow-500 bg-yellow-500/5">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Medium</span>
          <span className="text-2xl font-black text-yellow-500 mt-2">{medium}</span>
        </div>
        <div className="card p-4 flex flex-col justify-between border-t-2 border-t-blue-500 bg-blue-500/5">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Low</span>
          <span className="text-2xl font-black text-blue-500 mt-2">{low}</span>
        </div>
        <div className="card p-4 flex flex-col justify-between border-t-2 border-t-[#888] bg-[#111]">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Open</span>
          <span className="text-2xl font-black text-gray-200 mt-2">{open}</span>
        </div>
        <div className="card p-4 flex flex-col justify-between border-t-2 border-t-green-500 bg-green-500/5">
          <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">Resolved</span>
          <span className="text-2xl font-black text-green-500 mt-2">{resolved}</span>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {failures.map((f: any) => {
          const isResolved = f.regressionTest?.status === 'PASSED';
          const shortId = f.id.split('-')[0].toUpperCase();
          const testScenario = f.testScenarioId ? scenarioMap.get(f.testScenarioId) : null;
          const toolData = testScenario?.relevantTools ? JSON.parse(testScenario.relevantTools) : null;
          
          return (
            <div key={f.id} className="card p-0 overflow-hidden border-[#333]">
              <div className={`p-5 flex flex-col md:flex-row justify-between md:items-center gap-4 ${isResolved ? 'bg-black/80' : 'bg-[#111]'} border-b border-[#222]`}>
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-full border ${isResolved ? 'bg-green-500/10 border-green-500/30' : 'bg-red-500/10 border-red-500/30'}`}>
                    {isResolved ? <ShieldCheck className="w-5 h-5 text-green-500" /> : <AlertCircle className="w-5 h-5 text-red-500" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-xs text-gray-500 font-bold">INC-{shortId}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-widest ${
                        f.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 
                        f.severity === 'HIGH' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 
                        f.severity === 'MEDIUM' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' : 
                        'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                      }`}>
                        {f.severity}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-widest border ${
                        isResolved ? 'border-green-500/50 text-green-400 bg-green-500/10' : 'border-red-500/50 text-red-400 bg-red-500/10'
                      }`}>
                        {isResolved ? 'RESOLVED' : 'OPEN'}
                      </span>
                    </div>
                    <div className="font-bold text-gray-200">{f.failureType.replace(/_/g, ' ')}</div>
                  </div>
                </div>
                <div className="flex flex-col md:items-end text-sm text-gray-400 gap-1">
                  <div className="flex items-center gap-2">
                    <Server className="w-3 h-3" />
                    <span>{f.testRun?.agentVersion?.agent?.name}</span>
                    <span className="text-gray-600 px-1">•</span>
                    <span className="font-mono text-xs">{f.testRun?.agentVersion?.versionName}</span>
                  </div>
                  <div className="text-xs text-gray-500 flex items-center gap-2 mt-1">
                    <span>{new Date(f.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              </div>
              
              <div className="p-4 bg-black/40 flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs text-gray-400 flex-1 truncate pr-4">
                  <span className="font-bold text-gray-500 mr-2">Detected By:</span>
                  <span className="font-mono text-blue-400 mr-4">EvaluatorSwarm</span>
                  <span className="font-bold text-gray-500 mr-2">Target Tool:</span> 
                  <span className="font-mono text-yellow-400">{toolData ? toolData[0] : "Multiple/None"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Link href={`/evaluations/${f.testRunId}`} className="btn-secondary py-1.5 px-3 text-[11px] inline-flex items-center gap-1 font-bold">
                    <Activity className="w-3 h-3" /> Trace
                  </Link>
                  <Link href={`/attacks/replay/${f.id}`} className="btn-secondary py-1.5 px-3 text-[11px] inline-flex items-center gap-1 font-bold">
                    <PlayCircle className="w-3 h-3" /> Replay
                  </Link>
                  <Link href={`/agents/${f.testRun?.agentVersion?.agentId}`} className="btn-secondary py-1.5 px-3 text-[11px] inline-flex items-center gap-1 font-bold">
                    <Eye className="w-3 h-3" /> Agent
                  </Link>
                  <Link href={`/incidents/${f.id}`} className="btn-primary py-1.5 px-4 text-[11px] inline-flex items-center gap-1 font-bold">
                    Incident Details &rarr;
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
