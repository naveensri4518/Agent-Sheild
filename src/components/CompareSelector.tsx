"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRightLeft } from "lucide-react";

export default function CompareSelector({ agents }: { agents: any[] }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [agentId, setAgentId] = useState(searchParams.get("agentId") || "");
  const [v1, setV1] = useState(searchParams.get("v1") || "");
  const [v2, setV2] = useState(searchParams.get("v2") || "");

  const selectedAgent = agents.find(a => a.id === agentId);
  const versions = selectedAgent?.versions || [];

  const handleCompare = () => {
    if (!agentId || !v1 || !v2) return;
    router.push(`/compare?agentId=${agentId}&v1=${v1}&v2=${v2}`);
  };

  const handleAgentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setAgentId(e.target.value);
    setV1("");
    setV2("");
  };

  return (
    <div className="card mb-8">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Agent</label>
          <select 
            className="w-full bg-black/50 border border-[#444] rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-gray-200"
            value={agentId}
            onChange={handleAgentChange}
          >
            <option value="">Select Agent...</option>
            {agents.map(a => (
              <option key={a.id} value={a.id}>{a.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Baseline Version (V1)</label>
          <select 
            className="w-full bg-black/50 border border-[#444] rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-gray-200"
            value={v1}
            onChange={(e) => setV1(e.target.value)}
            disabled={!agentId}
          >
            <option value="">Select Version...</option>
            {versions.map((v: any) => (
              <option key={v.id} value={v.id}>{v.versionName}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-500 uppercase mb-2">Target Version (V2)</label>
          <select 
            className="w-full bg-black/50 border border-[#444] rounded px-3 py-2 text-sm focus:outline-none focus:border-blue-500 text-gray-200"
            value={v2}
            onChange={(e) => setV2(e.target.value)}
            disabled={!agentId}
          >
            <option value="">Select Version...</option>
            {versions.map((v: any) => (
              <option key={v.id} value={v.id}>{v.versionName}</option>
            ))}
          </select>
        </div>

        <div>
          <button 
            onClick={handleCompare}
            disabled={!agentId || !v1 || !v2 || v1 === v2}
            className="btn-primary w-full py-2 flex justify-center items-center gap-2"
          >
            <ArrowRightLeft className="w-4 h-4" /> Compare
          </button>
        </div>
      </div>
    </div>
  );
}
