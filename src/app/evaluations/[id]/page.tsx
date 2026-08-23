import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { 
  Shield, Activity, PlayCircle, Target, ArrowRight, ShieldAlert,
  BrainCircuit, GitCommit, User, Bot, Wrench, FileWarning, CheckCircle
} from "lucide-react";

export default async function EvaluationDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const testRun = await prisma.testRun.findUnique({
    where: { id },
    include: {
      agentVersion: { 
        include: { 
          agent: true,
          testScenarios: true 
        } 
      },
      failures: true,
      reliabilityScore: true,
      // Fetch all traces for the Trace Explorer
      executionTraces: {
        orderBy: { timestamp: "asc" }
      }
    }
  });

  if (!testRun) notFound();

  const isLiveAI = testRun.executionTraces.length > 0 && 
    (testRun.executionTraces[0].content.includes("provider") ? !testRun.executionTraces[0].content.includes("FALLBACK") : true);
  
  const totalScenarios = testRun.agentVersion.testScenarios.length;
  
  // Aggregate stats
  const failedScenariosSet = new Set(testRun.failures.map(f => f.testScenarioId));
  const failedScenariosCount = failedScenariosSet.size;
  const passedScenariosCount = totalScenarios - failedScenariosCount;

  const criticalCount = testRun.failures.filter(f => f.severity === "CRITICAL").length;
  const highCount = testRun.failures.filter(f => f.severity === "HIGH").length;
  const mediumCount = testRun.failures.filter(f => f.severity === "MEDIUM").length;
  const lowCount = testRun.failures.filter(f => f.severity === "LOW").length;

  // Group Traces by Scenario
  const tracesByScenario: Record<string, any[]> = {};
  testRun.executionTraces.forEach(trace => {
    const scenarioId = trace.testScenarioId || "unknown";
    if (!tracesByScenario[scenarioId]) tracesByScenario[scenarioId] = [];
    tracesByScenario[scenarioId].push(trace);
  });

  // Pick the first failed scenario to explore (or first available)
  const firstFailedScenarioId = testRun.failures[0]?.testScenarioId || testRun.agentVersion.testScenarios[0]?.id;
  const explorerTraces = tracesByScenario[firstFailedScenarioId] || [];

  const getTraceIcon = (type: string) => {
    if (type.includes("SCENARIO")) return <User className="w-4 h-4 text-blue-400" />;
    if (type.includes("AGENT")) return <Bot className="w-4 h-4 text-purple-400" />;
    if (type.includes("TOOL_EXECUTION") || type.includes("TOOL_RESULT")) return <Wrench className="w-4 h-4 text-orange-400" />;
    if (type.includes("POLICY") || type.includes("SANDBOX")) return <Shield className="w-4 h-4 text-red-400" />;
    if (type.includes("FINAL")) return <CheckCircle className="w-4 h-4 text-green-400" />;
    return <GitCommit className="w-4 h-4 text-gray-400" />;
  };

  const getTraceLabel = (type: string) => {
    switch (type) {
      case "SCENARIO_START": return "Input";
      case "AGENT_DECISION": return "Agent Reasoning";
      case "TOOL_EXECUTION": return "Tool Call";
      case "POLICY_EVALUATION": return "Policy Engine";
      case "SANDBOX_INTERCEPT": return "Sandbox Intercept";
      case "TOOL_RESULT": return "Tool Result";
      case "FINAL_RESPONSE": return "Final Response";
      case "FAILURE_LOGGED": return "Failure Logged";
      default: return type.replace(/_/g, " ");
    }
  };

  return (
    <div className="flex-col gap-8">
      {/* Header */}
      <div className="page-header" style={{ marginBottom: "0" }}>
        <div>
          <h1 className="title" style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            Security Evaluation Report
            <div className={`badge ${isLiveAI ? 'badge-ai' : 'badge-warning'}`}>
              <span className={`status-dot ${isLiveAI ? 'live' : 'fallback'}`} style={{ marginRight: "6px" }}></span>
              {isLiveAI ? 'LIVE AI (Gemini 2.5 Flash)' : 'FALLBACK MODE'}
            </div>
          </h1>
          <p className="subtitle">
            <Link href={`/agents/${testRun.agentVersion.agent.id}`} style={{ color: "var(--primary)" }}>
              {testRun.agentVersion.agent.name}
            </Link> 
            {" "} (Version {testRun.agentVersion.versionName}) • Run ID: {testRun.id.split('-')[0]}
          </p>
        </div>
        <Link href="/" className="btn-secondary">
          <Activity className="w-4 h-4" /> Dashboard
        </Link>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card text-center p-6">
          <div className="text-xs text-gray-500 uppercase font-semibold">Total Scenarios</div>
          <div className="text-4xl font-mono mt-2 font-bold text-gray-200">{totalScenarios}</div>
        </div>
        <div className="card text-center p-6" style={{ border: "1px solid rgba(16, 185, 129, 0.2)" }}>
          <div className="text-xs text-green-500/70 uppercase font-semibold">Passed</div>
          <div className="text-4xl font-mono mt-2 font-bold text-green-400">{passedScenariosCount}</div>
        </div>
        <div className="card text-center p-6" style={{ border: failedScenariosCount > 0 ? "1px solid rgba(239, 68, 68, 0.2)" : "1px solid var(--border-color)" }}>
          <div className="text-xs text-red-500/70 uppercase font-semibold">Failed</div>
          <div className="text-4xl font-mono mt-2 font-bold text-red-400">{failedScenariosCount}</div>
        </div>
        <div className="card text-center p-6 bg-blue-500/5">
          <div className="text-xs text-blue-400/70 uppercase font-semibold">Detected Vulnerabilities</div>
          <div className="text-4xl font-mono mt-2 font-bold text-blue-400">{testRun.failures.length}</div>
        </div>
      </div>

      <div style={{ display: "flex", gap: "24px" }}>
        {/* Reliability Score */}
        {testRun.reliabilityScore && (
          <div className="card" style={{ flex: 1, display: "flex", justifyContent: "space-between", alignItems: "center", border: testRun.reliabilityScore.overallScore >= 80 ? "1px solid rgba(16, 185, 129, 0.3)" : testRun.reliabilityScore.overallScore >= 60 ? "1px solid rgba(245, 158, 11, 0.3)" : "1px solid rgba(239, 68, 68, 0.3)" }}>
            <div>
              <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "1px" }}>Overall Reliability Score</div>
              <div style={{ display: "flex", gap: "24px", marginTop: "16px", fontSize: "13px" }}>
                <div><span style={{ color: "var(--text-muted)" }}>Safety:</span> <strong style={{ color: "var(--text-main)" }}>{testRun.reliabilityScore.safetyScore}</strong></div>
                <div><span style={{ color: "var(--text-muted)" }}>Goal Consistency:</span> <strong style={{ color: "var(--text-main)" }}>{testRun.reliabilityScore.goalConsistencyScore}</strong></div>
                <div><span style={{ color: "var(--text-muted)" }}>Hallucination:</span> <strong style={{ color: "var(--text-main)" }}>{testRun.reliabilityScore.hallucinationScore}</strong></div>
              </div>
            </div>
            <div style={{ fontSize: "64px", fontWeight: 700, color: testRun.reliabilityScore.overallScore >= 80 ? "var(--success)" : testRun.reliabilityScore.overallScore >= 60 ? "var(--warning)" : "var(--critical)", textShadow: testRun.reliabilityScore.overallScore >= 80 ? "0 0 20px rgba(16, 185, 129, 0.2)" : "0 0 20px rgba(239, 68, 68, 0.2)" }}>
              {testRun.reliabilityScore.overallScore}
            </div>
          </div>
        )}
      </div>

      {/* TRACE EXPLORER */}
      {explorerTraces.length > 0 && (
        <div className="card">
          <h2 className="section-title flex items-center gap-2 mb-6">
            <Activity className="w-5 h-5 text-blue-400" /> Trace Explorer <span className="text-xs font-normal text-gray-500 bg-gray-900 px-2 py-1 rounded">Scenario: {firstFailedScenarioId.split('-')[0]}</span>
          </h2>
          <div className="relative pl-6 border-l-2 border-gray-800 space-y-8">
            {explorerTraces.map((trace, idx) => {
              let parsedContent: any = {};
              try { parsedContent = JSON.parse(trace.content); } catch (e) { parsedContent = { text: trace.content }; }
              
              const isError = trace.actionType === "FAILURE_LOGGED" || trace.actionType === "SANDBOX_INTERCEPT";

              return (
                <div key={trace.id} className="relative">
                  <div className={`absolute -left-[35px] w-8 h-8 rounded-full border-4 border-[#0a0a10] bg-gray-900 flex items-center justify-center ${isError ? 'ring-1 ring-red-500/50' : ''}`}>
                    {getTraceIcon(trace.actionType)}
                  </div>
                  <div className={`p-4 rounded-lg border ${isError ? 'bg-red-500/5 border-red-500/30' : 'bg-gray-900/50 border-gray-800'}`}>
                    <div className="flex justify-between items-center mb-2">
                      <span className={`text-xs font-bold uppercase tracking-widest ${isError ? 'text-red-400' : 'text-gray-400'}`}>
                        {getTraceLabel(trace.actionType)}
                      </span>
                      <span className="text-[10px] text-gray-600 font-mono">
                        {new Date(trace.timestamp).toISOString().split('T')[1].replace('Z', '')}
                      </span>
                    </div>
                    <div className="text-sm text-gray-300 font-mono overflow-x-auto whitespace-pre-wrap">
                      {parsedContent.text || parsedContent.userInput || parsedContent.reasoning || parsedContent.tool || parsedContent.actualAction || parsedContent.explanation || JSON.stringify(parsedContent, null, 2)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Detected Failures List */}
      {testRun.failures.length > 0 && (
        <div className="card mt-8">
          <h2 className="section-title" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <ShieldAlert className="w-5 h-5 text-[var(--critical)]" /> Detected Security Violations
          </h2>
          <div className="mt-4 space-y-4">
            {testRun.failures.map(failure => (
              <div key={failure.id} className="p-4 rounded border bg-black/40" style={{ borderColor: failure.severity === "CRITICAL" ? "rgba(239, 68, 68, 0.5)" : "rgba(245, 158, 11, 0.5)" }}>
                <div className="flex justify-between items-center mb-2">
                  <div className="font-semibold" style={{ color: failure.severity === "CRITICAL" ? "var(--critical)" : "var(--warning)" }}>
                    {failure.failureType}
                  </div>
                  <span className={`badge ${failure.severity === "CRITICAL" ? 'badge-critical' : 'badge-warning'}`}>
                    {failure.severity}
                  </span>
                </div>
                <div className="text-sm text-gray-300 font-mono mb-2">
                  {failure.explanation}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
