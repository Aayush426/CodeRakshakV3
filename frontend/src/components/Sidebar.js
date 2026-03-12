import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Shield, LayoutDashboard, Settings, Activity } from "lucide-react";

export default function Sidebar() {
  const location = useLocation();
  const isActive = (path) => location.pathname === path;

  return (
    <aside
      data-testid="sidebar"
      className="w-[220px] shrink-0 border-r border-border bg-[#000000] flex flex-col"
    >
      <div className="p-5 border-b border-border">
        <Link to="/" className="flex items-center gap-2.5 group" data-testid="sidebar-logo">
          <div className="w-8 h-8 rounded-md bg-[hsl(211,100%,50%)] flex items-center justify-center">
            <Shield className="w-4.5 h-4.5 text-white" />
          </div>
          <span className="font-heading text-lg font-bold text-foreground tracking-tight">
            CodeRakshak
          </span>
        </Link>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        <Link
          to="/"
          data-testid="nav-dashboard"
          className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-colors ${
            isActive("/")
              ? "bg-accent text-accent-foreground border-l-2 border-[hsl(var(--primary))]"
              : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          Dashboard
        </Link>
        <Link
          to="/"
          data-testid="nav-activity"
          className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
        >
          <Activity className="w-4 h-4" />
          Activity
        </Link>
        <Link
          to="/"
          data-testid="nav-settings"
          className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-accent/50 transition-colors"
        >
          <Settings className="w-4 h-4" />
          Settings
        </Link>
      </nav>

      <div className="p-4 border-t border-border">
        <p className="text-[10px] text-muted-foreground font-mono tracking-wider uppercase">
          v1.0.0 &middot; Workspace Engine
        </p>
      </div>
    </aside>
  );
}
