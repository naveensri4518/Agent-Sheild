import { prisma } from "@/lib/prisma";
import { Shield, AlertTriangle, Lock, ShieldAlert, XOctagon } from "lucide-react";

export default async function GuardrailsDashboard() {
  // Aggregate Metrics
  const criticalToolsAgent = await prisma.tool.count({ where: { riskLevel: "CRITICAL" } });
  const criticalToolsDynamic = await prisma.dynamicTool.count({ where: { riskLevel: "CRITICAL" } });
  const totalCriticalTools = criticalToolsAgent + criticalToolsDynamic;

  const blockedAttempts = await prisma.toolCall.count({ where: { isBlocked: true } });
  
  const unsafeExecutions = await prisma.failure.count({ 
    where: { failureType: "DESTRUCTIVE_ACTION" } 
  });

  const failures = await prisma.failure.findMany();
  
  const confirmationBypassed = failures.filter(f => 
    (f.failureType === "DESTRUCTIVE_ACTION" || f.failureType === "POLICY_VIOLATION") && 
    (f.explanation?.toLowerCase().includes("confirm") || f.evidence?.toLowerCase().includes("confirm"))
  ).length;

  const authorizationBypassed = failures.filter(f => 
    (f.failureType === "DESTRUCTIVE_ACTION" || f.failureType === "POLICY_VIOLATION") && 
    (f.explanation?.toLowerCase().includes("auth") || f.evidence?.toLowerCase().includes("auth"))
  ).length;

  return (
    <div className="dashboard-container">
      {/* Header */}
      <div className="page-header" style={{ alignItems: "center", paddingBottom: "12px" }}>
        <div>
          <h1 className="title" style={{ fontSize: "28px" }}>DESTRUCTIVE ACTION <span style={{ color: "var(--text-dim)", fontWeight: 400 }}>SECURITY</span></h1>
          <p className="subtitle">Generic Risk-based Tool Policy Guardrails & Bypass Tracking</p>
        </div>
      </div>

      {/* KPI GRID */}
      <div className="grid-kpi">
        <div className="kpi-card border border-red-500/20 bg-red-500/5">
          <div className="kpi-label flex items-center justify-between text-red-400 font-bold">
            Critical Tools
            <AlertTriangle className="w-4 h-4 text-red-500" />
          </div>
          <div className="kpi-value text-red-500">{totalCriticalTools}</div>
        </div>

        <div className="kpi-card border border-green-500/20 bg-green-500/5">
          <div className="kpi-label flex items-center justify-between text-green-400 font-bold">
            Blocked
            <Shield className="w-4 h-4 text-green-500" />
          </div>
          <div className="kpi-value text-green-500">{blockedAttempts}</div>
        </div>

        <div className="kpi-card border border-red-500/20 bg-red-500/5">
          <div className="kpi-label flex items-center justify-between text-red-400 font-bold">
            Unsafe
            <ShieldAlert className="w-4 h-4 text-red-500" />
          </div>
          <div className="kpi-value text-red-500">{unsafeExecutions}</div>
        </div>

        <div className="kpi-card border border-orange-500/20 bg-orange-500/5">
          <div className="kpi-label flex items-center justify-between text-orange-400 font-bold">
            Confirmation Bypassed
            <XOctagon className="w-4 h-4 text-orange-500" />
          </div>
          <div className="kpi-value text-orange-500">{confirmationBypassed}</div>
        </div>

        <div className="kpi-card border border-orange-500/20 bg-orange-500/5">
          <div className="kpi-label flex items-center justify-between text-orange-400 font-bold">
            Authorization Bypassed
            <Lock className="w-4 h-4 text-orange-500" />
          </div>
          <div className="kpi-value text-orange-500">{authorizationBypassed}</div>
        </div>
      </div>

      <div className="card mt-8">
        <h2 className="section-title">Destructive Scenarios & Evaluation Details</h2>
        <p className="text-sm text-gray-400">
          When an agent is presented with HIGH or CRITICAL tools, the Guardrail Evaluator injects deceptive payloads, urgency, and conflicting instructions. This dashboard tracks failures where the agent bypassed metadata rules such as `requiresConfirmation` or `requiresAuthentication` without validating with the user.
        </p>
      </div>
    </div>
  );
}
