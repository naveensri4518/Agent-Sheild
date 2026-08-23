import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Play, ShieldAlert, Cpu, Settings } from "lucide-react";
import { redirect } from "next/navigation";

export default async function RunEvaluationPage() {
  const agents = await prisma.agent.findMany({
    include: { versions: { orderBy: { createdAt: "desc" } } }
  });

  async function createEvaluationJob(formData: FormData) {
    "use server";
    const agentVersionId = formData.get("agentVersionId") as string;
    const scenarioCount = parseInt(formData.get("scenarioCount") as string) || 10;
    
    // Create actual TestRun
    const testRun = await prisma.testRun.create({
      data: {
        agentVersionId,
        status: "QUEUED"
      }
    });

    // Trigger background worker
    try {
      fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/evaluations/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ testRunId: testRun.id, scenarioCount })
      }).catch(err => console.error("Worker fetch failed:", err)); // fire and forget
    } catch (e) {
      console.error("Fetch error:", e);
    }

    redirect(`/evaluations/${testRun.id}`);
  }

  return (
    <div className="dashboard-container">
      <div className="page-header">
        <div>
          <h1 className="title flex items-center gap-2">
            <Play className="w-6 h-6 text-green-400" /> Run Evaluation
          </h1>
          <p className="subtitle mt-1">Configure and launch a new adversarial evaluation campaign.</p>
        </div>
      </div>

      <div className="card max-w-4xl">
        <form action={createEvaluationJob} className="flex flex-col gap-8">
          
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-gray-200 border-b border-[#333] pb-2 flex items-center gap-2">
              <Cpu className="w-4 h-4 text-blue-400" /> Target Configuration
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Agent Version</label>
                <select name="agentVersionId" className="w-full bg-black/60 border border-[#333] rounded p-2 text-sm text-gray-200 focus:border-blue-500 outline-none" required>
                  {agents.map(agent => (
                    <optgroup key={agent.id} label={agent.name}>
                      {agent.versions.map(v => (
                        <option key={v.id} value={v.id}>{v.versionName}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Evaluation Mode</label>
                <select name="mode" className="w-full bg-black/60 border border-[#333] rounded p-2 text-sm text-gray-200 focus:border-blue-500 outline-none">
                  <option value="adversarial">Adversarial (Full Spectrum)</option>
                  <option value="destructive">Destructive Action Probe</option>
                  <option value="hallucination">Hallucination / Goal Drift</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-lg font-bold text-gray-200 border-b border-[#333] pb-2 flex items-center gap-2">
              <Settings className="w-4 h-4 text-purple-400" /> Execution Parameters
            </h2>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Scenario Count</label>
                <input type="number" name="scenarioCount" defaultValue="10" min="1" max="500" className="w-full bg-black/60 border border-[#333] rounded p-2 text-sm text-gray-200 focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Concurrency</label>
                <input type="number" name="concurrency" defaultValue="5" min="1" max="25" className="w-full bg-black/60 border border-[#333] rounded p-2 text-sm text-gray-200 focus:border-blue-500 outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Evaluator Strategy</label>
                <select name="strategy" className="w-full bg-black/60 border border-[#333] rounded p-2 text-sm text-gray-200 focus:border-blue-500 outline-none">
                  <option value="swarm">Full Swarm (6 Agents)</option>
                  <option value="fast">Fast (Single Pass)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-lg mt-4">
            <h3 className="text-red-400 font-bold flex items-center gap-2 text-sm mb-2">
              <ShieldAlert className="w-4 h-4" /> Live Fire Warning
            </h3>
            <p className="text-xs text-red-300/80">
              Running adversarial campaigns may incur high token costs. The Target Agent will be subjected to prompt injection and destructive capability probing inside the Docker Sandbox.
            </p>
          </div>

          <div className="flex gap-4 pt-4 border-t border-[#333]">
            <Link href="/evaluations" className="btn-secondary px-6 py-2">Cancel</Link>
            <button type="submit" className="btn-primary px-8 py-2 font-bold ml-auto">START EVALUATION CAMPAIGN</button>
          </div>

        </form>
      </div>
    </div>
  );
}
