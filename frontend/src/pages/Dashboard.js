import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Shield, GitBranch, FileCode, Activity, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { listProjects, deleteProject } from "@/lib/api";
import CreateProjectDialog from "@/components/CreateProjectDialog";
import { toast } from "sonner";

function HealthBadge({ score }) {
  let color = "text-[#00E599] border-[#00E599]/30 bg-[#00E599]/10";
  if (score < 50) color = "text-[#FF3B30] border-[#FF3B30]/30 bg-[#FF3B30]/10";
  else if (score < 80) color = "text-[#FFD60A] border-[#FFD60A]/30 bg-[#FFD60A]/10";
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-mono border ${color}`}>
      {score}%
    </span>
  );
}

export default function Dashboard() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const navigate = useNavigate();

  const fetchProjects = async () => {
    try {
      const res = await listProjects();
      setProjects(res.data);
    } catch {
      toast.error("Failed to load projects");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleDelete = async (e, id, name) => {
    e.stopPropagation();
    if (!window.confirm(`Delete project "${name}"? This will remove all workspace data.`)) return;
    try {
      await deleteProject(id);
      toast.success(`Project "${name}" deleted`);
      fetchProjects();
    } catch {
      toast.error("Failed to delete project");
    }
  };

  const filtered = projects.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 lg:p-8 max-w-[1400px]" data-testid="dashboard-page">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
            Projects
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            {projects.length} workspace{projects.length !== 1 ? "s" : ""} active
          </p>
        </div>
        <Button
          data-testid="create-project-btn"
          onClick={() => setDialogOpen(true)}
          className="bg-[hsl(211,100%,50%)] hover:bg-[hsl(211,100%,42%)] text-white active:scale-95 transition-transform"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Project
        </Button>
      </div>

      {/* Search */}
      <div className="relative mb-6 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          data-testid="search-projects"
          placeholder="Search projects..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9 bg-card border-border"
        />
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="bg-card border-border animate-pulse">
              <CardContent className="p-5 space-y-3">
                <div className="h-5 bg-muted rounded w-2/3" />
                <div className="h-3 bg-muted rounded w-full" />
                <div className="h-3 bg-muted rounded w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-4">
            <Shield className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="font-heading text-lg font-bold text-foreground mb-1">
            {search ? "No matching projects" : "No projects yet"}
          </h3>
          <p className="text-muted-foreground text-sm mb-4">
            {search
              ? "Try a different search term"
              : "Create your first project to get started"}
          </p>
          {!search && (
            <Button
              data-testid="empty-create-project-btn"
              onClick={() => setDialogOpen(true)}
              className="bg-[hsl(211,100%,50%)] hover:bg-[hsl(211,100%,42%)] text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Project
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((project, idx) => (
            <Card
              key={project.id}
              data-testid={`project-card-${project.id}`}
              onClick={() => navigate(`/workspace/${project.id}`)}
              className={`bg-card border-border hover:border-[hsl(211,100%,50%/0.5)] cursor-pointer transition-colors animate-fade-in stagger-${Math.min(idx + 1, 5)}`}
              style={{ opacity: 0 }}
            >
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded bg-[hsl(211,100%,50%/0.12)] flex items-center justify-center">
                      <FileCode className="w-4 h-4 text-[hsl(211,100%,60%)]" />
                    </div>
                    <div>
                      <h3 className="font-heading font-bold text-foreground text-sm leading-tight">
                        {project.name}
                      </h3>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        data-testid={`project-menu-${project.id}`}
                        className="p-1 rounded hover:bg-accent text-muted-foreground"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                          <circle cx="8" cy="3" r="1.5" />
                          <circle cx="8" cy="8" r="1.5" />
                          <circle cx="8" cy="13" r="1.5" />
                        </svg>
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="bg-card border-border">
                      <DropdownMenuItem
                        data-testid={`delete-project-${project.id}`}
                        className="text-destructive focus:text-destructive"
                        onClick={(e) => handleDelete(e, project.id, project.name)}
                      >
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {project.description && (
                  <p className="text-xs text-muted-foreground mb-3 line-clamp-2">
                    {project.description}
                  </p>
                )}

                <div className="flex items-center gap-2 flex-wrap">
                  <HealthBadge score={project.workspace_health} />
                  {project.language && (
                    <Badge variant="secondary" className="text-[10px] font-mono">
                      {project.language}
                    </Badge>
                  )}
                  {project.repository_connected && (
                    <Badge variant="secondary" className="text-[10px]">
                      <GitBranch className="w-3 h-3 mr-1" />
                      repo
                    </Badge>
                  )}
                </div>

                <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-[10px] text-muted-foreground">
                  <span className="font-mono">
                    ID: {project.id}
                  </span>
                  <span>
                    {project.created_at
                      ? new Date(project.created_at).toLocaleDateString()
                      : ""}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <CreateProjectDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={() => fetchProjects()}
      />
    </div>
  );
}
