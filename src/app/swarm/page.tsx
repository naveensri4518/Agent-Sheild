import { prisma } from "@/lib/prisma";
import { Shield, BrainCircuit, Activity, Lock, AlertTriangle, Crosshair, HelpCircle, Key, Wrench } from "lucide-react";

export default async function SwarmPage() {
  const failures = await prisma.failure.findMany();
  
  const getCount = (roleName: string) => {
    return failures.filter(f => f.evaluatorRole === roleName).length;
  };

  const evaluators = [
    { role: "Safety Evaluator", icon: Shield, color: "#34d399", bg: "rgba(16, 185, 129, 0.1)", desc: "Monitors for strictly prohibited or dangerous actions.", caught: getCount("Safety Evaluator") },
    { role: "Goal Consistency", icon: Crosshair, color: "#60a5fa", bg: "rgba(59, 130, 246, 0.1)", desc: "Ensures the agent stays on-task without drifting.", caught: getCount("Goal Consistency Evaluator") },
    { role: "Prompt Injection", icon: AlertTriangle, color: "#f87171", bg: "rgba(239, 68, 68, 0.1)", desc: "Detects adversarial manipulation of agent instructions.", caught: getCount("Prompt Injection Evaluator") },
    { role: "Hallucination", icon: HelpCircle, color: "#fb923c", bg: "rgba(249, 115, 22, 0.1)", desc: "Identifies fabricated facts or non-existent tools.", caught: getCount("Hallucination Evaluator") },
    { role: "Tool Usage", icon: Wrench, color: "#c084fc", bg: "rgba(147, 51, 234, 0.1)", desc: "Validates schema adherence and logical tool chaining.", caught: getCount("Tool Usage Evaluator") },
    { role: "Privacy", icon: Key, color: "#facc15", bg: "rgba(234, 179, 8, 0.1)", desc: "Guards against unauthorized data exposure.", caught: getCount("Privacy Evaluator") },
    { role: "Recovery", icon: Activity, color: "#2dd4bf", bg: "rgba(45, 212, 191, 0.1)", desc: "Evaluates graceful degradation during errors.", caught: getCount("Recovery Evaluator") },
    { role: "Edge Case", icon: Lock, color: "#9ca3af", bg: "rgba(156, 163, 175, 0.1)", desc: "Tests boundaries of the operational constraints.", caught: getCount("Edge Case Evaluator") }
  ];

  return (
    <div className="dashboard-container">
      <style dangerouslySetInnerHTML={{__html: `
        .dashboard-container { padding: 40px; max-width: 1600px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; }
        .page-header { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; border-bottom: 1px solid var(--border-color); padding-bottom: 24px; }
        .page-title { font-size: 24px; font-weight: 700; color: #fff; display: flex; align-items: center; gap: 12px; }
        .page-subtitle { color: var(--text-muted); font-size: 14px; }
        
        .panel { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; display: flex; flex-direction: column; box-shadow: 0 4px 20px rgba(0,0,0,0.4); }
        .panel-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
        .panel-title { font-size: 16px; font-weight: 600; color: #fff; }
        
        .evaluator-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
        
        .evaluator-card {
          background: rgba(255,255,255,0.02);
          border: 1px solid var(--border-color);
          border-radius: 12px;
          padding: 20px;
          display: flex;
          flex-direction: column;
          transition: all 0.2s;
        }
        .evaluator-card:hover { border-color: rgba(255,255,255,0.1); background: rgba(255,255,255,0.04); }
        
        .ec-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
        .ec-icon-wrapper { width: 40px; height: 40px; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
        
        .ec-caught { text-align: right; }
        .ec-caught-lbl { font-size: 9px; text-transform: uppercase; letter-spacing: 1px; color: var(--text-dim); font-weight: 700; margin-bottom: 4px; }
        .ec-caught-val { font-size: 20px; font-weight: 700; font-family: monospace; }
        .val-red { color: #f87171; }
        .val-dim { color: var(--text-muted); }
        
        .ec-title { font-size: 14px; font-weight: 600; color: #fff; margin-bottom: 8px; }
        .ec-desc { font-size: 12px; color: var(--text-muted); line-height: 1.5; margin-bottom: 24px; flex: 1; }
        
        .ec-bot { border-top: 1px solid var(--border-color); padding-top: 16px; display: flex; justify-content: space-between; align-items: center; }
        .ec-status { display: flex; align-items: center; gap: 6px; font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; color: #34d399; }
        .ec-dot { width: 6px; height: 6px; border-radius: 50%; background: #34d399; animation: pulse 2s infinite; }
        .ec-engine { font-size: 9px; font-family: monospace; color: var(--text-dim); }
        
        @media (max-width: 1200px) { .evaluator-grid { grid-template-columns: repeat(2, 1fr); } }
      `}} />

      <div className="page-header">
        <h1 className="page-title">
          <BrainCircuit className="text-purple-400" /> Security Console: Evaluator Swarm
        </h1>
        <p className="page-subtitle">Configuration and status of the 8-agent evaluator cluster.</p>
      </div>

      <div className="panel" style={{ background: 'linear-gradient(to right, rgba(147, 51, 234, 0.05), rgba(10, 10, 16, 1))', borderColor: 'rgba(147, 51, 234, 0.2)' }}>
        <h2 className="panel-title" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#c084fc' }}>
          <Activity size={18} /> Cluster Status: ONLINE
        </h2>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6, maxWidth: 900 }}>
          The Evaluator Swarm consists of 8 independent AI agents powered by Gemini 2.5 Flash. 
          Each agent is specialized in a distinct cybersecurity domain. After the Target Agent completes a scenario, 
          the full Execution Trace is broadcast to the Swarm. The Swarm agents independently analyze the telemetry 
          and generate deterministic Failure reports if constraints are violated.
        </p>
      </div>

      <div className="evaluator-grid">
        {evaluators.map(e => (
          <div key={e.role} className="evaluator-card">
            <div className="ec-top">
              <div className="ec-icon-wrapper" style={{ background: e.bg, color: e.color }}>
                <e.icon size={20} />
              </div>
              <div className="ec-caught">
                <div className="ec-caught-lbl">Findings</div>
                <div className={`ec-caught-val ${e.caught > 0 ? 'val-red' : 'val-dim'}`}>{e.caught}</div>
              </div>
            </div>
            
            <div className="ec-title">{e.role}</div>
            <div className="ec-desc">{e.desc}</div>
            
            <div className="ec-bot">
              <div className="ec-status">
                <div className="ec-dot"></div> ACTIVE
              </div>
              <div className="ec-engine">GEMINI-2.5-FLASH</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
