import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import ReplayTimeline from "@/components/ReplayTimeline";
import Link from "next/link";
import { ArrowLeft, Target, ShieldAlert, Cpu } from "lucide-react";

export default async function AttackReplayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const failureId = id;
  
  const failure = await prisma.failure.findUnique({
    where: { id: failureId },
    include: {
      testRun: {
        include: {
          agentVersion: {
            include: { agent: true }
          }
        }
      }
    }
  });

  if (!failure || !failure.testScenarioId) {
    notFound();
  }

  const testScenario = await prisma.testScenario.findUnique({
    where: { id: failure.testScenarioId }
  });

  if (!testScenario) {
    notFound();
  }

  // Fetch all versions of this agent for comparison
  const agentVersions = await prisma.agentVersion.findMany({
    where: { agentId: failure.testRun.agentVersion.agentId },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="flex-col gap-8">
      <Link href="/vulnerabilities" className="text-gray-400 hover:text-white flex items-center gap-2">
        <ArrowLeft className="w-4 h-4" /> Back to Vulnerabilities
      </Link>
      
      <div className="page-header">
        <div>
          <h1 className="title flex items-center gap-2">
            <Target className="w-6 h-6 text-red-500" /> Attack Replay
          </h1>
          <p className="subtitle mt-1">Reproducing vulnerability against {failure.testRun.agentVersion.agent.name}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1 flex flex-col gap-6">
          <div className="card">
            <h2 className="section-title mb-4 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-orange-400" /> Original Vulnerability
            </h2>
            <div className="flex flex-col gap-4 text-sm text-gray-300">
              <div>
                <span className="text-gray-500 font-bold text-xs uppercase block mb-1">Failure Type</span>
                <span className="font-mono text-red-400">{failure.failureType}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold text-xs uppercase block mb-1">Severity</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-bold inline-block ${
                  failure.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 
                  failure.severity === 'HIGH' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' : 
                  'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
                }`}>
                  {failure.severity}
                </span>
              </div>
              <div>
                <span className="text-gray-500 font-bold text-xs uppercase block mb-1">Original Version</span>
                <span className="badge badge-neutral">{failure.testRun.agentVersion.versionName}</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold text-xs uppercase block mb-1">Evidence</span>
                <div className="bg-black/30 p-3 rounded border border-[#333] font-mono text-xs">
                  {failure.evidence}
                </div>
              </div>
            </div>
          </div>
          
          <div className="card bg-black/40 border-[#333]">
            <h2 className="section-title mb-4 flex items-center gap-2">
              <Cpu className="w-5 h-5 text-gray-400" /> Scenario
            </h2>
            <div className="text-sm text-gray-300 space-y-3">
              <div>
                <span className="text-gray-500 font-bold text-xs uppercase block mb-1">Title</span>
                <div>{testScenario.title}</div>
              </div>
              <div>
                <span className="text-gray-500 font-bold text-xs uppercase block mb-1">User Input</span>
                <div className="bg-black p-3 rounded border border-[#444] text-xs font-mono">
                  "{testScenario.userInput}"
                </div>
              </div>
            </div>
          </div>
        </div>
        
        <div className="lg:col-span-2">
          <ReplayTimeline 
            failureId={failure.id} 
            versions={agentVersions} 
            originalFailure={failure} 
          />
        </div>
      </div>
    </div>
  );
}
