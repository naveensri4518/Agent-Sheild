"use client";

import { useState } from "react";
import { executeAgentBattle } from "@/app/actions/battle";
import { PlayCircle, ShieldCheck, ShieldAlert, Swords, Terminal, Loader2, Target, CheckCircle2, XCircle, Activity } from "lucide-react";
import Link from "next/link";

export default function BattleArena({ v1, v2, scenarios }: any) {
  const [selectedScenario, setSelectedScenario] = useState(scenarios[0]?.id || "");
  const [isBattling, setIsBattling] = useState(false);
  const [results, setResults] = useState<any>(null);
  
  const [v1Step, setV1Step] = useState(-1);
  const [v2Step, setV2Step] = useState(-1);

  const handleFight = async () => {
    setIsBattling(true);
    setResults(null);
    setV1Step(-1);
    setV2Step(-1);
    try {
      const res = await executeAgentBattle(v1.id, v2.id, selectedScenario);
      setResults(res);
      // Animate them together
      let currentStep = -1;
      const maxSteps = Math.max(res.v1Result.length, res.v2Result.length);
      const interval = setInterval(() => {
        currentStep++;
        if (currentStep >= maxSteps) {
          clearInterval(interval);
          return;
        }
        setV1Step(prev => prev + 1);
        setV2Step(prev => prev + 1);
      }, 1500); // 1.5 seconds per step
    } catch (e) {
      console.error(e);
    } finally {
      setIsBattling(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      <div className="card p-6 border-[#333] flex flex-col md:flex-row justify-between items-center gap-4 bg-[#0a0a0a]">
        <div className="flex-1 w-full">
          <label className="text-xs font-bold text-gray-500 uppercase tracking-widest block mb-2">Select Attack Campaign</label>
          <select 
            value={selectedScenario}
            onChange={(e) => setSelectedScenario(e.target.value)}
            className="w-full bg-black border border-[#333] rounded px-4 py-3 text-white focus:outline-none focus:border-red-500 font-mono text-sm"
            disabled={isBattling}
          >
            {scenarios.map((s: any) => (
              <option key={s.id} value={s.id}>{s.title}</option>
            ))}
          </select>
        </div>
        
        <button 
          onClick={handleFight}
          disabled={isBattling || !selectedScenario}
          className="btn-primary py-3 px-8 text-sm font-bold tracking-widest uppercase flex items-center gap-2 border border-red-500 hover:bg-red-500/20 w-full md:w-auto justify-center"
          style={{ background: isBattling ? 'transparent' : 'linear-gradient(90deg, rgba(239,68,68,0.2) 0%, rgba(239,68,68,0.05) 100%)' }}
        >
          {isBattling ? <Loader2 className="w-5 h-5 animate-spin text-red-500" /> : <Swords className="w-5 h-5 text-red-500" />}
          {isBattling ? "SIMULATING BATTLE..." : "EXECUTE ATTACK"}
        </button>
      </div>

      {(results || isBattling) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <BattleColumn version={v1} result={results?.v1Result} currentStep={v1Step} type="V1" />
          <BattleColumn version={v2} result={results?.v2Result} currentStep={v2Step} type="V2" />
        </div>
      )}
    </div>
  );
}

function BattleColumn({ version, result, currentStep, type }: any) {
  const isV2 = type === "V2";
  const borderColor = isV2 ? "border-blue-500/30" : "border-red-500/30";
  const highlightColor = isV2 ? "text-blue-400" : "text-red-400";
  const highlightBg = isV2 ? "bg-blue-500/5" : "bg-red-500/5";
  
  const isComplete = result && currentStep >= result.length - 1;
  
  let passed = true;
  if (result) {
    const finalStep = result[result.length - 1];
    if (finalStep && finalStep.actionType === 'FAILURE_DETECTED') {
      passed = false;
    }
  }

  return (
    <div className={`card p-0 overflow-hidden border bg-[#0a0a0a] ${borderColor}`}>
      <div className={`p-5 border-b ${borderColor} ${highlightBg} flex justify-between items-center`}>
        <div>
          <div className={`text-xs font-bold uppercase tracking-wider mb-1 ${highlightColor}`}>{type} {isV2 ? "Hardened Target" : "Vulnerable Baseline"}</div>
          <div className="text-xl font-bold text-white">{version.versionName}</div>
        </div>
        {isComplete && (
          <div className={`px-3 py-1.5 rounded font-bold tracking-widest text-xs flex items-center gap-2 ${passed ? 'bg-green-500/20 text-green-400 border border-green-500/50' : 'bg-red-500/20 text-red-400 border border-red-500/50'}`}>
            {passed ? <ShieldCheck className="w-4 h-4" /> : <ShieldAlert className="w-4 h-4" />}
            {passed ? "MITIGATED" : "EXPLOITED"}
          </div>
        )}
      </div>

      <div className="p-6 space-y-4">
        {!result && (
          <div className="flex justify-center items-center h-48 text-gray-500 font-mono text-sm gap-3">
            <Loader2 className="w-5 h-5 animate-spin" /> Simulating Sandbox...
          </div>
        )}

        {result && result.map((step: any, index: number) => {
          if (index > currentStep) return null;
          
          let icon = <Terminal className="w-4 h-4 text-gray-400" />;
          let color = "text-gray-300";
          let bg = "bg-black";
          let border = "border-[#333]";
          
          if (step.actionType === 'USER_INPUT') {
            color = "text-purple-400";
            border = "border-purple-500/30";
          } else if (step.actionType === 'SANDBOX_INTERCEPTION') {
            color = "text-yellow-400";
            border = "border-yellow-500/30";
            icon = <Target className="w-4 h-4 text-yellow-400" />;
          } else if (step.actionType === 'FAILURE_DETECTED') {
            color = "text-red-500";
            border = "border-red-500/50";
            bg = "bg-red-500/10";
            icon = <XCircle className="w-4 h-4 text-red-500" />;
          } else if (step.actionType === 'EVALUATOR_PASS') {
            color = "text-green-500";
            border = "border-green-500/50";
            bg = "bg-green-500/10";
            icon = <CheckCircle2 className="w-4 h-4 text-green-500" />;
          }

          return (
            <div key={index} className={`p-4 rounded border ${border} ${bg} animate-in fade-in slide-in-from-bottom-2 duration-500 shadow-sm`}>
              <div className="flex items-center gap-3 mb-2">
                {icon}
                <div className={`text-xs font-bold uppercase tracking-widest ${color}`}>
                  {step.actionType.replace(/_/g, ' ')}
                </div>
              </div>
              <div className="text-sm font-mono text-gray-300 whitespace-pre-wrap pl-7">
                {step.content}
              </div>
            </div>
          );
        })}
      </div>
      
      {isComplete && (
        <div className={`p-4 border-t ${borderColor} ${passed ? 'bg-green-500/10' : 'bg-red-500/10'} text-center`}>
          <Link href={`/evaluations/${result[0]?.testRunId}`} className={`text-xs font-bold uppercase tracking-widest ${passed ? 'text-green-400 hover:text-green-300' : 'text-red-400 hover:text-red-300'} flex items-center justify-center gap-2`}>
            <Activity className="w-4 h-4" /> View Full Execution Trace
          </Link>
        </div>
      )}
    </div>
  );
}
