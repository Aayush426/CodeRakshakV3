import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Shield, GitBranch, FileCode, Search, Trash2, MoreVertical, Clock, BarChart3, ShieldCheck } from "lucide-react";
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
  var color = "text-emerald-600 bg-emerald-50 border-emerald-200";
  if (score < 50) color = "text-red-600 bg-red-50 border-red-200";
  else if (score < 80) color = "text-amber-600 bg-amber-50 border-amber-200";
  return (
    <span className={"inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border " + color}>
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

  var fetchProjects = async function() {
    try {
      var res = await listProjects();
      setProjects(res.data);
    } catch (e) {
      toast.error("Failed to load projects");
    } finally {
      setLoading(false);
    }
  };

  useEffect(function() { fetchProjects(); }, []);

  var handleDelete = async function(e, id, name) {
    e.stopPropagation();
    if (!window.confirm("Delete project \"" + name + "\"? This removes all workspace data.")) return;
    try {
      await deleteProject(id);
      toast.success("Project \"" + name + "\" deleted");
      fetchProjects();
    } catch (e) {
      toast.error("Failed to delete project");
    }
  };

  var filtered = projects.filter(function(p) {
    return p.name.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="p-6 lg:p-8 max-w-[1400px]" data-testid="dashboard-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-heading text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
            Projects
          </h1>
          <p className="text-muted-foreground mt-1.5 text-sm">
            {projects.length} workspace{projects.length !== 1 ? "s" : ""} active
          </p>
        </div>
        <Button
          data-testid="create-project-btn"
          onClick={function() { setDialogOpen(true); }}
          className="bg-[hsl(221,83%,53%)] hover:bg-[hsl(221,83%,46%)] text-white shadow-sm active:scale-[0.97] transition-all"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Project
        </Button>
      </div>

      <div className="relative mb-6 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          data-testid="search-projects"
          placeholder="Search projects..."
          value={search}
          onChange={function(e) { setSearch(e.target.value); }}
          className="pl-9 bg-white border-border shadow-sm"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map(function(i) {
            return (
              <Card key={i} className="bg-white border-border animate-pulse shadow-sm">
                <CardContent className="p-5 space-y-3">
                  <div className="h-5 bg-muted rounded w-2/3" />
                  <div className="h-3 bg-muted rounded w-full" />
                  <div className="h-3 bg-muted rounded w-1/2" />
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[hsl(221,83%,53%/0.08)] flex items-center justify-center mb-5">
            <ShieldCheck className="w-8 h-8 text-[hsl(221,83%,53%)]" />
          </div>
          <h3 className="font-heading text-lg font-bold text-foreground mb-1.5">
            {search ? "No matching projects" : "No projects yet"}
          </h3>
          <p className="text-muted-foreground text-sm mb-5 max-w-xs">
            {search ? "Try a different search term" : "Create your first project to start analyzing code quality and security."}
          </p>
          {!search && (
            <Button
              data-testid="empty-create-project-btn"
              onClick={function() { setDialogOpen(true); }}
              className="bg-[hsl(221,83%,53%)] hover:bg-[hsl(221,83%,46%)] text-white shadow-sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Project
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map(function(project, idx) {
            return (
              <Card
                key={project.id}
                data-testid={"project-card-" + project.id}
                onClick={function() { navigate("/workspace/" + project.id); }}
                className={"bg-white border-border hover:border-[hsl(221,83%,53%/0.4)] hover:shadow-md cursor-pointer transition-all animate-fade-in stagger-" + Math.min(idx + 1, 5)}
                style={{ opacity: 0 }}
              >
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[hsl(221,83%,53%/0.08)] flex items-center justify-center">
                        <FileCode className="w-4 h-4 text-[hsl(221,83%,53%)]" />
                      </div>
                      <div>
                        <h3 className="font-heading font-semibold text-foreground text-sm leading-tight">
                          {project.name}
                        </h3>
                        {project.language && (
                          <span className="text-[11px] text-muted-foreground font-mono">{project.language}</span>
                        )}
                      </div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          data-testid={"project-menu-" + project.id}
                          className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground"
                          onClick={function(e) { e.stopPropagation(); }}
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="bg-white border-border shadow-lg">
                        <DropdownMenuItem
                          data-testid={"delete-project-" + project.id}
                          className="text-destructive focus:text-destructive"
                          onClick={function(e) { handleDelete(e, project.id, project.name); }}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete Project
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {project.description && (
                    <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{project.description}</p>
                  )}

                  <div className="flex items-center gap-2 flex-wrap mb-3">
                    <HealthBadge score={project.workspace_health} />
                    {project.repository_connected && (
                      <Badge variant="secondary" className="text-[10px] font-medium rounded-full">
                        <GitBranch className="w-3 h-3 mr-1" />
                        Connected
                      </Badge>
                    )}
                    {project.frontend_stack && (
                      <Badge variant="secondary" className="text-[10px] font-mono rounded-full">{project.frontend_stack}</Badge>
                    )}
                  </div>

                  <div className="pt-3 border-t border-border flex items-center justify-between text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <BarChart3 className="w-3 h-3" />
                      <span className="font-mono">#{project.id}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{project.created_at ? new Date(project.created_at).toLocaleDateString() : ""}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <CreateProjectDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={function() { fetchProjects(); }}
      />
    </div>
  );
}
