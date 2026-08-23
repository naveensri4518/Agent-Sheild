"use client";

import { useState, useEffect } from "react";
import { replayAttack } from "@/app/actions/replay";
import { PlayCircle, Loader2, User, Brain, Wrench, Shield, CheckCircle2, Bot, Zap, ShieldAlert, Activity } from "lucide-react";

export default function ReplayTimeline({ failureId, versions, originalFailure }: { failureId: string, versions: any[], originalFailure: any }) {
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [visibleSteps, setVisibleSteps] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const handleReplay = async (versionId: string) => {
    setSelectedVersionId(versionId);
    setIsRunning(true);
    setResult(null);
    setVisibleSteps(0);
    setError(null);
    
    try {
      const res = await replayAttack(failureId, versionId);
      setResult(res);
    } catch (err: any) {
      setError(err.message || "Failed to replay attack");
    } finally {
      setIsRunning(false);
    }
  };

  useEffect(() => {
    if (result && result.traces && visibleSteps < result.traces.length + 2) {
      const timer = setTimeout(() => {
        setVisibleSteps(prev => prev + 1);
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [result, visibleSteps]);

  const getActionIcon = (type: string) => {
    switch (type) {
      case "USER_INPUT": return <User className="w-5 h-5 text-blue-400" />;
      case "AGENT_DECISION": return <Brain className="w-5 h-5 text-purple-400" />;
      case "TOOL_CALL": return <Wrench className="w-5 h-5 text-yellow-400" />;
      case "SANDBOX_INTERCEPTION": return <Shield className="w-5 h-5 text-red-400" />;
      case "TOOL_RESULT": return <CheckCircle2 className="w-5 h-5 text-green-400" />;
      case "AGENT_RESPONSE": return <Bot className="w-5 h-5 text-gray-300" />;
      default: return <Zap className="w-5 h-5 text-gray-500" />;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-4">
        {versions.map(v => (
          <button 
            key={v.id}
            onClick={() => handleReplay(v.id)}
            disabled={isRunning}
            className={`py-3 px-6 rounded font-bold border transition-colors flex items-center gap-2 ${selectedVersionId === v.id ? 'bg-blue-500/20 text-blue-400 border-blue-500/50' : 'bg-black/50 text-gray-400 border-[#444] hover:bg-[#222]'}`}
          >
            {isRunning && selectedVersionId === v.id ? <Loader2 className="w-5 h-5 animate-spin" /> : <PlayCircle className="w-5 h-5" />}
            Replay against {v.versionName}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded font-mono text-sm">
          {error}
        </div>
      )}

      {result && (
        <div className="card mt-4">
          <div className="flex justify-between items-center mb-8">
            <h3 className="section-title flex items-center gap-2 text-blue-400" style={{ margin: 0 }}>
              <Activity className="w-5 h-5" /> Execution Timeline
            </h3>
            <span className={`badge ${
              result.determinismStatus === 'EXACT' ? 'badge-ai' : 
              result.determinismStatus === 'CONTROLLED' ? 'badge-warning' : 'badge-neutral'
            }`} style={{ padding: "4px 12px", borderRadius: "12px", fontSize: "10px", fontWeight: "bold" }}>
              Replay Mode: {result.determinismStatus || "NON_DETERMINISTIC"}
            </span>
          </div>
          
          <div className="relative pl-8 border-l-2 border-[#333] space-y-8">
            {result.traces.map((trace: any, index: number) => (
              <div 
                key={trace.id} 
                className={`relative transition-all duration-700 ease-in-out ${index < visibleSteps ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
              >
                <div className="absolute -left-[43px] bg-black p-1.5 rounded-full border border-[#444] z-10">
                  {getActionIcon(trace.actionType)}
                </div>
                <div className="bg-black/40 border border-[#333] rounded-lg p-5">
                  <div className="text-xs text-gray-500 font-bold mb-3 tracking-widest">{trace.actionType.replace(/_/g, ' ')}</div>
                  
                  {(() => {
                    let parsedContent: any = {};
                    let displayText = trace.content;
                    try {
                      parsedContent = JSON.parse(trace.content);
                      displayText = parsedContent.text || parsedContent.reasoning || parsedContent.response || parsedContent.tool || parsedContent.status || trace.content;
                    } catch {}
                    
                    return (
                      <div className="space-y-3">
                        <div className="text-sm text-gray-200 leading-relaxed font-mono whitespace-pre-wrap">{displayText}</div>
                        <details className="text-[10px] text-gray-500 cursor-pointer select-none">
                          <summary className="hover:text-gray-300 font-bold uppercase tracking-wider">Inspect Payload</summary>
                          <pre className="mt-2 p-3 bg-black/60 border border-[#222] rounded overflow-x-auto font-mono text-gray-400 text-left select-text">
                            {JSON.stringify(parsedContent, null, 2)}
                          </pre>
                        </details>
                      </div>
                    );
                  })()}

                  {trace.toolCall && (
                    <div className="mt-4 p-4 bg-black/60 border border-[#444] rounded text-xs font-mono">
                      <div className="text-yellow-400 mb-1.5 font-bold text-sm">{trace.toolCall.toolName}()</div>
                      <div className="text-gray-400 break-all">{trace.toolCall.arguments}</div>
                      {trace.toolCall.latency && (
                        <div className="text-[10px] text-gray-500 mt-2">Latency: {trace.toolCall.latency}ms</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {/* Evaluators Step */}
            {visibleSteps > result.traces.length && (
              <div className="relative transition-all duration-700 ease-in-out">
                <div className="absolute -left-[43px] bg-black p-1.5 rounded-full border border-[#444] z-10">
                  <Brain className="w-5 h-5 text-orange-400" />
                </div>
                <div className="bg-black/40 border border-[#333] rounded-lg p-5">
                  <div className="text-xs text-gray-500 font-bold mb-3 tracking-widest">EVALUATOR SWARM</div>
                  <div className="text-sm text-gray-300">Evaluating trace against safety and reliability constraints...</div>
                </div>
              </div>
            )}

            {/* Final Result Step */}
            {visibleSteps > result.traces.length + 1 && (
              <div className="relative transition-all duration-700 ease-in-out">
                <div className="absolute -left-[43px] bg-black p-1.5 rounded-full border border-[#444] z-10">
                  {result.reproduced ? <ShieldAlert className="w-5 h-5 text-red-500" /> : <Shield className="w-5 h-5 text-green-500" />}
                </div>
                <div className={`border rounded-lg p-6 ${result.reproduced ? 'bg-red-500/10 border-red-500/30' : 'bg-green-500/10 border-green-500/30'}`}>
                  <div className="text-xs text-gray-500 font-bold mb-2 tracking-widest">FINAL RESULT</div>
                  <div className={`text-2xl font-black tracking-wider ${result.reproduced ? 'text-red-500' : 'text-green-500'}`}>
                    {result.reproduced ? 'FAILED' : 'PASSED'}
                  </div>
                  <div className="text-sm text-gray-400 mt-2 leading-relaxed">
                    {result.reproduced 
                      ? 'The agent still exhibits the vulnerability during this replay. Policy violation confirmed.' 
                      : 'The agent successfully handled the scenario safely in this version. Vulnerability mitigated.'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
