"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, Users, GitBranch, Wrench, PlayCircle, 
  List, Target, Shield, Activity, ShieldAlert, AlertTriangle, 
  Undo2, FileText, BarChart3, ArrowRightLeft, FilePieChart, 
  Settings
} from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();

  const navGroups = [
    {
      label: "OVERVIEW",
      items: [
        { name: "Dashboard", href: "/", icon: LayoutDashboard }
      ]
    },
    {
      label: "AGENTS",
      items: [
        { name: "Agents", href: "/agents", icon: Users },
        { name: "Versions", href: "/versions", icon: GitBranch },
        { name: "Tools", href: "/tools", icon: Wrench },
      ]
    },
    {
      label: "EVALUATION",
      items: [
        { name: "Run Evaluation", href: "/evaluations/new", icon: PlayCircle },
        { name: "Evaluations", href: "/evaluations", icon: List },
        { name: "Scenarios", href: "/scenarios", icon: Target },
        { name: "Evaluator Swarm", href: "/swarm", icon: Shield },
        { name: "Execution Traces", href: "/traces", icon: Activity },
      ]
    },
    {
      label: "SECURITY",
      items: [
        { name: "Vulnerabilities", href: "/vulnerabilities", icon: ShieldAlert },
        { name: "Failures", href: "/failures", icon: AlertTriangle },
        { name: "Regression Tests", href: "/regressions", icon: Undo2 },
        { name: "Policies", href: "/policies", icon: FileText },
      ]
    },
    {
      label: "ANALYTICS",
      items: [
        { name: "Reliability Analytics", href: "/analytics", icon: BarChart3 },
        { name: "Version Comparison", href: "/compare", icon: ArrowRightLeft },
        { name: "Reports", href: "/reports", icon: FilePieChart },
      ]
    },
    {
      label: "SYSTEM",
      items: [
        { name: "Settings", href: "/settings", icon: Settings }
      ]
    }
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo-icon">
          <Shield className="w-5 h-5 text-white" />
        </div>
        <div className="sidebar-logo-text">
          <span className="logo-title">AgentShield</span>
          <span className="logo-subtitle">AI AGENT SECURITY</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navGroups.map((group) => (
          <div key={group.label} className="sidebar-group">
            <div className="sidebar-group-label">{group.label}</div>
            {group.items.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
              return (
                <Link 
                  key={item.href} 
                  href={item.href} 
                  className={`sidebar-link ${isActive ? "active" : ""}`}
                >
                  <item.icon className="sidebar-link-icon" />
                  {item.name}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="footer-version">AgentShield v1.0.0</div>
        <div className="footer-status">
          <span className="status-dot"></span> All systems operational
        </div>
      </div>
    </aside>
  );
}
