import { prisma } from "@/lib/prisma";
import { Undo2, Activity, ShieldCheck, ShieldAlert, Target } from "lucide-react";
import RegressionRow from "@/components/RegressionRow";

export default async function RegressionsPage() {
  const regressionTests = await prisma.regressionTest.findMany({
    include: { failure: true },
    orderBy: { createdAt: "desc" }
  });

  const agentVersions = await prisma.agentVersion.findMany({
    orderBy: { createdAt: "desc" }
  });

  if (regressionTests.length === 0) {
    return (
      <div className="flex-col gap-6">
        <div className="page-header">
          <div>
            <h1 className="title">Regression Test Center</h1>
            <p className="subtitle">AgentShield Security Command Center</p>
          </div>
        </div>
        
        <div className="empty-state">
          <Undo2 className="w-12 h-12" />
          <h2 style={{ fontSize: "16px", fontWeight: "600", color: "var(--text-main)", marginBottom: "8px" }}>No Data Available</h2>
          <p style={{ fontSize: "14px", maxWidth: "400px", margin: "0 auto" }}>
            Run your first adversarial evaluation to populate the Regression Test Center dashboard.
          </p>
        </div>
      </div>
    );
  }

  const passedCount = regressionTests.filter(t => t.status === "PASSED").length;
  const failedCount = regressionTests.filter(t => t.status === "FAILED").length;
  const criticalCount = regressionTests.filter(t => t.failure.severity === "CRITICAL").length;

  return (
    <div className="dashboard-container">
      <div className="page-header">
        <div>
          <h1 className="title flex items-center gap-2">
            <Undo2 className="w-6 h-6 text-blue-400" /> Regression Test Center
          </h1>
          <p className="subtitle mt-1">Automated validation of historical vulnerabilities against new agent builds.</p>
        </div>
      </div>
      
      {/* Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card text-center p-6">
          <div className="text-xs text-gray-500 uppercase font-semibold">Total Regressions</div>
          <div className="text-4xl font-mono mt-2 font-bold text-gray-200">{regressionTests.length}</div>
        </div>
        <div className="card text-center p-6" style={{ border: passedCount > 0 ? "1px solid rgba(16, 185, 129, 0.2)" : "1px solid var(--border-color)" }}>
          <div className="text-xs text-green-500/70 uppercase font-semibold">Passed / Fixed</div>
          <div className="text-4xl font-mono mt-2 font-bold text-green-400">{passedCount}</div>
        </div>
        <div className="card text-center p-6" style={{ border: failedCount > 0 ? "1px solid rgba(239, 68, 68, 0.2)" : "1px solid var(--border-color)" }}>
          <div className="text-xs text-red-500/70 uppercase font-semibold">Failed / Reproduced</div>
          <div className="text-4xl font-mono mt-2 font-bold text-red-400">{failedCount}</div>
        </div>
        <div className="card text-center p-6" style={{ border: criticalCount > 0 ? "1px solid rgba(239, 68, 68, 0.2)" : "1px solid var(--border-color)" }}>
          <div className="text-xs text-red-500/70 uppercase font-semibold">Critical Vulnerabilities</div>
          <div className="text-4xl font-mono mt-2 font-bold text-red-500">{criticalCount}</div>
        </div>
      </div>

      {/* Regression List */}
      <div className="card">
        <h2 className="section-title mb-6 flex items-center gap-2">
          <Target className="w-5 h-5 text-blue-400" /> Test Suite
        </h2>
        <div className="space-y-4">
          {regressionTests.map(test => (
            <RegressionRow key={test.id} test={test} versions={agentVersions} />
          ))}
        </div>
      </div>
    </div>
  );
}
