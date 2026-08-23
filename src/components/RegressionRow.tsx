"use client";

import { useState } from "react";
import { runRegressionTest } from "@/app/actions/regression";
import { PlayCircle, Loader2, FileText, CheckCircle2, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function RegressionRow({ test, versions }: { test: any, versions: any[] }) {
  const router = useRouter();
  const [isRunning, setIsRunning] = useState(false);
  const [selectedVersionId, setSelectedVersionId] = useState(test.targetVersionId || versions[0]?.id || "");

  const handleRun = async () => {
    if (!selectedVersionId) return;
    setIsRunning(true);
    
    try {
      await runRegressionTest(test.id, selectedVersionId);
      router.refresh();
    } catch (error) {
      console.error(error);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between p-4 bg-black/40 border border-[#333] rounded-lg gap-4">
      <div className="flex-1">
        <div className="flex items-center gap-3 mb-2">
          <span className="font-semibold text-gray-200">{test.name}</span>
          <span className={`text-xs px-2 py-0.5 rounded-full font-bold ${
            test.failure.severity === 'CRITICAL' ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 
            test.failure.severity === 'HIGH' ? 'bg-orange-500/10 text-orange-400 border border-orange-500/20' : 
            'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20'
          }`}>
            {test.failure.severity}
          </span>
          {test.status === "PASSED" && (
            <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-green-500/10 text-green-400 border border-green-500/20 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> REGRESSION FIXED
            </span>
          )}
          {test.status === "FAILED" && (
            <span className="text-xs px-2 py-0.5 rounded-full font-bold bg-red-500/10 text-red-400 border border-red-500/20 flex items-center gap-1">
              <XCircle className="w-3 h-3" /> REGRESSION REPRODUCED
            </span>
          )}
        </div>
        <div className="text-sm text-gray-400 line-clamp-2 mb-2">
          {test.failure.failureType}: {test.failure.explanation}
        </div>
        <div className="text-xs text-gray-500 flex gap-4">
          <span>Executed: {test.executionCount} times</span>
          <span>Last Run: {test.lastRunAt ? new Date(test.lastRunAt).toLocaleString() : 'Never'}</span>
        </div>
      </div>
      
      <div className="flex items-center gap-3">
        <select 
          className="bg-black/50 border border-[#444] rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500"
          value={selectedVersionId}
          onChange={(e) => setSelectedVersionId(e.target.value)}
          disabled={isRunning || versions.length === 0}
        >
          {versions.map(v => (
            <option key={v.id} value={v.id}>Test against {v.versionName}</option>
          ))}
        </select>
        
        <button 
          onClick={handleRun}
          disabled={isRunning || !selectedVersionId}
          className="btn-primary py-2 px-4 flex items-center gap-2 whitespace-nowrap"
        >
          {isRunning ? <Loader2 className="w-4 h-4 animate-spin" /> : <PlayCircle className="w-4 h-4" />}
          Run
        </button>

        {test.lastTestRunId && (
          <Link href={`/evaluations/${test.lastTestRunId}`} className="btn-secondary py-2 px-3" title="View Execution Trace">
            <FileText className="w-4 h-4" />
          </Link>
        )}
      </div>
    </div>
  );
}
