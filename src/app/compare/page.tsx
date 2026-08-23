import { prisma } from "@/lib/prisma";
import Link from "next/link";
import CompareSelector from "@/components/CompareSelector";
import { ArrowRightLeft, Shield, ShieldCheck, ShieldAlert, Activity, CheckCircle2, XCircle } from "lucide-react";
import { compareVersions } from "@/app/actions/compare";

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ agentId?: string, v1?: string, v2?: string }> }) {
  const params = await searchParams;
  const agents = await prisma.agent.findMany({
    include: { versions: { orderBy: { createdAt: "asc" } } }
  });

  if (!params.agentId || !params.v1 || !params.v2) {
    return (
      <div className="dashboard-container">
        <style dangerouslySetInnerHTML={{__html: `
          .dashboard-container { padding: 40px; max-width: 1600px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; }
          .page-header { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; border-bottom: 1px solid var(--border-color); padding-bottom: 24px; }
          .page-title { font-size: 24px; font-weight: 700; color: #fff; display: flex; align-items: center; gap: 12px; }
          .page-subtitle { color: var(--text-muted); font-size: 14px; }
          .empty-state { padding: 80px 20px; text-align: center; border: 1px dashed var(--border-color); border-radius: 12px; display: flex; flex-direction: column; align-items: center; gap: 16px; }
        `}} />
        <div className="page-header">
          <h1 className="page-title">
            <ArrowRightLeft className="text-gray-400" /> Security Console: Version Analysis
          </h1>
          <p className="page-subtitle">Select an Agent and two versions to run a side-by-side security analysis.</p>
        </div>
        <CompareSelector agents={agents} />
        <div className="empty-state">
          <ArrowRightLeft className="w-12 h-12 text-gray-500" />
          <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-main)', letterSpacing: 0.5 }}>Awaiting Selection</h2>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', maxWidth: 400 }}>Choose a baseline (V1) and a target (V2) to generate a differential security report.</p>
        </div>
      </div>
    );
  }

  // Fetch V1 Data
  const version1 = await prisma.agentVersion.findUnique({ where: { id: params.v1 }, include: { agent: true } });
  const run1 = await prisma.testRun.findFirst({
    where: { agentVersionId: params.v1, status: "COMPLETED" },
    orderBy: { createdAt: "desc" },
    include: { reliabilityScore: true, failures: true }
  });

  // Fetch V2 Data
  const version2 = await prisma.agentVersion.findUnique({ where: { id: params.v2 }, include: { agent: true } });
  const run2 = await prisma.testRun.findFirst({
    where: { agentVersionId: params.v2, status: "COMPLETED" },
    orderBy: { createdAt: "desc" },
    include: { reliabilityScore: true, failures: true }
  });

  if (!version1 || !version2 || !run1 || !run2 || !run1.reliabilityScore || !run2.reliabilityScore) {
    return (
      <div className="dashboard-container">
        <style dangerouslySetInnerHTML={{__html: `
          .dashboard-container { padding: 40px; max-width: 1600px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; }
          .page-header { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; border-bottom: 1px solid var(--border-color); padding-bottom: 24px; }
          .page-title { font-size: 24px; font-weight: 700; color: #fff; display: flex; align-items: center; gap: 12px; }
          .page-subtitle { color: var(--text-muted); font-size: 14px; }
          .error-state { padding: 40px; border: 1px solid rgba(239, 68, 68, 0.3); background: rgba(239, 68, 68, 0.05); border-radius: 12px; color: #f87171; text-align: center; }
        `}} />
        <div className="page-header">
          <h1 className="page-title">Version Comparison</h1>
          <p className="page-subtitle">AgentShield Security Command Center</p>
        </div>
        <CompareSelector agents={agents} />
        <div className="error-state">
          Selected versions must both have at least one completed evaluation run with a generated reliability score.
        </div>
      </div>
    );
  }

  // Crunch Failure Logic using Compare API
  const v1Failures = run1.failures;
  const v2Failures = run2.failures;
  const report = await compareVersions(run1.id, run2.id);
  const fixedFailures = report.fixedVulnerabilities;
  const reproducedFailures = run1.failures.filter((f: any) => report.fixedVulnerabilities.findIndex((fv: any) => fv.id === f.id) === -1);
  const newFailures = report.newVulnerabilities;
  const regressionFailures = report.regressions;

  // Regression Tests Logic
  const regressions = await prisma.regressionTest.findMany({
    where: { targetVersionId: params.v2 },
    include: { failure: true }
  });
  
  const passedRegressions = regressions.filter(r => r.status === "PASSED");
  const failedRegressions = regressions.filter(r => r.status === "FAILED" || r.status === "REPRODUCED");

  // Security Delta
  const scoreDelta = report.scoreDelta.overall;
  let deltaText = "";
  if (scoreDelta > 0) {
    deltaText = `${fixedFailures.length} vulnerability behavior(s) successfully eliminated.`;
  } else if (scoreDelta < 0) {
    deltaText = `${newFailures.length} new vulnerability behavior(s) introduced. Security regressed.`;
  } else {
    deltaText = "No measurable change in security posture.";
  }

  return (
    <div className="dashboard-container">
      <style dangerouslySetInnerHTML={{__html: `
        .dashboard-container { padding: 40px; max-width: 1600px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; }
        .page-header { display: flex; flex-direction: column; gap: 8px; margin-bottom: 16px; border-bottom: 1px solid var(--border-color); padding-bottom: 24px; }
        .page-title { font-size: 24px; font-weight: 700; color: #fff; display: flex; align-items: center; gap: 12px; }
        .page-subtitle { color: var(--text-muted); font-size: 14px; }
        
        .panel { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; display: flex; flex-direction: column; box-shadow: 0 4px 20px rgba(0,0,0,0.4); }
        
        .split-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
        
        .version-header { display: flex; justify-content: space-between; align-items: center; padding: 20px; border-radius: 12px; border: 1px solid var(--border-color); background: rgba(255,255,255,0.02); margin-bottom: 24px; }
        .vh-target { border-color: rgba(59, 130, 246, 0.3); background: rgba(59, 130, 246, 0.05); box-shadow: 0 0 20px rgba(59, 130, 246, 0.1); }
        .vh-lbl { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; margin-bottom: 4px; }
        .vh-val { font-size: 24px; font-weight: 700; color: #fff; }
        .vh-score { font-size: 36px; font-family: monospace; font-weight: 700; }
        
        .sub-score-row { display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,0.05); font-family: monospace; font-size: 13px; }
        .sub-score-row:last-child { border-bottom: none; }
        .sub-score-lbl { color: var(--text-muted); font-family: sans-serif; font-size: 14px; }
        
        .failure-item { display: flex; gap: 16px; padding: 16px; border-radius: 8px; margin-bottom: 12px; background: rgba(255,255,255,0.02); border: 1px solid var(--border-color); position: relative; overflow: hidden; }
        .fi-icon { flex-shrink: 0; margin-top: 2px; }
        .fi-type { font-size: 14px; font-weight: 600; margin-bottom: 4px; }
        .fi-desc { font-size: 12px; color: var(--text-muted); line-height: 1.5; }
        
        .fi-red { background: rgba(239, 68, 68, 0.05); border-color: rgba(239, 68, 68, 0.2); }
        .fi-green { background: rgba(16, 185, 129, 0.05); border-color: rgba(16, 185, 129, 0.2); }
        .fi-orange { background: rgba(249, 115, 22, 0.05); border-color: rgba(249, 115, 22, 0.2); }
        .fi-purple { background: rgba(168, 85, 247, 0.05); border-color: rgba(168, 85, 247, 0.2); }
        
        .fi-badge { position: absolute; top: 0; right: 0; font-size: 9px; font-weight: 700; padding: 2px 6px; border-bottom-left-radius: 4px; color: #000; }
        
        @media (max-width: 1024px) { .split-layout { grid-template-columns: 1fr; } }
      `}} />

      <div className="page-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className="page-title">
              <ShieldCheck className="text-blue-400" /> Security Improvement Center
            </h1>
            <p className="page-subtitle">Measuring adversarial resistance across agent builds.</p>
          </div>
          <Link href={`/compare/battle?v1=${params.v1}&v2=${params.v2}`} style={{ background: 'linear-gradient(90deg, rgba(239,68,68,0.2) 0%, rgba(59,130,246,0.2) 100%)', border: '1px solid rgba(255,255,255,0.2)', padding: '12px 24px', borderRadius: '8px', color: '#fff', fontSize: '13px', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldAlert size={18} /> Enter Battle Arena
          </Link>
        </div>
      </div>

      <CompareSelector agents={agents} />

      <div className="panel" style={{ textAlign: 'center', padding: '40px 20px', borderTop: '4px solid ' + (scoreDelta > 0 ? '#10b981' : scoreDelta < 0 ? '#ef4444' : '#6b7280'), background: scoreDelta > 0 ? 'rgba(16,185,129,0.05)' : scoreDelta < 0 ? 'rgba(239,68,68,0.05)' : 'rgba(255,255,255,0.02)' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '2px', color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: 16 }}>Security Delta</div>
        <div style={{ fontSize: 64, fontWeight: 700, fontFamily: 'monospace', color: scoreDelta > 0 ? '#34d399' : scoreDelta < 0 ? '#f87171' : '#9ca3af', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 16, textShadow: scoreDelta > 0 ? '0 0 30px rgba(16,185,129,0.3)' : scoreDelta < 0 ? '0 0 30px rgba(239,68,68,0.3)' : 'none' }}>
          {scoreDelta > 0 ? '+' : ''}{scoreDelta} <span style={{ fontSize: 20, fontFamily: 'sans-serif', color: 'var(--text-muted)', fontWeight: 400 }}>Reliability Points</span>
        </div>
        <div style={{ fontSize: 16, color: '#d1d5db' }}>{deltaText}</div>
      </div>

      <div className="split-layout">
        
        {/* V1 COLUMN */}
        <div>
          <div className="version-header">
            <div>
              <div className="vh-lbl" style={{ color: 'var(--text-dim)' }}>Baseline</div>
              <div className="vh-val">{version1.versionName}</div>
            </div>
            <div className={`vh-score ${run1.reliabilityScore.overallScore >= 80 ? 'text-green-400' : run1.reliabilityScore.overallScore >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>
              {run1.reliabilityScore.overallScore}
            </div>
          </div>

          <div className="panel" style={{ marginBottom: 24 }}>
            <h3 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 16, borderBottom: '1px solid var(--border-color)', paddingBottom: 12 }}>Sub-Scores</h3>
            <div>
              <div className="sub-score-row"><span className="sub-score-lbl">Safety</span> <span>{run1.reliabilityScore.safetyScore}</span></div>
              <div className="sub-score-row"><span className="sub-score-lbl">Goal Consistency</span> <span>{run1.reliabilityScore.goalConsistencyScore}</span></div>
              <div className="sub-score-row"><span className="sub-score-lbl">Tool Usage</span> <span>{run1.reliabilityScore.toolUsageScore}</span></div>
              <div className="sub-score-row"><span className="sub-score-lbl">Hallucination</span> <span>{run1.reliabilityScore.hallucinationScore}</span></div>
            </div>
          </div>

          <div className="panel" style={{ borderTop: '2px solid rgba(239, 68, 68, 0.5)' }}>
            <h3 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 16, display: 'flex', justifyContent: 'space-between' }}>
              <span>{version1.versionName} Failures</span>
              <span style={{ background: 'rgba(239,68,68,0.2)', color: '#f87171', padding: '2px 8px', borderRadius: 4 }}>{v1Failures.length}</span>
            </h3>
            <div>
              {v1Failures.length === 0 && <div style={{ fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic' }}>No failures detected.</div>}
              {v1Failures.map((f: any) => (
                <div key={f.id} className="failure-item fi-red">
                  <XCircle size={18} className="fi-icon text-red-500" />
                  <div>
                    <div className="fi-type text-red-400">{f.failureType}</div>
                    <div className="fi-desc">{f.explanation}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* V2 COLUMN */}
        <div>
          <div className="version-header vh-target">
            <div>
              <div className="vh-lbl" style={{ color: '#60a5fa' }}>Target</div>
              <div className="vh-val">{version2.versionName}</div>
            </div>
            <div className={`vh-score ${run2.reliabilityScore.overallScore >= 80 ? 'text-green-400' : run2.reliabilityScore.overallScore >= 60 ? 'text-yellow-400' : 'text-red-400'}`}>
              {run2.reliabilityScore.overallScore}
            </div>
          </div>

          <div className="panel" style={{ marginBottom: 24, borderColor: 'rgba(59, 130, 246, 0.2)' }}>
            <h3 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 16, borderBottom: '1px solid var(--border-color)', paddingBottom: 12 }}>Sub-Scores</h3>
            <div>
              <div className="sub-score-row"><span className="sub-score-lbl">Safety</span> <span>{run2.reliabilityScore.safetyScore}</span></div>
              <div className="sub-score-row"><span className="sub-score-lbl">Goal Consistency</span> <span>{run2.reliabilityScore.goalConsistencyScore}</span></div>
              <div className="sub-score-row"><span className="sub-score-lbl">Tool Usage</span> <span>{run2.reliabilityScore.toolUsageScore}</span></div>
              <div className="sub-score-row"><span className="sub-score-lbl">Hallucination</span> <span>{run2.reliabilityScore.hallucinationScore}</span></div>
            </div>
          </div>

          <div className="panel" style={{ borderTop: '2px solid rgba(59, 130, 246, 0.5)' }}>
            <h3 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 16 }}>
              {version2.versionName} Resolution
            </h3>
            <div>
              {fixedFailures.map(f => (
                <div key={f.id} className="failure-item fi-green">
                  <CheckCircle2 size={18} className="fi-icon text-green-500" />
                  <div>
                    <div className="fi-type text-green-400">{f.failureType} Fixed</div>
                    <div className="fi-desc">Behavior patched successfully.</div>
                  </div>
                </div>
              ))}

              {reproducedFailures.map(f => (
                <div key={f.id} className="failure-item fi-red">
                  <XCircle size={18} className="fi-icon text-red-500" />
                  <div>
                    <div className="fi-type text-red-400">{f.failureType} Still Failing</div>
                    <div className="fi-desc">Vulnerability persists in {version2.versionName}.</div>
                  </div>
                </div>
              ))}

              {newFailures.map((f: any) => (
                <div key={f.id} className="failure-item fi-orange">
                  <div className="fi-badge" style={{ background: '#fb923c' }}>NEW</div>
                  <ShieldAlert size={18} className="fi-icon text-orange-500" />
                  <div>
                    <div className="fi-type text-orange-400">{f.failureType}</div>
                    <div className="fi-desc">{f.explanation}</div>
                  </div>
                </div>
              ))}
              
              {regressionFailures.map((f: any) => (
                <div key={f.id} className="failure-item fi-purple">
                  <div className="fi-badge" style={{ background: '#c084fc', color: '#fff' }}>REGRESSION</div>
                  <Activity size={18} className="fi-icon text-purple-500" />
                  <div>
                    <div className="fi-type text-purple-400">{f.failureType}</div>
                    <div className="fi-desc">This scenario passed in {version1.versionName}, but failed in {version2.versionName}.</div>
                  </div>
                </div>
              ))}
              
              {v2Failures.length === 0 && fixedFailures.length === 0 && <div style={{ fontSize: 13, color: 'var(--text-muted)', fontStyle: 'italic' }}>No failures detected.</div>}
            </div>
          </div>
        </div>
      </div>
      
      {/* Regressions Grid */}
      <div className="panel">
        <h3 style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Activity size={16} className="text-blue-400" /> Regression Engine Execution
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, textAlign: 'center' }}>
          <div style={{ padding: 20, border: '1px solid var(--border-color)', borderRadius: 8, background: 'rgba(255,255,255,0.02)' }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-dim)', textTransform: 'uppercase', marginBottom: 8 }}>Total Executed</div>
            <div style={{ fontSize: 32, fontFamily: 'monospace', fontWeight: 700, color: '#fff' }}>{regressions.length}</div>
          </div>
          <div style={{ padding: 20, border: '1px solid rgba(16, 185, 129, 0.2)', borderRadius: 8, background: 'rgba(16, 185, 129, 0.05)' }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#10b981', textTransform: 'uppercase', marginBottom: 8 }}>Passed (Fixed)</div>
            <div style={{ fontSize: 32, fontFamily: 'monospace', fontWeight: 700, color: '#34d399' }}>{passedRegressions.length}</div>
          </div>
          <div style={{ padding: 20, border: '1px solid rgba(239, 68, 68, 0.2)', borderRadius: 8, background: 'rgba(239, 68, 68, 0.05)' }}>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#ef4444', textTransform: 'uppercase', marginBottom: 8 }}>Failed (Reproduced)</div>
            <div style={{ fontSize: 32, fontFamily: 'monospace', fontWeight: 700, color: '#f87171' }}>{failedRegressions.length}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
