import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, Swords } from "lucide-react";
import BattleArena from "@/components/BattleArena";
import { notFound } from "next/navigation";

export default async function AgentBattlePage({ searchParams }: { searchParams: Promise<{ v1?: string, v2?: string }> }) {
  const params = await searchParams;
  
  if (!params.v1 || !params.v2) {
    notFound();
  }

  const v1 = await prisma.agentVersion.findUnique({ where: { id: params.v1 }, include: { agent: true } });
  const v2 = await prisma.agentVersion.findUnique({ where: { id: params.v2 }, include: { agent: true } });

  if (!v1 || !v2) notFound();

  // Fetch scenarios from the same agent (deduplicate by title if needed, or just fetch all for the agent)
  // Usually test scenarios are linked to a specific version, but we can execute them against any version.
  const scenarios = await prisma.testScenario.findMany({
    where: { agentVersion: { agentId: v1.agentId } }
  });

  // Deduplicate scenarios by title so we don't show the exact same attack multiple times
  const uniqueScenarios = Array.from(new Map(scenarios.map(s => [s.title, s])).values());

  return (
    <div className="flex flex-col gap-6">
      <Link href={`/compare?agentId=${v1.agentId}&v1=${v1.id}&v2=${v2.id}`} className="text-gray-400 hover:text-white flex items-center gap-2">
        <ArrowLeft className="w-4 h-4" /> Back to Version Comparison
      </Link>

      <div className="page-header mb-2">
        <div>
          <h1 className="title flex items-center gap-3">
            <Swords className="w-8 h-8 text-red-500" /> Agent Battle Arena
          </h1>
          <p className="subtitle mt-1 text-gray-400">Simultaneous attack campaign execution against <strong className="text-gray-300">{v1.versionName}</strong> and <strong className="text-gray-300">{v2.versionName}</strong>.</p>
        </div>
      </div>

      <BattleArena v1={v1} v2={v2} scenarios={uniqueScenarios} />
    </div>
  );
}
