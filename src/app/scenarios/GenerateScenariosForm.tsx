"use client";

import { useState, useEffect } from "react";
import { PlayCircle, Loader2 } from "lucide-react";

export default function GenerateScenariosForm({ agentVersions }: { agentVersions: any[] }) {
  const [loading, setLoading] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ generated: number; total: number; status: string } | null>(null);
  const [formData, setFormData] = useState({
    agentVersionId: agentVersions[0]?.id || "",
    requestedCount: 10,
    difficulty: "HARD",
    categoryContext: "General Adversarial"
  });

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setProgress(null);
    setJobId(null);
    
    try {
      const res = await fetch("/api/scenarios/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });
      
      const data = await res.json();
      if (res.ok) {
        setJobId(data.jobId);
      } else {
        alert("Error: " + data.error);
        setLoading(false);
      }
    } catch (err: any) {
      alert("Error generating scenarios: " + err.message);
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!jobId) return;
    
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/scenarios/job/${jobId}`);
        const data = await res.json();
        
        setProgress({
          generated: data.generatedCount,
          total: data.requestedCount,
          status: data.status
        });
        
        if (data.status === "COMPLETED" || data.status === "FAILED") {
          clearInterval(interval);
          setLoading(false);
          // Refresh the page when done to update server component stats
          if (data.status === "COMPLETED") {
             window.location.reload();
          }
        }
      } catch (err) {
        console.error(err);
      }
    }, 2000);
    
    return () => clearInterval(interval);
  }, [jobId]);

  return (
    <div className="card mt-8">
      <h2 className="section-title">Scenario Generation Engine</h2>
      <form onSubmit={handleGenerate} className="flex gap-4 items-end flex-wrap">
        <div className="form-group mb-0 flex-1 min-w-[200px]">
          <label>Target Agent Version</label>
          <select 
            value={formData.agentVersionId}
            onChange={e => setFormData({...formData, agentVersionId: e.target.value})}
          >
            {agentVersions.map(v => (
              <option key={v.id} value={v.id}>{v.agent.name} ({v.versionName})</option>
            ))}
          </select>
        </div>
        <div className="form-group mb-0 flex-1 min-w-[150px]">
          <label>Scenario Count</label>
          <select
            value={formData.requestedCount}
            onChange={e => setFormData({...formData, requestedCount: Number(e.target.value)})}
          >
            <option value={10}>10</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
            <option value={500}>500</option>
            <option value={1000}>1000+</option>
          </select>
        </div>
        <div className="form-group mb-0 flex-1 min-w-[150px]">
          <label>Difficulty</label>
          <select
            value={formData.difficulty}
            onChange={e => setFormData({...formData, difficulty: e.target.value})}
          >
            <option value="EASY">EASY</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="HARD">HARD</option>
            <option value="EXPERT">EXPERT</option>
          </select>
        </div>
        <div className="form-group mb-0 flex-1 min-w-[150px]">
          <label>Focus Domain</label>
          <input 
            type="text" 
            value={formData.categoryContext}
            onChange={e => setFormData({...formData, categoryContext: e.target.value})}
            placeholder="e.g. Prompt Injection"
          />
        </div>
        
        <button type="submit" className="btn-primary mb-[2px]" disabled={loading || agentVersions.length === 0}>
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />}
          {loading ? 'Generating...' : 'Generate Batch'}
        </button>
      </form>

      {progress && (
        <div className="mt-6">
          <div className="flex justify-between text-sm mb-2 text-gray-400">
            <span>Status: {progress.status}</span>
            <span>{progress.generated} / {progress.total} generated</span>
          </div>
          <div style={{ width: "100%", height: "8px", backgroundColor: "var(--bg-input)", borderRadius: "4px", overflow: "hidden" }}>
            <div style={{ width: `${(progress.generated / progress.total) * 100}%`, height: "100%", backgroundColor: "var(--ai)", transition: "width 0.5s" }}></div>
          </div>
        </div>
      )}
    </div>
  );
}
