import React, { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft, GitBranch, FileCode, Package, Activity, FileText,
  Upload, Trash2, RefreshCw, Loader2, ChevronRight, Clock,
  Shield, Terminal, Globe, Server, FolderGit,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";
import {
  getProject, getWorkspaceOverview, getWorkspaceFiles, cloneRepo,
  pullRepo, getRepoStatus, getDependencies, getActivity, getReports,
  uploadFile, cleanWorkspace,
} from "@/lib/api";
import FileExplorer from "@/components/FileExplorer";

function HealthRing({ score, size = 120 }) {
  const radius = (size - 12) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  let color = "#00E599";
  if (score < 50) color = "#FF3B30";
  else if (score < 80) color = "#FFD60A";

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke="hsl(var(--border))" strokeWidth="6" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke={color} strokeWidth="6" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={offset}
          className="health-ring" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-heading text-2xl font-bold" style={{ color }}>{score}</span>
        <span className="text-[10px] text-muted-foreground">HEALTH</span>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color = "text-foreground" }) {
  return (
    <Card className="bg-card border-border">
      <CardContent className="p-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded-md bg-muted flex items-center justify-center shrink-0">
          <Icon className="w-4.5 h-4.5 text-muted-foreground" />
        </div>
        <div>
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className={`font-heading font-bold text-sm ${color}`}>{value || "N/A"}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Workspace() {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [overview, setOverview] = useState(null);
  const [fileTree, setFileTree] = useState([]);
  const [fileSource, setFileSource] = useState("repo");
  const [repoStatus, setRepoStatus] = useState(null);
  const [dependencies, setDependencies] = useState(null);
  const [activities, setActivities] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [cloneUrl, setCloneUrl] = useState("");
  const [cloning, setCloning] = useState(false);
  const [pulling, setPulling] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cloneDialogOpen, setCloneDialogOpen] = useState(false);
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [activeTab, setActiveTab] = useState("overview");

  const load = useCallback(async () => {
    try {
      const [projRes, ovRes] = await Promise.all([
        getProject(projectId),
        getWorkspaceOverview(projectId),
      ]);
      setProject(projRes.data);
      setOverview(ovRes.data);
    } catch {
      toast.error("Failed to load workspace");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  const loadFiles = useCallback(async (src) => {
    try {
      const res = await getWorkspaceFiles(projectId, src);
      setFileTree(res.data.tree || []);
    } catch {
      setFileTree([]);
    }
  }, [projectId]);

  const loadRepoStatus = useCallback(async () => {
    try {
      const res = await getRepoStatus(projectId);
      setRepoStatus(res.data);
    } catch { /* ignore */ }
  }, [projectId]);

  const loadDeps = useCallback(async () => {
    try {
      const res = await getDependencies(projectId);
      setDependencies(res.data);
    } catch { /* ignore */ }
  }, [projectId]);

  const loadActivity = useCallback(async () => {
    try {
      const res = await getActivity(projectId);
      setActivities(res.data.activities || []);
    } catch { /* ignore */ }
  }, [projectId]);

  const loadReports = useCallback(async () => {
    try {
      const res = await getReports(projectId);
      setReports(res.data.reports || []);
    } catch { /* ignore */ }
  }, [projectId]);

  useEffect(() => {
    if (activeTab === "files") { loadFiles(fileSource); loadRepoStatus(); }
    if (activeTab === "dependencies") loadDeps();
    if (activeTab === "activity") loadActivity();
    if (activeTab === "reports") loadReports();
  }, [activeTab, fileSource, loadFiles, loadRepoStatus, loadDeps, loadActivity, loadReports]);

  const handleClone = async () => {
    if (!cloneUrl.trim()) { toast.error("Enter a repository URL"); return; }
    setCloning(true);
    try {
      await cloneRepo({ project_id: parseInt(projectId), repo_url: cloneUrl.trim() });
      toast.success("Repository cloned successfully");
      setCloneDialogOpen(false);
      setCloneUrl("");
      load();
      if (activeTab === "files") loadFiles(fileSource);
    } catch (err) {
      toast.error(err.response?.data?.detail?.message || "Clone failed");
    } finally {
      setCloning(false);
    }
  };

  const handlePull = async () => {
    setPulling(true);
    try {
      await pullRepo({ project_id: parseInt(projectId) });
      toast.success("Repository pulled");
      loadFiles(fileSource);
      load();
    } catch (err) {
      toast.error(err.response?.data?.detail?.message || "Pull failed");
    } finally {
      setPulling(false);
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      await uploadFile(projectId, fd);
      toast.success(`Uploaded ${file.name}`);
      load();
      if (activeTab === "files" && fileSource === "uploads") loadFiles("uploads");
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleClean = async (type) => {
    const body = {
      clear_scans: type === "scans" || type === "all",
      clear_reports: type === "reports" || type === "all",
      reset_workspace: type === "all",
    };
    try {
      await cleanWorkspace(projectId, body);
      toast.success("Workspace cleaned");
      load();
    } catch {
      toast.error("Cleanup failed");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Project not found. <Link to="/" className="text-[hsl(211,100%,60%)] underline">Go back</Link>
      </div>
    );
  }

  const actionIcons = {
    project_created: Shield,
    repository_cloned: FolderGit,
    repository_pulled: RefreshCw,
    file_uploaded: Upload,
    workspace_cleanup: Trash2,
    project_updated: FileCode,
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1400px]" data-testid="workspace-page">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link to="/" data-testid="back-to-dashboard" className="p-1.5 rounded-md hover:bg-accent transition-colors">
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-foreground">
              {project.name}
            </h1>
            <Badge variant="secondary" className="text-[10px] font-mono uppercase">
              {project.status}
            </Badge>
          </div>
          {project.description && (
            <p className="text-sm text-muted-foreground mt-0.5">{project.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" data-testid="workspace-actions-menu">
                <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Clean
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-card border-border">
              <DropdownMenuItem data-testid="clean-scans" onClick={() => handleClean("scans")}>
                Clear Scans
              </DropdownMenuItem>
              <DropdownMenuItem data-testid="clean-reports" onClick={() => handleClean("reports")}>
                Clear Reports
              </DropdownMenuItem>
              <DropdownMenuItem data-testid="clean-all" className="text-destructive" onClick={() => handleClean("all")}>
                Reset Workspace
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            variant="outline" size="sm"
            data-testid="clone-repo-btn"
            onClick={() => setCloneDialogOpen(true)}
          >
            <GitBranch className="w-3.5 h-3.5 mr-1.5" /> Connect Repo
          </Button>
          <label htmlFor="file-upload">
            <Button variant="outline" size="sm" asChild data-testid="upload-btn">
              <span>
                {uploading ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 mr-1.5" />}
                Upload
              </span>
            </Button>
          </label>
          <input id="file-upload" type="file" className="hidden" accept=".zip,.tar,.gz,.py,.js,.ts,.java,.go,.rb,.php,.rs" onChange={handleUpload} />
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-muted/50 border border-border mb-6" data-testid="workspace-tabs">
          <TabsTrigger value="overview" data-testid="tab-overview" className="data-[state=active]:bg-card">
            <Shield className="w-3.5 h-3.5 mr-1.5" /> Overview
          </TabsTrigger>
          <TabsTrigger value="files" data-testid="tab-files" className="data-[state=active]:bg-card">
            <FileCode className="w-3.5 h-3.5 mr-1.5" /> Files
          </TabsTrigger>
          <TabsTrigger value="dependencies" data-testid="tab-dependencies" className="data-[state=active]:bg-card">
            <Package className="w-3.5 h-3.5 mr-1.5" /> Dependencies
          </TabsTrigger>
          <TabsTrigger value="activity" data-testid="tab-activity" className="data-[state=active]:bg-card">
            <Activity className="w-3.5 h-3.5 mr-1.5" /> Activity
          </TabsTrigger>
          <TabsTrigger value="reports" data-testid="tab-reports" className="data-[state=active]:bg-card">
            <FileText className="w-3.5 h-3.5 mr-1.5" /> Reports
          </TabsTrigger>
        </TabsList>

        {/* === OVERVIEW TAB === */}
        <TabsContent value="overview" className="animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {/* Health */}
            <Card className="bg-card border-border md:col-span-2 lg:col-span-2">
              <CardContent className="p-6 flex flex-col items-center justify-center">
                <HealthRing score={overview?.workspace_health ?? 100} />
                <p className="text-xs text-muted-foreground mt-2">Workspace Health Score</p>
              </CardContent>
            </Card>

            {/* Stats grid */}
            <div className="md:col-span-2 lg:col-span-4 grid grid-cols-2 gap-4">
              <StatCard icon={Terminal} label="Language" value={overview?.language} />
              <StatCard icon={Globe} label="Frontend" value={overview?.frontend_stack} />
              <StatCard icon={Server} label="Backend" value={overview?.backend_stack} />
              <StatCard icon={Package} label="Dependencies" value={overview?.dependency_count ?? 0} />
              <StatCard icon={FileCode} label="Total Files" value={overview?.file_count ?? 0} />
              <StatCard icon={GitBranch} label="Repo Connected"
                value={overview?.repository_connected ? "Yes" : "No"}
                color={overview?.repository_connected ? "text-[#00E599]" : "text-muted-foreground"} />
            </div>

            {/* Calendar widget */}
            <Card className="bg-card border-border md:col-span-2 lg:col-span-2">
              <CardHeader className="pb-2 px-4 pt-4">
                <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Project Timeline
                </CardTitle>
              </CardHeader>
              <CardContent className="px-2 pb-3 flex justify-center">
                <Calendar
                  mode="single"
                  selected={calendarDate}
                  onSelect={(d) => d && setCalendarDate(d)}
                  className="rounded-md"
                  classNames={{
                    day_selected: "bg-[hsl(211,100%,50%)] text-white hover:bg-[hsl(211,100%,45%)]",
                    day_today: "bg-accent text-accent-foreground",
                  }}
                />
              </CardContent>
            </Card>

            {/* Quick info */}
            <Card className="bg-card border-border md:col-span-2 lg:col-span-4">
              <CardHeader className="pb-2 px-5 pt-4">
                <CardTitle className="text-xs text-muted-foreground uppercase tracking-wider">
                  Project Info
                </CardTitle>
              </CardHeader>
              <CardContent className="px-5 pb-4">
                <div className="space-y-2.5">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Project ID</span>
                    <span className="font-mono text-foreground">{project.id}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Created</span>
                    <span className="text-foreground">{project.created_at ? new Date(project.created_at).toLocaleString() : "N/A"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Repo URL</span>
                    <span className="font-mono text-xs text-foreground truncate max-w-[300px]">{project.repo_url || "Not connected"}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Last Scan</span>
                    <span className="text-foreground">{overview?.last_scan && overview.last_scan !== "None" ? overview.last_scan : "No scans yet"}</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Status</span>
                    <Badge variant="secondary" className="text-[10px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#00E599] mr-1.5 pulse-dot" />
                      {project.status}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* === FILES TAB === */}
        <TabsContent value="files" className="animate-fade-in">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex gap-1 bg-muted/50 border border-border rounded-md p-0.5">
              {["repo", "uploads"].map((src) => (
                <button
                  key={src}
                  data-testid={`file-source-${src}`}
                  onClick={() => { setFileSource(src); loadFiles(src); }}
                  className={`px-3 py-1 text-xs rounded transition-colors ${
                    fileSource === src
                      ? "bg-card text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {src === "repo" ? "Repository" : "Uploads"}
                </button>
              ))}
            </div>
            {repoStatus?.connected && (
              <div className="flex items-center gap-2 ml-auto">
                <Badge variant="secondary" className="text-[10px] font-mono">
                  <GitBranch className="w-3 h-3 mr-1" />
                  {repoStatus.branch}
                </Badge>
                <Badge variant="secondary" className="text-[10px] font-mono">
                  {repoStatus.commit}
                </Badge>
                <Button variant="ghost" size="sm" onClick={handlePull} disabled={pulling} data-testid="pull-repo-btn">
                  {pulling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  <span className="ml-1.5 text-xs">Pull</span>
                </Button>
              </div>
            )}
          </div>
          <FileExplorer projectId={projectId} tree={fileTree} source={fileSource} />
        </TabsContent>

        {/* === DEPENDENCIES TAB === */}
        <TabsContent value="dependencies" className="animate-fade-in">
          {!dependencies ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading dependencies...
            </div>
          ) : dependencies.total_count === 0 ? (
            <Card className="bg-card border-border">
              <CardContent className="py-16 text-center">
                <Package className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground text-sm">No dependencies found.</p>
                <p className="text-muted-foreground text-xs mt-1">Clone a repo or upload code to scan dependencies.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <p className="text-sm text-muted-foreground">
                  <span className="font-heading font-bold text-foreground text-lg">{dependencies.total_count}</span> dependencies found
                </p>
                {dependencies.sources?.map((src, i) => (
                  <Badge key={i} variant="secondary" className="text-[10px] font-mono">
                    {src.file} ({src.count})
                  </Badge>
                ))}
              </div>
              <Card className="bg-card border-border">
                <ScrollArea className="h-[500px]">
                  <table className="w-full" data-testid="dependencies-table">
                    <thead>
                      <tr className="border-b border-border text-xs text-muted-foreground">
                        <th className="text-left p-3 font-medium">Package</th>
                        <th className="text-left p-3 font-medium">Version</th>
                        <th className="text-left p-3 font-medium">Type</th>
                        <th className="text-left p-3 font-medium">Source</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dependencies.dependencies.map((dep, i) => (
                        <tr key={i} className="border-b border-border/50 hover:bg-accent/30 transition-colors">
                          <td className="p-3 font-mono text-sm text-foreground">{dep.name}</td>
                          <td className="p-3 font-mono text-xs text-muted-foreground">{dep.version}</td>
                          <td className="p-3">
                            <Badge variant="secondary" className="text-[10px]">{dep.type}</Badge>
                          </td>
                          <td className="p-3 font-mono text-xs text-muted-foreground">{dep.source}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </ScrollArea>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* === ACTIVITY TAB === */}
        <TabsContent value="activity" className="animate-fade-in">
          {activities.length === 0 ? (
            <Card className="bg-card border-border">
              <CardContent className="py-16 text-center">
                <Activity className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground text-sm">No activity yet</p>
              </CardContent>
            </Card>
          ) : (
            <Card className="bg-card border-border">
              <ScrollArea className="h-[500px]">
                <div className="p-4 space-y-0" data-testid="activity-list">
                  {activities.slice().reverse().map((act, i) => {
                    const Icon = actionIcons[act.action] || Activity;
                    return (
                      <div
                        key={i}
                        className="flex items-start gap-3 py-3 border-b border-border/40 last:border-0"
                        data-testid={`activity-item-${i}`}
                      >
                        <div className="w-7 h-7 rounded bg-muted flex items-center justify-center shrink-0 mt-0.5">
                          <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-foreground">
                            <span className="font-mono text-xs text-[hsl(211,100%,60%)]">{act.action}</span>
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">{act.details}</p>
                        </div>
                        <time className="text-[10px] font-mono text-muted-foreground shrink-0 mt-1">
                          {new Date(act.timestamp).toLocaleString()}
                        </time>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </Card>
          )}
        </TabsContent>

        {/* === REPORTS TAB === */}
        <TabsContent value="reports" className="animate-fade-in">
          {reports.length === 0 ? (
            <Card className="bg-card border-border">
              <CardContent className="py-16 text-center">
                <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground text-sm">No reports generated yet</p>
                <p className="text-muted-foreground text-xs mt-1">Reports will appear here after scans are run.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reports.map((report, i) => (
                <Card key={i} className="bg-card border-border" data-testid={`report-card-${i}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="w-4 h-4 text-muted-foreground" />
                      <h4 className="font-heading font-bold text-sm text-foreground">{report.name}</h4>
                    </div>
                    <p className="font-mono text-xs text-muted-foreground">{report.filename}</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {(report.size / 1024).toFixed(1)} KB
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Clone Dialog */}
      <Dialog open={cloneDialogOpen} onOpenChange={setCloneDialogOpen}>
        <DialogContent className="sm:max-w-[480px] bg-card border-border" data-testid="clone-dialog">
          <DialogHeader>
            <DialogTitle className="font-heading text-xl">Connect Repository</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Enter the Git repository URL to clone into this workspace.
            </p>
            <Input
              data-testid="clone-url-input"
              placeholder="https://github.com/user/repo.git"
              value={cloneUrl}
              onChange={(e) => setCloneUrl(e.target.value)}
              className="bg-background font-mono text-sm"
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCloneDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={handleClone}
              disabled={cloning}
              data-testid="submit-clone-btn"
              className="bg-[hsl(211,100%,50%)] hover:bg-[hsl(211,100%,42%)] text-white"
            >
              {cloning && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Clone Repository
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
