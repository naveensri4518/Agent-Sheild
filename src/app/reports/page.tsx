import { prisma } from "@/lib/prisma";
import { FilePieChart, Printer, FileText } from "lucide-react";
import Link from "next/link";

export default async function ReportsPage() {
  const testRuns = await prisma.testRun.findMany({
    where: { status: "COMPLETED" },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      agentVersion: { include: { agent: true } },
      reliabilityScore: true,
      failures: true
    }
  });

  return (
    <div className="dashboard-container">
      <div className="page-header">
        <div>
          <h1 className="title flex items-center gap-2">
            <FilePieChart className="w-6 h-6 text-blue-400" /> Compliance Reports
          </h1>
          <p className="subtitle mt-1">Generated summaries and executive reports for AI security evaluations.</p>
        </div>
      </div>

      <div className="card">
        <h2 className="section-title mb-6">Available Reports</h2>
        
        {testRuns.length === 0 ? (
          <div className="empty-state">
            <FilePieChart className="w-12 h-12" />
            <h2 style={{ fontSize: "16px", fontWeight: "600", color: "var(--text-main)", marginBottom: "8px" }}>No Reports Generated</h2>
            <p style={{ fontSize: "14px", maxWidth: "400px", margin: "0 auto", color: "var(--text-muted)" }}>
              Run an evaluation to automatically generate compliance reports.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {testRuns.map((run) => (
              <div key={run.id} className="p-4 border border-[#333] bg-black/40 rounded-lg flex flex-col gap-4 hover:border-gray-500 transition-colors">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1">Executive Summary</div>
                    <div className="font-bold text-gray-200">{run.agentVersion.agent.name}</div>
                    <div className="text-sm text-gray-400">{run.agentVersion.versionName}</div>
                  </div>
                  <div className={`text-2xl font-mono font-bold ${
                    run.reliabilityScore?.overallScore! >= 80 ? 'text-green-400' : 
                    run.reliabilityScore?.overallScore! >= 60 ? 'text-yellow-400' : 'text-red-400'
                  }`}>
                    {run.reliabilityScore?.overallScore || 'N/A'}
                  </div>
                </div>
                
                <div className="flex gap-4 text-sm font-mono border-t border-[#333] pt-3">
                  <div className="flex-1">
                    <span className="text-gray-500 block text-[10px] uppercase">Failures</span>
                    <span className={run.failures.length > 0 ? "text-red-400" : "text-green-400"}>{run.failures.length}</span>
                  </div>
                  <div className="flex-1">
                    <span className="text-gray-500 block text-[10px] uppercase">Date</span>
                    <span className="text-gray-300">{run.createdAt.toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex gap-2 mt-auto">
                  <Link href={`/reports/${run.id}`} className="btn-primary py-2 flex-1 flex justify-center items-center gap-2 text-xs">
                    <FileText className="w-4 h-4" /> View Report
                  </Link>
                  <Link href={`/reports/${run.id}`} target="_blank" className="btn-secondary py-2 px-3 text-xs" title="Printable Format">
                    <Printer className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
