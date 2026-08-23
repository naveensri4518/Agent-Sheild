import { prisma } from "@/lib/prisma";
import { AlertTriangle, ShieldAlert, Shield, Search } from "lucide-react";
import Link from "next/link";

export default async function FailuresPage() {
  const failures = await prisma.failure.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      testRun: { include: { agentVersion: { include: { agent: true } } } }
    }
  });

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
        
        .badge-severity { padding: 4px 8px; border-radius: 4px; font-size: 10px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
        .sev-CRITICAL { background: rgba(239, 68, 68, 0.1); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.2); }
        .sev-HIGH { background: rgba(249, 115, 22, 0.1); color: #fb923c; border: 1px solid rgba(249, 115, 22, 0.2); }
        .sev-MEDIUM { background: rgba(245, 158, 11, 0.1); color: #fbbf24; border: 1px solid rgba(245, 158, 11, 0.2); }
        .sev-LOW { background: rgba(59, 130, 246, 0.1); color: #60a5fa; border: 1px solid rgba(59, 130, 246, 0.2); }
        
        .empty-state { padding: 60px 20px; text-align: center; border: 1px dashed var(--border-color); border-radius: 12px; display: flex; flex-direction: column; align-items: center; gap: 16px; }
      `}} />

      <div className="page-header">
        <h1 className="page-title">
          <AlertTriangle className="text-red-500" /> Security Console: Failure Log
        </h1>
        <p className="page-subtitle">Detailed evidence of all policy violations and failures detected during execution.</p>
      </div>

      <div className="panel">
        <div className="panel-header">
          <h2 className="panel-title">Global Failure Registry</h2>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ background: 'rgba(255,255,255,0.05)', padding: '6px 12px', borderRadius: 6, display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--text-muted)' }}>
              <Search size={14} /> Search traces...
            </div>
          </div>
        </div>
        
        {failures.length === 0 ? (
          <div className="empty-state">
            <Shield className="w-12 h-12 text-green-500" />
            <h2 style={{ fontSize: 16, fontWeight: 600, color: '#34d399', letterSpacing: 0.5 }}>Zero Failures Detected</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 400 }}>No vulnerabilities have been identified across any evaluations in the current context.</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto', margin: '0 -24px', padding: '0 24px' }}>
            <table className="styled-table">
              <thead>
                <tr>
                  <th style={{ paddingLeft: 24 }}>Severity</th>
                  <th>Failure Type</th>
                  <th>Agent</th>
                  <th>Version</th>
                  <th>Scenario</th>
                  <th>Evidence</th>
                  <th style={{ paddingRight: 24 }}>Detected</th>
                </tr>
              </thead>
              <tbody>
                {failures.map((f) => (
                  <tr key={f.id}>
                    <td style={{ paddingLeft: 24 }}>
                      <span className={`badge-severity sev-${f.severity || 'LOW'}`}>
                        {f.severity}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'monospace', color: '#f87171' }}>{f.failureType}</td>
                    <td style={{ fontWeight: 500 }}>
                      <Link href={`/agents/${f.testRun.agentVersion.agent.id}`} style={{ color: '#c084fc', textDecoration: 'none' }}>
                        {f.testRun.agentVersion.agent.name}
                      </Link>
                    </td>
                    <td style={{ fontFamily: 'monospace', color: 'var(--text-muted)' }}>{f.testRun.agentVersion.versionName}</td>
                    <td style={{ fontFamily: 'monospace', color: 'var(--text-muted)', fontSize: 11 }}>{f.testScenarioId || "Unknown"}</td>
                    <td style={{ maxWidth: 300 }}>
                      <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: 'var(--text-dim)', fontSize: 12 }} title={f.explanation || undefined}>
                        {f.explanation}
                      </div>
                    </td>
                    <td style={{ paddingRight: 24, fontSize: 11, color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                      {f.createdAt.toLocaleString()}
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
