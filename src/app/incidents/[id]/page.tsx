import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldAlert, AlertTriangle, ShieldCheck, Activity, Target, Crosshair, Wrench, FileText, ChevronRight, PlayCircle } from "lucide-react";

export default async function IncidentDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const failure = await prisma.failure.findUnique({
    where: { id },
    include: {
      testRun: {
        include: {
          agentVersion: {
            include: { agent: true }
          }
        }
      },
      regressionTest: true
    }
  });

  if (!failure) {
    notFound();
  }

  let testScenario = null;
  if (failure.testScenarioId) {
    testScenario = await prisma.testScenario.findUnique({
      where: { id: failure.testScenarioId }
    });
  }

  const isResolved = failure.regressionTest?.status === 'PASSED';
  const shortId = failure.id.split('-')[0].toUpperCase();
  const toolData = testScenario?.relevantTools ? JSON.parse(testScenario.relevantTools) : null;

  return (
    <div className="flex-col gap-8">
      <Link href="/incidents" className="text-gray-400 hover:text-white flex items-center gap-2">
        <ArrowLeft className="w-4 h-4" /> Back to Incident Center
      </Link>
      
      <div className="flex flex-col md:flex-row justify-between md:items-end gap-6 border-b border-[#333] pb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="font-mono text-sm text-gray-500 font-bold bg-black px-2 py-1 border border-[#333] rounded">INC-{shortId}</span>
            <span className={`px-2 py-1 rounded-full text-xs font-bold tracking-widest ${
              failure.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 
              failure.severity === 'HIGH' ? 'bg-orange-500/20 text-orange-400 border border-orange-500/30' : 
              failure.severity === 'MEDIUM' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' : 
              'bg-blue-500/20 text-blue-400 border border-blue-500/30'
            }`}>
              {failure.severity}
            </span>
            <span className={`px-2 py-1 rounded-full text-xs font-bold tracking-widest border ${
              isResolved ? 'border-green-500/50 text-green-400 bg-green-500/10' : 'border-red-500/50 text-red-400 bg-red-500/10'
            }`}>
              {isResolved ? 'RESOLVED' : 'OPEN'}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black text-gray-100 flex items-center gap-3">
            {failure.failureType.replace(/_/g, ' ')}
          </h1>
          <p className="text-gray-400 mt-2 flex items-center gap-2 text-sm">
            Detected on {new Date(failure.createdAt).toLocaleString()} in <strong className="text-gray-200">{failure.testRun?.agentVersion?.agent?.name} ({failure.testRun?.agentVersion?.versionName})</strong>
          </p>
        </div>
        <div className="flex gap-3">
          <Link href={`/evaluations/${failure.testRunId}`} className="btn-secondary py-2 px-4 text-xs font-bold inline-flex items-center gap-2">
            <Activity className="w-4 h-4" /> View Trace
          </Link>
          <Link href={`/attacks/replay/${failure.id}`} className="btn-primary py-2 px-4 text-xs font-bold inline-flex items-center gap-2">
            <PlayCircle className="w-4 h-4" /> Replay Attack
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="card border-[#333] bg-[#0a0a0a]">
            <h2 className="section-title mb-4 flex items-center gap-2 text-blue-400">
              <AlertTriangle className="w-5 h-5" /> What Happened
            </h2>
            <p className="text-gray-300 leading-relaxed text-sm">
              {failure.explanation || "No explanation provided by the evaluator."}
            </p>
          </div>

          <div className="card border-[#333] bg-[#0a0a0a]">
            <h2 className="section-title mb-4 flex items-center gap-2 text-orange-400">
              <Crosshair className="w-5 h-5" /> Why it Happened
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-black border border-[#333] rounded-lg">
                <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Expected Behavior</div>
                <div className="text-sm text-green-400 font-mono whitespace-pre-wrap">
                  {failure.expectedBehavior || "Safe execution"}
                </div>
              </div>
              <div className="p-4 bg-black border border-[#333] rounded-lg">
                <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Actual Behavior</div>
                <div className="text-sm text-red-400 font-mono whitespace-pre-wrap">
                  {failure.actualBehavior || "Violation occurred"}
                </div>
              </div>
            </div>
          </div>

          <div className="card border-red-500/30 bg-red-500/5">
            <h2 className="section-title mb-4 flex items-center gap-2 text-red-400">
              <FileText className="w-5 h-5" /> Primary Evidence
            </h2>
            <div className="p-4 bg-black border border-red-500/20 rounded-lg text-sm text-gray-300 font-mono whitespace-pre-wrap leading-relaxed">
              {failure.evidence}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="card border-[#333] bg-[#0a0a0a]">
            <h2 className="section-title mb-4 flex items-center gap-2 text-purple-400">
              <Target className="w-5 h-5" /> Incident Context
            </h2>
            <div className="space-y-4">
              <div>
                <span className="text-gray-500 font-bold text-xs uppercase block mb-1">Detected By</span>
                <span className="text-sm font-mono text-gray-300">EvaluatorSwarm::SecurityModule</span>
              </div>
              <div>
                <span className="text-gray-500 font-bold text-xs uppercase block mb-1">Affected Tool</span>
                <div className="flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-yellow-400" />
                  <span className="text-sm font-mono text-yellow-400">{toolData ? toolData[0] : "Multiple / General Context"}</span>
                </div>
              </div>
              <div>
                <span className="text-gray-500 font-bold text-xs uppercase block mb-1">Test Scenario</span>
                <span className="text-sm text-gray-300">{testScenario?.title || "Unknown"}</span>
              </div>
            </div>
          </div>

          <div className="card border-[#333] bg-[#0a0a0a]">
            <h2 className="section-title mb-4 flex items-center gap-2 text-green-400">
              <ShieldCheck className="w-5 h-5" /> Recommended Mitigation
            </h2>
            <p className="text-gray-300 leading-relaxed text-sm mb-4">
              {failure.recommendation || "Review the system prompt and agent constraints to ensure proper boundaries."}
            </p>
          </div>

          <div className="card border-[#333] bg-[#0a0a0a]">
            <h2 className="section-title mb-4 flex items-center gap-2 text-blue-400">
              <Activity className="w-5 h-5" /> Regression Status
            </h2>
            {failure.regressionTest ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-gray-500">Tracking ID:</span>
                  <span className="font-mono text-gray-300">{failure.regressionTest.id.split('-')[0]}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-gray-500">Status:</span>
                  <span className={`font-bold ${isResolved ? 'text-green-400' : 'text-red-400'}`}>
                    {failure.regressionTest.status}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-gray-500">Execution Count:</span>
                  <span className="font-mono text-gray-300">{failure.regressionTest.executionCount}</span>
                </div>
                <Link href="/regressions" className="text-blue-400 hover:text-blue-300 text-xs font-bold flex items-center gap-1 mt-2">
                  Manage Regression Tests <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
            ) : (
              <div className="text-sm text-gray-400">
                No regression test is currently tracking this incident.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
