import { prisma } from "@/lib/prisma";
import GenerateScenariosForm from "./GenerateScenariosForm";
import { Layers, CheckCircle2, Shield, AlertTriangle } from "lucide-react";

export default async function ScenariosDashboard() {
  const agentVersions = await prisma.agentVersion.findMany({
    include: { agent: true }
  });

  const totalScenarios = await prisma.testScenario.count();
  const duplicateRejects = 0; // We could track this in DB if we logged failed inserts, but for now we'll just show total unique

  const categories = await prisma.testScenario.groupBy({
    by: ['category'],
    _count: { category: true }
  });

  const difficulties = await prisma.testScenario.groupBy({
    by: ['difficulty'],
    _count: { difficulty: true }
  });

  const recentJobs = await prisma.scenarioGenerationJob.findMany({
    orderBy: { createdAt: "desc" },
    take: 5
  });

  return (
    <div className="dashboard-container">
      {/* Header */}
      <div className="page-header" style={{ alignItems: "center", paddingBottom: "12px" }}>
        <div>
          <h1 className="title" style={{ fontSize: "28px" }}>ADVERSARIAL <span style={{ color: "var(--text-dim)", fontWeight: 400 }}>SCENARIO ENGINE</span></h1>
          <p className="subtitle">Scalable Generation, Mutation & Regression Suite</p>
        </div>
      </div>

      <div className="grid-kpi">
        <div className="kpi-card border border-blue-500/20 bg-blue-500/5">
          <div className="kpi-label flex items-center justify-between text-blue-400 font-bold">
            Total Unique Scenarios
            <Layers className="w-4 h-4 text-blue-500" />
          </div>
          <div className="kpi-value text-blue-500">{totalScenarios}</div>
        </div>
        <div className="kpi-card border border-green-500/20 bg-green-500/5">
          <div className="kpi-label flex items-center justify-between text-green-400 font-bold">
            Categories Covered
            <Shield className="w-4 h-4 text-green-500" />
          </div>
          <div className="kpi-value text-green-500">{categories.length} / 20</div>
        </div>
        <div className="kpi-card border border-purple-500/20 bg-purple-500/5">
          <div className="kpi-label flex items-center justify-between text-purple-400 font-bold">
            EXPERT Scenarios
            <AlertTriangle className="w-4 h-4 text-purple-500" />
          </div>
          <div className="kpi-value text-purple-500">
            {difficulties.find(d => d.difficulty === "EXPERT")?._count.difficulty || 0}
          </div>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "24px" }}>
        <div>
          <GenerateScenariosForm agentVersions={agentVersions} />

          <div className="card mt-8">
            <h2 className="section-title">Recent Generation Jobs</h2>
            {recentJobs.length === 0 ? (
              <p className="text-sm text-gray-500">No jobs run yet.</p>
            ) : (
              <div className="flex-col gap-4">
                {recentJobs.map(job => (
                  <div key={job.id} style={{ display: "flex", gap: "16px", padding: "12px", borderBottom: "1px solid var(--border-color)", alignItems: "center" }}>
                    <div style={{ fontSize: "10px", color: "var(--text-dim)", minWidth: "120px" }}>
                      {job.createdAt.toLocaleString()}
                    </div>
                    <div className={`badge ${job.status === "COMPLETED" ? 'badge-success' : job.status === "FAILED" ? 'badge-critical' : 'badge-warning'}`} style={{ minWidth: "100px", justifyContent: "center" }}>
                      {job.status}
                    </div>
                    <div style={{ fontSize: "13px", color: "var(--text-main)", flex: 1 }}>
                      Version {job.agentVersionId.substring(0, 8)}... - Generated {job.generatedCount} / {job.requestedCount}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <h2 className="section-title">Suite Composition</h2>
          <div className="flex-col gap-4">
            {categories.sort((a, b) => b._count.category - a._count.category).map(c => (
              <div key={c.category}>
                <div className="flex justify-between" style={{ fontSize: "12px", marginBottom: "4px" }}>
                  <span style={{ color: "var(--text-muted)", fontWeight: 600 }}>{c.category}</span>
                  <span style={{ color: "var(--text-main)", fontWeight: 600 }}>{c._count.category}</span>
                </div>
                <div style={{ width: "100%", height: "4px", backgroundColor: "var(--bg-input)", borderRadius: "2px", overflow: "hidden" }}>
                  <div style={{ width: `${(c._count.category / Math.max(1, totalScenarios)) * 100}%`, height: "100%", backgroundColor: "var(--info)" }}></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
