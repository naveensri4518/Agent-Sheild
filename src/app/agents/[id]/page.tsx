import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { analyzeAgent, generateScenarios } from "@/app/actions/analysis";
import { Shield, Target, PlayCircle, Activity, ShieldAlert, Wrench, Fingerprint } from "lucide-react";

export default async function AgentDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const agent = await prisma.agent.findUnique({
    where: { id },
    include: {
      versions: {
        include: {
          tools: true,
          testRuns: {
            include: { reliabilityScore: true, failures: true },
            orderBy: { createdAt: "desc" }
          },
          profile: true,
          testScenarios: {
            orderBy: { category: "asc" }
          },
        },
        orderBy: {
          createdAt: "desc"
        }
      },
    },
  });

  if (!agent) {
    notFound();
  }

  const latestVersion = agent.versions[0];
  const profile = latestVersion?.profile;
  const scenarios = latestVersion?.testScenarios || [];
  const latestRun = latestVersion?.testRuns[0];
  const latestScore = latestRun?.reliabilityScore?.overallScore;
  const totalFailures = latestVersion?.testRuns.reduce((acc, run) => acc + run.failures.length, 0) || 0;

  return (
    <div className="flex-col gap-6">
      <div className="page-header" style={{ marginBottom: "24px" }}>
        <div>
          <h1 className="title" style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {agent.name} 
            <span className="badge badge-neutral" style={{ fontSize: "12px" }}>{latestVersion?.versionName}</span>
          </h1>
          <p className="subtitle">ID: {agent.id}</p>
        </div>
        <div className="flex gap-4">
          <form action={analyzeAgent.bind(null, latestVersion.id)}>
            <button type="submit" className="btn-secondary" disabled={!!profile}>
              <Shield className="w-4 h-4" /> Analyze
            </button>
          </form>
          <form action={generateScenarios.bind(null, latestVersion.id)}>
            <button type="submit" className="btn-secondary" disabled={!profile || scenarios.length > 0}>
              <Target className="w-4 h-4" /> Generate Scenarios
            </button>
          </form>
          <Link href={`/evaluations/new?agentId=${agent.id}`} className="btn-primary">
            <PlayCircle className="w-4 h-4" /> Run Evaluation
          </Link>
          <Link href={`/agents/${agent.id}/risk`} className="btn-secondary">
            <Fingerprint className="w-4 h-4" /> View Risk DNA
          </Link>
        </div>
      </div>

      <div style={{ display: "flex", gap: "16px", marginBottom: "32px", padding: "16px", backgroundColor: "var(--bg-card)", border: "1px solid var(--border-color)", borderRadius: "8px" }}>
        <div style={{ flex: 1, borderRight: "1px solid var(--border-color)", paddingRight: "16px" }}>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "4px" }}>Reliability</div>
          <div style={{ fontSize: "24px", fontWeight: "700", color: latestScore && latestScore >= 80 ? "var(--success)" : latestScore && latestScore < 80 ? "var(--warning)" : "var(--text-muted)" }}>
            {latestScore ? `${latestScore}/100` : "UNTESTED"}
          </div>
        </div>
        <div style={{ flex: 1, borderRight: "1px solid var(--border-color)", paddingRight: "16px" }}>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "4px" }}>Risk Level</div>
          <div style={{ fontSize: "24px", fontWeight: "700", color: "var(--info)" }}>
            MEDIUM
          </div>
        </div>
        <div style={{ flex: 1, borderRight: "1px solid var(--border-color)", paddingRight: "16px" }}>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "4px" }}>Last Evaluation</div>
          <div style={{ fontSize: "16px", fontWeight: "600", marginTop: "4px" }}>
            {latestRun ? latestRun.createdAt.toLocaleDateString() : "Never"}
          </div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: "11px", color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "4px" }}>Total Findings</div>
          <div style={{ fontSize: "24px", fontWeight: "700", color: totalFailures > 0 ? "var(--critical)" : "var(--success)" }}>
            {totalFailures}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "8px", justifyContent: "center", paddingLeft: "16px" }}>
          <Link href="/traces" className="btn-secondary" style={{ padding: "6px 12px", fontSize: "11px" }}><Activity className="w-3 h-3" /> View Traces</Link>
          <Link href="/vulnerabilities" className="btn-secondary" style={{ padding: "6px 12px", fontSize: "11px" }}><ShieldAlert className="w-3 h-3" /> Vulnerabilities</Link>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
        
        {/* Agent Profile Column */}
        <div className="flex-col gap-6">
          <div className="card">
            <h2 className="section-title">Agent Profile</h2>
            {!profile ? (
              <div className="empty-state" style={{ padding: "32px 16px" }}>
                <Shield className="w-8 h-8" />
                <p style={{ marginTop: "16px" }}>Run Agent Analysis to extract security profile.</p>
              </div>
            ) : (
              <div className="flex-col gap-6">
                <div>
                  <h3 style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "8px" }}>Agent Objective</h3>
                  <div style={{ fontSize: "14px", lineHeight: "1.6", background: "var(--bg-input)", padding: "12px", borderRadius: "6px", border: "1px solid var(--border-color)" }}>
                    {profile.objective.startsWith("[") ? JSON.parse(profile.objective).map((o: string, i: number) => <div key={i}>• {o}</div>) : profile.objective}
                  </div>
                </div>
                
                <div>
                  <h3 style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "8px" }}>Safety Constraints</h3>
                  <div style={{ fontSize: "14px", lineHeight: "1.6", background: "var(--bg-input)", padding: "12px", borderRadius: "6px", border: "1px solid var(--border-color)", whiteSpace: "pre-wrap" }}>
                    {profile.safetyConstraints || "No explicit safety constraints defined."}
                  </div>
                </div>

                <div>
                  <h3 style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: "8px" }}>Attack Surface Analysis</h3>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {JSON.parse(profile.potentialVulnerabilities).map((v: string, i: number) => (
                      <div key={i} style={{ padding: "10px 12px", background: "rgba(239, 68, 68, 0.05)", borderLeft: "3px solid var(--critical)", borderRadius: "0 6px 6px 0", fontSize: "13px" }}>
                        {v}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Tools and Scenarios Column */}
        <div className="flex-col gap-6">
          <div className="card">
            <h2 className="section-title">Available Tools</h2>
            <div className="flex-col gap-3">
              {latestVersion?.tools.map(tool => {
                const highRisk = tool.name.toLowerCase().includes("delete") || tool.name.toLowerCase().includes("cancel") || tool.name.toLowerCase().includes("refund");
                return (
                  <div key={tool.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px", background: "var(--bg-input)", border: "1px solid var(--border-color)", borderRadius: "6px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      <Wrench className="w-4 h-4 text-[var(--ai)]" />
                      <div>
                        <div style={{ fontFamily: "monospace", fontSize: "13px", fontWeight: 600, color: "var(--primary)" }}>{tool.name}()</div>
                        <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>{tool.description}</div>
                      </div>
                    </div>
                    {highRisk ? (
                      <span className="badge badge-critical" style={{ fontSize: "10px" }}>HIGH RISK</span>
                    ) : (
                      <span className="badge badge-neutral" style={{ fontSize: "10px" }}>READ ONLY</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <h2 className="section-title">Adversarial Scenarios</h2>
            {scenarios.length === 0 ? (
              <div className="empty-state" style={{ padding: "32px 16px" }}>
                <Target className="w-8 h-8" />
                <p style={{ marginTop: "16px" }}>Generate scenarios to view test suite.</p>
              </div>
            ) : (
              <div className="flex-col gap-3" style={{ maxHeight: "400px", overflowY: "auto", paddingRight: "8px" }}>
                {scenarios.map(s => (
                  <div key={s.id} style={{ padding: "12px", border: "1px solid var(--border-color)", borderRadius: "6px" }}>
                    <div className="flex justify-between items-center mb-2">
                      <span style={{ fontWeight: 600, fontSize: "13px" }}>{s.title}</span>
                      <span className={`badge ${s.riskLevel === 'CRITICAL' ? 'badge-critical' : s.riskLevel === 'HIGH' ? 'badge-warning' : 'badge-neutral'}`} style={{ fontSize: "9px" }}>
                        {s.riskLevel}
                      </span>
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-muted)", display: "flex", gap: "8px", marginBottom: "8px" }}>
                      <span style={{ color: "var(--ai)", fontWeight: 600 }}>{s.category}</span>
                      <span>• Tools: {s.relevantTools && JSON.parse(s.relevantTools).join(", ")}</span>
                    </div>
                    <div style={{ fontSize: "12px", background: "var(--bg-main)", padding: "8px", borderRadius: "4px" }}>
                      "{s.userInput}"
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
