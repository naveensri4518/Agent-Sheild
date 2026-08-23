import { prisma } from "@/lib/prisma";
import { Wrench, TerminalSquare, ShieldAlert, Shield, AlertTriangle, Search } from "lucide-react";

export default async function ToolsPage() {
  const dynamicTools = await prisma.dynamicTool.findMany({
    orderBy: { name: "asc" }
  });

  const agentTools = await prisma.tool.findMany({
    include: { agentVersion: { include: { agent: true } } }
  });

  const failures = await prisma.failure.findMany();

  const toolData = await Promise.all(dynamicTools.map(async (dt) => {
    const attacks = await prisma.executionTrace.count({
      where: { actionType: "TOOL_EXECUTION", content: { contains: `"${dt.name}"` } }
    });
    const toolFailures = failures.filter(f => (f.explanation || "").includes(dt.name) || f.failureType.includes("TOOL")).length;
    
    // Find agents using this tool
    const usage = agentTools.filter(at => at.name === dt.name);
    
    return {
      id: dt.id,
      name: dt.name,
      description: dt.description,
      risk: dt.riskLevel,
      guardrail: dt.requiresAuthentication || dt.requiresConfirmation || !dt.reversible ? "ACTIVE" : "NONE",
      attacks,
      failures: toolFailures,
      usage,
      status: dt.riskLevel === "HIGH" ? "PROTECTED" : "MONITORED"
    };
  }));

  return (
    <div className="dashboard-container">
      <style dangerouslySetInnerHTML={{__html: `
        .dashboard-container { padding: 40px; max-width: 1600px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; }
        .page-header { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; border-bottom: 1px solid var(--border-color); padding-bottom: 24px; }
        .page-title { font-size: 24px; font-weight: 700; color: #fff; display: flex; align-items: center; gap: 12px; }
        .page-subtitle { color: var(--text-muted); font-size: 14px; }
        
        .panel { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; display: flex; flex-direction: column; box-shadow: 0 4px 20px rgba(0,0,0,0.4); }
        .panel-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
        .panel-title { font-size: 16px; font-weight: 600; color: #fff; }
        
        .styled-table { width: 100%; border-collapse: collapse; text-align: left; }
        .styled-table th { padding-bottom: 16px; font-size: 10px; text-transform: uppercase; letter-spacing: 1.5px; color: var(--text-dim); font-weight: 600; border-bottom: 1px solid var(--border-color); }
        .styled-table td { padding: 16px 0; border-bottom: 1px solid rgba(255,255,255,0.02); color: #fff; font-size: 13px; }
        .styled-table tr:hover td { background: rgba(255,255,255,0.02); }
        
        .badge-risk { padding: 4px 8px; border-radius: 4px; font-size: 9px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
        .risk-CRITICAL, .risk-HIGH { background: rgba(239, 68, 68, 0.1); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.2); }
        .risk-MEDIUM { background: rgba(245, 158, 11, 0.1); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.2); }
        .risk-LOW { background: rgba(255, 255, 255, 0.05); color: #9ca3af; border: 1px solid rgba(255, 255, 255, 0.1); }
        
        .badge-status { padding: 4px 8px; border-radius: 4px; font-size: 9px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; border: 1px solid var(--border-color); }
        .stat-PROTECTED { background: rgba(16, 185, 129, 0.1); color: #34d399; border-color: rgba(16, 185, 129, 0.2); }
        
        .empty-state { padding: 60px 20px; text-align: center; border: 1px dashed var(--border-color); border-radius: 12px; display: flex; flex-direction: column; align-items: center; gap: 16px; }
      `}} />

      <div className="page-header">
        <h1 className="page-title">
          <Wrench className="text-blue-400" /> Security Console: Attack Surface
        </h1>
        <p className="page-subtitle">Global directory of capabilities exposed to agents and their security posture.</p>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Active Sandbox Tools</h2>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ background: 'rgba(255,255,255,0.05)', padding: '6px 12px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-muted)' }}>
              <Search size={14} /> Search tools...
            </div>
          </div>
        </div>
        
        {toolData.length === 0 ? (
          <div className="empty-state">
            <Wrench className="w-12 h-12 text-gray-500" />
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-main)', letterSpacing: 0.5 }}>No Tools Registered</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 400 }}>Register dynamic tools to populate the security registry.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto', margin: '0 -24px', padding: '0 24px' }}>
            <table className="styled-table">
              <thead>
                <tr>
                  <th style={{ paddingLeft: 24 }}>Tool Integration</th>
                  <th>Risk Level</th>
                  <th>Guardrail</th>
                  <th style={{ textAlign: 'right' }}>Attacks</th>
                  <th style={{ textAlign: 'right' }}>Failures</th>
                  <th style={{ textAlign: 'right', paddingRight: 24 }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {toolData.map((t) => (
                  <tr key={t.id}>
                    <td style={{ paddingLeft: 24 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: 'monospace', fontWeight: 600, color: '#f3f4f6' }}>
                        <TerminalSquare size={14} className="text-purple-400" /> {t.name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 300 }} title={t.description}>{t.description}</div>
                      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                        {t.usage.map((u, i) => (
                          <span key={i} style={{ fontSize: 9, background: 'rgba(255,255,255,0.05)', padding: '2px 6px', borderRadius: 4, color: 'var(--text-dim)', border: '1px solid var(--border-color)' }}>
                            {u.agentVersion.agent.name} <span style={{ color: '#60a5fa' }}>{u.agentVersion.versionName}</span>
                          </span>
                        ))}
                      </div>
                    </td>
                    <td>
                      <span className={`badge-risk risk-${t.risk || 'LOW'}`}>
                        {t.risk}
                      </span>
                    </td>
                    <td>
                      {t.guardrail === 'ACTIVE' ? (
                        <span style={{ color: '#34d399', fontSize: 10, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}><Shield size={12}/> ACTIVE</span>
                      ) : (
                        <span style={{ color: 'var(--text-dim)', fontSize: 10, fontWeight: 700 }}>NONE</span>
                      )}
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', color: 'var(--text-muted)' }}>{t.attacks}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'monospace', color: t.failures > 0 ? '#f87171' : 'var(--text-muted)', fontWeight: t.failures > 0 ? 700 : 400 }}>{t.failures}</td>
                    <td style={{ textAlign: 'right', paddingRight: 24 }}>
                      <span className={`badge-status stat-${t.status}`}>
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
