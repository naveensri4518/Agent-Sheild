import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Bot, Plus, ArrowRight } from "lucide-react";

export default async function AgentsPage() {
  const agents = await prisma.agent.findMany({
    include: {
      versions: true,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return (
    <div className="dashboard-container">
      <style dangerouslySetInnerHTML={{__html: `
        .dashboard-container { padding: 40px; max-width: 1600px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; }
        .page-header { display: flex; justify-content: space-between; align-items: flex-end; margin-bottom: 16px; border-bottom: 1px solid var(--border-color); padding-bottom: 24px; }
        .page-title { font-size: 24px; font-weight: 700; color: #fff; display: flex; align-items: center; gap: 12px; }
        .page-subtitle { color: var(--text-muted); font-size: 14px; margin-top: 8px; }
        
        .btn-create { background: linear-gradient(90deg, rgba(59,130,246,0.2) 0%, rgba(147,51,234,0.2) 100%); border: 1px solid rgba(59,130,246,0.4); color: #fff; font-size: 12px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; padding: 12px 24px; border-radius: 8px; display: flex; align-items: center; gap: 8px; cursor: pointer; transition: all 0.2s ease; text-decoration: none; }
        .btn-create:hover { background: linear-gradient(90deg, rgba(59,130,246,0.3) 0%, rgba(147,51,234,0.3) 100%); border-color: rgba(59,130,246,0.6); box-shadow: 0 0 15px rgba(59,130,246,0.2); }

        .agent-list { display: flex; flex-direction: column; gap: 16px; }
        .agent-card { background: var(--bg-card); border: 1px solid var(--border-color); border-radius: 12px; padding: 24px; display: flex; justify-content: space-between; align-items: center; transition: all 0.2s ease; text-decoration: none; }
        .agent-card:hover { border-color: rgba(59,130,246,0.4); background: rgba(255,255,255,0.02); box-shadow: 0 4px 20px rgba(0,0,0,0.4); transform: translateY(-2px); }
        
        .agent-icon-box { width: 48px; height: 48px; border-radius: 12px; background: rgba(59,130,246,0.1); border: 1px solid rgba(59,130,246,0.2); display: flex; align-items: center; justify-content: center; color: #60a5fa; margin-right: 20px; }
        
        .agent-name { font-size: 18px; font-weight: 700; color: #fff; margin-bottom: 4px; transition: color 0.2s; }
        .agent-card:hover .agent-name { color: #60a5fa; }
        .agent-meta { font-size: 13px; color: var(--text-muted); }
        
        .btn-view { background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.1); color: #fff; font-size: 11px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase; padding: 8px 16px; border-radius: 6px; display: flex; align-items: center; gap: 6px; transition: all 0.2s; }
        .agent-card:hover .btn-view { background: rgba(59,130,246,0.1); border-color: rgba(59,130,246,0.3); color: #60a5fa; }
        
        .empty-state { padding: 64px; text-align: center; background: rgba(0,0,0,0.2); border: 1px dashed var(--border-color); border-radius: 12px; }
        .empty-text { color: var(--text-muted); font-size: 14px; margin-bottom: 16px; }
      `}} />

      <div className="page-header">
        <div>
          <h1 className="page-title">
            <Bot className="text-blue-400" /> AI Agents
          </h1>
          <p className="page-subtitle">Manage and evaluate your AI agents within the platform.</p>
        </div>
        <Link href="/agents/new" className="btn-create">
          <Plus size={16} /> Register Agent
        </Link>
      </div>

      <div className="agent-list">
        {agents.length === 0 ? (
          <div className="empty-state">
            <Bot size={48} className="text-gray-600 mx-auto mb-4" />
            <p className="empty-text">No agents registered yet in this workspace.</p>
            <Link href="/agents/new" className="btn-create" style={{ display: 'inline-flex' }}>
              <Plus size={16} /> Register Your First Agent
            </Link>
          </div>
        ) : (
          agents.map((agent) => (
            <Link href={`/agents/${agent.id}`} key={agent.id} className="agent-card group">
              <div style={{ display: 'flex', alignItems: 'center' }}>
                <div className="agent-icon-box">
                  <Bot size={24} />
                </div>
                <div>
                  <h3 className="agent-name">{agent.name}</h3>
                  <p className="agent-meta">
                    <span style={{ color: '#fff', fontWeight: 600 }}>{agent.versions.length}</span> version(s) deployed &nbsp;•&nbsp; Registered on {agent.createdAt.toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="btn-view">
                View Details <ArrowRight size={14} />
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}
