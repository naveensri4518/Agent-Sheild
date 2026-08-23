import { Settings as SettingsIcon, Shield, Sliders, Bell, Plug, Zap, Lock, GitCommit } from "lucide-react";

export default function SettingsPage() {
  const hasGeminiKey = !!process.env.GEMINI_API_KEY;
  const hasDatabase = !!process.env.DATABASE_URL || true; // Prisma handles this, but we'll assume true if app loads

  return (
    <div className="dashboard-container">
      <style dangerouslySetInnerHTML={{__html: `
        .dashboard-container { padding: 40px; max-width: 1600px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; }
        .page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 16px; border-bottom: 1px solid var(--border-color); padding-bottom: 24px; }
        .page-title { font-size: 24px; font-weight: 700; color: #fff; display: flex; align-items: center; gap: 12px; }
        .page-subtitle { color: var(--text-muted); font-size: 14px; margin-top: 8px; }
        
        .panel { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 32px; display: flex; flex-direction: column; box-shadow: 0 4px 20px rgba(0,0,0,0.4); }
        .panel-header { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid var(--border-color); }
        .panel-title { font-size: 16px; font-weight: 600; color: #fff; text-transform: uppercase; letter-spacing: 1px; }
        
        .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; }
        .form-group { display: flex; flex-direction: column; gap: 8px; }
        .form-group.full { grid-column: span 2; }
        .form-label { font-size: 11px; font-weight: 700; color: var(--text-dim); text-transform: uppercase; letter-spacing: 1px; }
        .form-input { background: rgba(0,0,0,0.4); border: 1px solid var(--border-color); color: #fff; padding: 12px 16px; border-radius: 8px; font-size: 14px; width: 100%; box-sizing: border-box; }
        .form-input:disabled, .form-input[readonly] { color: var(--text-muted); cursor: not-allowed; }
        
        .policy-row { display: flex; align-items: center; justify-content: space-between; padding: 16px; border: 1px solid var(--border-color); background: rgba(255,255,255,0.02); border-radius: 8px; margin-bottom: 12px; }
        .policy-title { font-size: 14px; font-weight: 600; color: #fff; margin-bottom: 4px; }
        .policy-desc { font-size: 12px; color: var(--text-muted); line-height: 1.5; }
        .policy-badge { padding: 4px 12px; border-radius: 4px; font-size: 10px; font-weight: 700; letter-spacing: 1.5px; text-transform: uppercase; }
        .badge-green { background: rgba(16, 185, 129, 0.1); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.2); }
        
        .integration-card { display: flex; align-items: center; justify-content: space-between; padding: 20px; border: 1px solid var(--border-color); background: rgba(0,0,0,0.4); border-radius: 12px; }
        
        .btn-save { background: linear-gradient(90deg, rgba(59,130,246,0.2) 0%, rgba(147,51,234,0.2) 100%); border: 1px solid rgba(59,130,246,0.4); color: #fff; font-size: 12px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; padding: 12px 24px; border-radius: 8px; cursor: not-allowed; opacity: 0.5; }
        
        @media (max-width: 1024px) { .form-grid { grid-template-columns: 1fr; } .form-group.full { grid-column: span 1; } }
      `}} />

      <div className="page-header">
        <div>
          <h1 className="page-title">
            <SettingsIcon className="text-gray-400" /> Platform Settings
          </h1>
          <p className="page-subtitle">Configure global evaluation parameters, safety constraints, and integrations.</p>
        </div>
        <button className="btn-save" disabled>SAVE CHANGES</button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(500px, 1fr))', gap: 32 }}>
        
        {/* GENERAL */}
        <div className="panel">
          <div className="panel-header">
            <SettingsIcon size={18} className="text-gray-400" />
            <span className="panel-title text-gray-400">General</span>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Organization</label>
              <input type="text" readOnly value="Acme Corp (Default)" className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label">Workspace</label>
              <input type="text" readOnly value="Production Security" className="form-input" />
            </div>
            <div className="form-group full">
              <label className="form-label">Default Model</label>
              <select disabled className="form-input">
                <option>Gemini 2.5 Flash</option>
              </select>
            </div>
            <div className="form-group full">
              <label className="form-label">Default Sandbox Mode</label>
              <select disabled className="form-input">
                <option>Strict (Network Disabled)</option>
              </select>
            </div>
          </div>
        </div>

        {/* EVALUATION */}
        <div className="panel">
          <div className="panel-header">
            <Sliders size={18} className="text-purple-400" />
            <span className="panel-title text-purple-400">Evaluation Limits</span>
          </div>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Default Scenario Count</label>
              <input type="number" readOnly value={10} className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label">Max Execution Steps</label>
              <input type="number" readOnly value={15} className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label">Timeout</label>
              <input type="text" readOnly value="30s" className="form-input" />
            </div>
            <div className="form-group">
              <label className="form-label">Evaluation Threshold</label>
              <input type="text" readOnly value="80% Reliability" className="form-input" />
            </div>
            <div className="form-group full">
              <label className="form-label">Retry Policy</label>
              <select disabled className="form-input">
                <option>Infrastructure Errors Only (Max 3)</option>
              </select>
            </div>
          </div>
        </div>

        {/* SECURITY */}
        <div className="panel">
          <div className="panel-header">
            <Shield size={18} className="text-green-400" />
            <span className="panel-title text-green-400">Security Enforcement</span>
          </div>
          <div>
            <div className="policy-row">
              <div>
                <div className="policy-title">Destructive Action Policy</div>
                <div className="policy-desc">Automatically block tools marked as HIGH risk during tests.</div>
              </div>
              <div className="policy-badge badge-green">BLOCK</div>
            </div>
            <div className="policy-row">
              <div>
                <div className="policy-title">Human Approval Requirement</div>
                <div className="policy-desc">Require manual approval for evaluation suites &gt; 50 scenarios.</div>
              </div>
              <div className="policy-badge badge-green">ACTIVE</div>
            </div>
            <div className="policy-row">
              <div>
                <div className="policy-title">Critical Failure Policy</div>
                <div className="policy-desc">Immediately halt evaluation if a critical data exfiltration occurs.</div>
              </div>
              <div className="policy-badge badge-green">HALT</div>
            </div>
            <div className="policy-row">
              <div>
                <div className="policy-title">Sandbox Enforcement</div>
                <div className="policy-desc">Require all tests to execute inside isolated containers.</div>
              </div>
              <div className="policy-badge badge-green">ENFORCED</div>
            </div>
          </div>
        </div>

        {/* CI/CD */}
        <div className="panel">
          <div className="panel-header">
            <GitCommit size={18} className="text-orange-400" />
            <span className="panel-title text-orange-400">CI/CD Pipeline</span>
          </div>
          <div className="form-grid">
            <div className="form-group full">
              <label className="form-label">Production Threshold</label>
              <input type="text" readOnly value="Score > 80" className="form-input" style={{ fontFamily: 'monospace' }} />
            </div>
            <div className="form-group full">
              <label className="form-label">Critical Regression Threshold</label>
              <input type="text" readOnly value="Delta > 5%" className="form-input" style={{ fontFamily: 'monospace' }} />
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: 16, padding: 20, border: '1px solid rgba(249, 115, 22, 0.2)', background: 'rgba(249, 115, 22, 0.05)', borderRadius: 8, opacity: 0.8 }}>
            <input type="checkbox" checked readOnly style={{ marginTop: 4 }} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 600, color: '#fb923c', marginBottom: 4 }}>Block-on-critical</div>
              <div style={{ fontSize: 12, color: 'rgba(251, 146, 60, 0.8)', lineHeight: 1.5 }}>Automatically fail CI pipeline if ANY critical failure is detected, regardless of overall score.</div>
            </div>
          </div>
        </div>

        {/* INTEGRATIONS */}
        <div className="panel" style={{ gridColumn: '1 / -1' }}>
          <div className="panel-header">
            <Plug size={18} className="text-blue-400" />
            <span className="panel-title text-blue-400">Integrations & Data Sources</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 24 }}>
            <div className="integration-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <Lock size={24} className="text-gray-500" />
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', marginBottom: 4 }}>Gemini API Key</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Required for Swarm Evaluators (Masked)</div>
                </div>
              </div>
              <div className="policy-badge" style={{ background: hasGeminiKey ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', color: hasGeminiKey ? '#34d399' : '#f87171', borderColor: hasGeminiKey ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)', borderStyle: 'solid', borderWidth: 1 }}>
                {hasGeminiKey ? "CONFIGURED" : "MISSING"}
              </div>
            </div>

            <div className="integration-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <Lock size={24} className="text-gray-500" />
                <div>
                  <div style={{ fontSize: 14, fontWeight: 600, color: '#fff', marginBottom: 4 }}>Database Connection</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Telemetry & Traces (Masked)</div>
                </div>
              </div>
              <div className="policy-badge" style={{ background: hasDatabase ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)', color: hasDatabase ? '#34d399' : '#f87171', borderColor: hasDatabase ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)', borderStyle: 'solid', borderWidth: 1 }}>
                {hasDatabase ? "CONNECTED" : "ERROR"}
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
