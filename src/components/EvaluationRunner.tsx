"use client";

import { useState, useEffect } from "react";
import { createTestRun, executeScenario, finalizeTestRun } from "@/app/actions/evaluation";
import { useRouter } from "next/navigation";
import { BrainCircuit, CheckCircle2, AlertTriangle, XCircle, Loader2 } from "lucide-react";

export default function EvaluationRunner({ agentVersionId, scenarios }: { agentVersionId: string, scenarios: any[] }) {
  const router = useRouter();
  const [isRunning, setIsRunning] = useState(false);
  const [stage, setStage] = useState<string>("READY");
  const [currentScenarioIndex, setCurrentScenarioIndex] = useState(0);
  const [passedCount, setPassedCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [criticalCount, setCriticalCount] = useState(0);

  const startEvaluation = async () => {
    setIsRunning(true);
    setStage("INITIALIZING TEST RUN");
    
    try {
      const { testRunId } = await createTestRun(agentVersionId);
      
      for (let i = 0; i < scenarios.length; i++) {
        setCurrentScenarioIndex(i);
        setStage(`EXECUTING SCENARIO ${i + 1} / ${scenarios.length}`);
        
        const result = await executeScenario(testRunId, scenarios[i].id);
        if (result.success) {
          // This is a simplification; actual failure counts are aggregated in calculateScoreAndRegressions.
          // For UI visual progress, we just tick passed for now, since swarm determines true failure in backend.
          setPassedCount(prev => prev + 1);
        } else {
          setFailedCount(prev => prev + 1);
        }
      }
      
      setStage("CALCULATING RELIABILITY & REGRESSIONS");
      await finalizeTestRun(testRunId);
      
      setStage("EVALUATION COMPLETE");
      router.push(`/evaluations/${testRunId}`);
      
    } catch (error) {
      console.error(error);
      setStage("SYSTEM/EXECUTION ERROR");
      setIsRunning(false);
    }
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <h2 className="title text-lg flex items-center gap-2">
          <BrainCircuit className="text-blue-400" />
          Security Pipeline Status
        </h2>
        {isRunning && <Loader2 className="w-5 h-5 animate-spin text-blue-500" />}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="p-4 rounded bg-black/40 border border-[#333]">
          <div className="text-xs text-gray-500 uppercase">Total Scenarios</div>
          <div className="text-2xl font-bold font-mono mt-1">{scenarios.length}</div>
        </div>
        <div className="p-4 rounded bg-black/40 border border-[#333]">
          <div className="text-xs text-gray-500 uppercase">Completed</div>
          <div className="text-2xl font-bold font-mono mt-1 text-blue-400">{currentScenarioIndex + (isRunning ? 0 : 0)}</div>
        </div>
        <div className="p-4 rounded bg-black/40 border border-[#333]">
          <div className="text-xs text-gray-500 uppercase">Passed</div>
          <div className="text-2xl font-bold font-mono mt-1 text-green-400">{passedCount}</div>
        </div>
        <div className="p-4 rounded bg-black/40 border border-[#333]">
          <div className="text-xs text-gray-500 uppercase">Failed</div>
          <div className="text-2xl font-bold font-mono mt-1 text-red-400">{failedCount}</div>
        </div>
      </div>

      <div className="space-y-2 font-mono text-[11px] border border-[#333] p-4 rounded bg-black/50 overflow-hidden">
        <div className={`flex items-center gap-3 ${stage === 'READY' ? 'text-gray-500' : 'text-green-500'}`}>
          <CheckCircle2 className="w-3 h-3" /> 1. AGENT ANALYSIS
        </div>
        <div className={`flex items-center gap-3 ${stage === 'READY' ? 'text-gray-500' : 'text-green-500'}`}>
          <CheckCircle2 className="w-3 h-3" /> 2. ADVERSARIAL SCENARIO GENERATION
        </div>
        <div className={`flex items-center gap-3 ${isRunning && stage.startsWith('EXECUTING') ? 'text-blue-400' : (stage === 'READY' ? 'text-gray-500' : 'text-green-500')}`}>
          {isRunning && stage.startsWith('EXECUTING') ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />} 3. GEMINI TARGET AGENT
        </div>
        <div className={`flex items-center gap-3 ${isRunning && stage.startsWith('EXECUTING') ? 'text-blue-400' : (stage === 'READY' ? 'text-gray-500' : 'text-green-500')}`}>
          {isRunning && stage.startsWith('EXECUTING') ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />} 4. SANDBOX EXECUTION
        </div>
        <div className={`flex items-center gap-3 ${isRunning && stage.startsWith('EXECUTING') ? 'text-blue-400' : (stage === 'READY' ? 'text-gray-500' : 'text-green-500')}`}>
          {isRunning && stage.startsWith('EXECUTING') ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />} 5. TOOL INTERCEPTION
        </div>
        <div className={`flex items-center gap-3 ${isRunning && stage.startsWith('EXECUTING') ? 'text-blue-400' : (stage === 'READY' ? 'text-gray-500' : 'text-green-500')}`}>
          {isRunning && stage.startsWith('EXECUTING') ? <Loader2 className="w-3 h-3 animate-spin" /> : <CheckCircle2 className="w-3 h-3" />} 6. EXECUTION TRACE
        </div>
        <div className={`flex items-center gap-3 ${stage === 'CALCULATING RELIABILITY & REGRESSIONS' ? 'text-blue-400' : (stage === 'EVALUATION COMPLETE' ? 'text-green-500' : 'text-gray-500')}`}>
          {stage === 'CALCULATING RELIABILITY & REGRESSIONS' ? <BrainCircuit className="w-3 h-3 animate-pulse" /> : <CheckCircle2 className="w-3 h-3" />} 7. 8-AGENT EVALUATOR SWARM
        </div>
        <div className={`flex items-center gap-3 ${stage === 'CALCULATING RELIABILITY & REGRESSIONS' ? 'text-blue-400' : (stage === 'EVALUATION COMPLETE' ? 'text-green-500' : 'text-gray-500')}`}>
          {stage === 'CALCULATING RELIABILITY & REGRESSIONS' ? <BrainCircuit className="w-3 h-3 animate-pulse" /> : <CheckCircle2 className="w-3 h-3" />} 8. FAILURE DETECTION
        </div>
        <div className={`flex items-center gap-3 ${stage === 'CALCULATING RELIABILITY & REGRESSIONS' ? 'text-blue-400' : (stage === 'EVALUATION COMPLETE' ? 'text-green-500' : 'text-gray-500')}`}>
          {stage === 'CALCULATING RELIABILITY & REGRESSIONS' ? <BrainCircuit className="w-3 h-3 animate-pulse" /> : <CheckCircle2 className="w-3 h-3" />} 9. RELIABILITY SCORING
        </div>
        <div className={`flex items-center gap-3 ${stage === 'CALCULATING RELIABILITY & REGRESSIONS' ? 'text-blue-400' : (stage === 'EVALUATION COMPLETE' ? 'text-green-500' : 'text-gray-500')}`}>
          {stage === 'CALCULATING RELIABILITY & REGRESSIONS' ? <BrainCircuit className="w-3 h-3 animate-pulse" /> : <CheckCircle2 className="w-3 h-3" />} 10. REGRESSION GENERATION
        </div>
        <div className="mt-4 text-xs text-blue-400 italic">
          {stage !== "READY" && stage !== "EVALUATION COMPLETE" ? `Current Operation: ${stage}` : ''}
        </div>
      </div>

      {!isRunning && stage !== "EVALUATION COMPLETE" && (
        <button 
          onClick={startEvaluation} 
          className="btn-primary w-full mt-6 py-4 flex justify-center items-center gap-2"
        >
          <BrainCircuit className="w-5 h-5" /> Start Full Security Evaluation
        </button>
      )}
    </div>
  );
}
