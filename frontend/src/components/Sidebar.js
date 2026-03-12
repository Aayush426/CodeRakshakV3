import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Shield, LayoutDashboard, Settings, Activity, BookOpen } from "lucide-react";

export default function Sidebar() {
  const location = useLocation();
  const isActive = (path) => location.pathname === path;

  var navItems = [
    { to: "/", icon: LayoutDashboard, label: "Dashboard", testId: "nav-dashboard" },
    { to: "/", icon: Activity, label: "Activity", testId: "nav-activity" },
    { to: "/", icon: BookOpen, label: "Docs", testId: "nav-docs" },
    { to: "/", icon: Settings, label: "Settings", testId: "nav-settings" },
  ];

  return (
    <aside
      data-testid="sidebar"
      className="w-[232px] shrink-0 border-r border-border bg-white flex flex-col"
    >
      <div className="p-5 border-b border-border">
        <Link to="/" className="flex items-center gap-2.5 group" data-testid="sidebar-logo">
          <div className="w-8 h-8 rounded-lg bg-[hsl(221,83%,53%)] flex items-center justify-center shadow-sm">
            <Shield className="w-4 h-4 text-white" />
          </div>
          <span className="font-heading text-[17px] font-bold text-foreground tracking-tight">
            CodeRakshak
          </span>
        </Link>
      </div>

      <nav className="flex-1 p-3 space-y-0.5">
        {navItems.map(function(item) {
          var Icon = item.icon;
          var active = isActive(item.to) && item.testId === "nav-dashboard";
          return (
            <Link
              key={item.testId}
              to={item.to}
              data-testid={item.testId}
              className={"flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-all " +
                (active
                  ? "bg-[hsl(221,83%,53%/0.08)] text-[hsl(221,83%,53%)] border-l-[3px] border-[hsl(221,83%,53%)] -ml-px"
                  : "text-[hsl(var(--muted-foreground))] hover:text-foreground hover:bg-muted/60")}
            >
              <Icon className="w-[18px] h-[18px]" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-[hsl(var(--success))]" />
          <p className="text-[10px] text-muted-foreground font-mono tracking-wider uppercase">
            v2.0 &middot; QA Engine
          </p>
        </div>
      </div>
    </aside>
  );
}
