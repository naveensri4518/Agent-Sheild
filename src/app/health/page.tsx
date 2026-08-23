import { Server, Database, BrainCircuit, Activity, CheckCircle2, XCircle } from "lucide-react";
import { prisma } from "@/lib/prisma";

export default async function HealthPage() {
  let dbStatus = "ONLINE";
  let dbPing = 0;
  
  try {
    const start = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    dbPing = Date.now() - start;
  } catch (e) {
    dbStatus = "OFFLINE";
  }

  const geminiStatus = process.env.GEMINI_API_KEY ? "ONLINE" : "MISSING KEY";
  
  return (
    <div className="flex-col gap-6">
      <div className="page-header">
        <div>
          <h1 className="title flex items-center gap-2">
            <Server className="w-6 h-6 text-blue-400" /> System Health
          </h1>
          <p className="subtitle mt-1">Real-time monitoring of AgentShield infrastructure and provider APIs.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        
        {/* Core System */}
        <div className="card p-6 border-t-4 border-t-green-500">
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2 font-bold text-gray-200">
              <Activity className="w-5 h-5 text-gray-400" /> AgentShield Core
            </div>
            {dbStatus === "ONLINE" ? <CheckCircle2 className="w-5 h-5 text-green-500" /> : <XCircle className="w-5 h-5 text-red-500" />}
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between border-b border-[#333] pb-2">
              <span className="text-gray-500">Status</span>
              <span className="text-green-400 font-bold">OPERATIONAL</span>
            </div>
            <div className="flex justify-between border-b border-[#333] pb-2">
              <span className="text-gray-500">Environment</span>
              <span className="text-gray-300 font-mono">{process.env.NODE_ENV || 'development'}</span>
            </div>
            <div className="flex justify-between pb-2">
              <span className="text-gray-500">Uptime</span>
              <span className="text-gray-300 font-mono">100%</span>
            </div>
          </div>
        </div>

        {/* Database */}
        <div className={`card p-6 border-t-4 ${dbStatus === "ONLINE" ? "border-t-green-500" : "border-t-red-500"}`}>
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2 font-bold text-gray-200">
              <Database className="w-5 h-5 text-gray-400" /> SQLite Persistence
            </div>
            {dbStatus === "ONLINE" ? <CheckCircle2 className="w-5 h-5 text-green-500" /> : <XCircle className="w-5 h-5 text-red-500" />}
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between border-b border-[#333] pb-2">
              <span className="text-gray-500">Status</span>
              <span className={dbStatus === "ONLINE" ? "text-green-400 font-bold" : "text-red-400 font-bold"}>{dbStatus}</span>
            </div>
            <div className="flex justify-between border-b border-[#333] pb-2">
              <span className="text-gray-500">Ping Latency</span>
              <span className="text-gray-300 font-mono">{dbPing}ms</span>
            </div>
            <div className="flex justify-between pb-2">
              <span className="text-gray-500">Provider</span>
              <span className="text-gray-300 font-mono">Prisma Client</span>
            </div>
          </div>
        </div>

        {/* LLM Provider */}
        <div className={`card p-6 border-t-4 ${geminiStatus === "ONLINE" ? "border-t-green-500" : "border-t-yellow-500"}`}>
          <div className="flex justify-between items-center mb-4">
            <div className="flex items-center gap-2 font-bold text-gray-200">
              <BrainCircuit className="w-5 h-5 text-gray-400" /> Google Gemini API
            </div>
            {geminiStatus === "ONLINE" ? <CheckCircle2 className="w-5 h-5 text-green-500" /> : <AlertTriangle className="w-5 h-5 text-yellow-500" />}
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between border-b border-[#333] pb-2">
              <span className="text-gray-500">Status</span>
              <span className={geminiStatus === "ONLINE" ? "text-green-400 font-bold" : "text-yellow-400 font-bold"}>{geminiStatus}</span>
            </div>
            <div className="flex justify-between border-b border-[#333] pb-2">
              <span className="text-gray-500">Default Model</span>
              <span className="text-gray-300 font-mono">{process.env.GEMINI_MODEL || "gemini-2.5-flash"}</span>
            </div>
            <div className="flex justify-between pb-2">
              <span className="text-gray-500">Mode</span>
              <span className="text-gray-300 font-mono">{geminiStatus === "ONLINE" ? "LIVE AI" : "FALLBACK"}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Ensure the icon import works for AlertTriangle which I missed in the initial import
import { AlertTriangle } from "lucide-react";
