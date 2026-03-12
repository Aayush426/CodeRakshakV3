import React, { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import {
  ArrowLeft, GitBranch, FileCode, Package, Activity, FileText,
  Upload, Trash2, RefreshCw, Loader2, Clock,
  Shield, Terminal, Globe, Server, FolderGit, Search,
  ShieldAlert, CheckCircle2, AlertTriangle, XCircle, Info,
  BarChart3, StickyNote, Plus, Pencil, Eye, Bug, Zap,
  Lock, MessageSquare, ListChecks,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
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
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  getProject, getWorkspaceOverview, getWorkspaceFiles, cloneRepo,
  pullRepo, getRepoStatus, getDependencies, getActivity, getReports,
  uploadFile, cleanWorkspace, getCodeStats, getTodoScan, getSecretScan,
  searchCode, getTestCoverage, listNotes, createNote, updateNote, deleteNote,
} from "@/lib/api";
import FileExplorer from "@/components/FileExplorer";

function HealthRing({ score, size }) {
  var s = size || 110;
  var radius = (s - 12) / 2;
  var circumference = 2 * Math.PI * radius;
  var offset = circumference - (score / 100) * circumference;
  var color = "#10B981";
  if (score < 50) color = "#EF4444";
  else if (score < 80) color = "#F59E0B";
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: s, height: s }}>
      <svg width={s} height={s} className="-rotate-90">
        <circle cx={s / 2} cy={s / 2} r={radius} fill="none" stroke="hsl(var(--border))" strokeWidth="5" />
        <circle cx={s / 2} cy={s / 2} r={radius} fill="none" stroke={color} strokeWidth="5"
          strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={offset} className="health-ring" />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-heading text-xl font-bold" style={{ color: color }}>{score}</span>
        <span className="text-[9px] text-muted-foreground font-medium uppercase tracking-wider">Health</span>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, accent }) {
  return (
    <Card className="bg-white border-border shadow-sm">
      <CardContent className="p-4 flex items-center gap-3">
        <div className={"w-9 h-9 rounded-lg flex items-center justify-center shrink-0 " + (accent || "bg-muted")}>
          <Icon className="w-4 h-4 text-inherit" />
        </div>
        <div>
          <p className="text-[11px] text-muted-foreground font-medium">{label}</p>
          <p className="font-heading font-semibold text-sm text-foreground">{value || "N/A"}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function SeverityIcon({ severity }) {
  if (severity === "critical") return <XCircle className="w-4 h-4 text-red-500" />;
  if (severity === "high") return <AlertTriangle className="w-4 h-4 text-orange-500" />;
  if (severity === "medium") return <Info className="w-4 h-4 text-amber-500" />;
  return <CheckCircle2 className="w-4 h-4 text-blue-400" />;
}

function SeverityBadge({ severity }) {
  var colors = {
    critical: "bg-red-50 text-red-700 border-red-200",
    high: "bg-orange-50 text-orange-700 border-orange-200",
    medium: "bg-amber-50 text-amber-700 border-amber-200",
    low: "bg-blue-50 text-blue-600 border-blue-200",
    info: "bg-slate-50 text-slate-600 border-slate-200",
  };
  return (
    <span className={"inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border " + (colors[severity] || colors.info)}>
      {severity}
    </span>
  );
}

export default function Workspace() {
  var params = useParams();
  var projectId = params.projectId;
  var [project, setProject] = useState(null);
  var [overview, setOverview] = useState(null);
  var [fileTree, setFileTree] = useState([]);
  var [fileSource, setFileSource] = useState("repo");
  var [repoStatus, setRepoStatus] = useState(null);
  var [dependencies, setDependencies] = useState(null);
  var [activities, setActivities] = useState([]);
  var [reports, setReports] = useState([]);
  var [codeStats, setCodeStats] = useState(null);
  var [todoResults, setTodoResults] = useState(null);
  var [secretResults, setSecretResults] = useState(null);
  var [testCoverage, setTestCoverage] = useState(null);
  var [searchQuery, setSearchQuery] = useState("");
  var [searchResults, setSearchResults] = useState(null);
  var [searchLoading, setSearchLoading] = useState(false);
  var [notes, setNotes] = useState([]);
  var [noteDialogOpen, setNoteDialogOpen] = useState(false);
  var [newNote, setNewNote] = useState({ title: "", content: "", severity: "info", category: "general" });
  var [loading, setLoading] = useState(true);
  var [cloneUrl, setCloneUrl] = useState("");
  var [cloning, setCloning] = useState(false);
  var [pulling, setPulling] = useState(false);
  var [uploading, setUploading] = useState(false);
  var [cloneDialogOpen, setCloneDialogOpen] = useState(false);
  var [calendarDate, setCalendarDate] = useState(new Date());
  var [activeTab, setActiveTab] = useState("overview");

  var load = useCallback(async function() {
    try {
      var results = await Promise.all([getProject(projectId), getWorkspaceOverview(projectId)]);
      setProject(results[0].data);
      setOverview(results[1].data);
    } catch (e) { toast.error("Failed to load workspace"); }
    finally { setLoading(false); }
  }, [projectId]);

  useEffect(function() { load(); }, [load]);

  var loadFiles = useCallback(async function(src) {
    try { var r = await getWorkspaceFiles(projectId, src); setFileTree(r.data.tree || []); } catch (e) { setFileTree([]); }
  }, [projectId]);
  var loadRepoStatus = useCallback(async function() {
    try { var r = await getRepoStatus(projectId); setRepoStatus(r.data); } catch (e) {}
  }, [projectId]);
  var loadDeps = useCallback(async function() {
    try { var r = await getDependencies(projectId); setDependencies(r.data); } catch (e) {}
  }, [projectId]);
  var loadActivity = useCallback(async function() {
    try { var r = await getActivity(projectId); setActivities(r.data.activities || []); } catch (e) {}
  }, [projectId]);
  var loadReports = useCallback(async function() {
    try { var r = await getReports(projectId); setReports(r.data.reports || []); } catch (e) {}
  }, [projectId]);
  var loadCodeStats = useCallback(async function() {
    try { var r = await getCodeStats(projectId); setCodeStats(r.data); } catch (e) {}
  }, [projectId]);
  var loadSecurity = useCallback(async function() {
    try {
      var results = await Promise.all([getTodoScan(projectId), getSecretScan(projectId), getTestCoverage(projectId)]);
      setTodoResults(results[0].data);
      setSecretResults(results[1].data);
      setTestCoverage(results[2].data);
    } catch (e) {}
  }, [projectId]);
  var loadNotes = useCallback(async function() {
    try { var r = await listNotes(projectId); setNotes(r.data.notes || []); } catch (e) {}
  }, [projectId]);

  useEffect(function() {
    if (activeTab === "files") { loadFiles(fileSource); loadRepoStatus(); }
    if (activeTab === "dependencies") loadDeps();
    if (activeTab === "activity") loadActivity();
    if (activeTab === "reports") loadReports();
    if (activeTab === "code-stats") loadCodeStats();
    if (activeTab === "security") loadSecurity();
    if (activeTab === "notes") loadNotes();
  }, [activeTab, fileSource, loadFiles, loadRepoStatus, loadDeps, loadActivity, loadReports, loadCodeStats, loadSecurity, loadNotes]);

  var handleClone = async function() {
    if (!cloneUrl.trim()) { toast.error("Enter a repository URL"); return; }
    setCloning(true);
    try {
      await cloneRepo({ project_id: parseInt(projectId), repo_url: cloneUrl.trim() });
      toast.success("Repository cloned successfully");
      setCloneDialogOpen(false); setCloneUrl(""); load();
    } catch (err) { toast.error("Clone failed"); }
    finally { setCloning(false); }
  };
  var handlePull = async function() {
    setPulling(true);
    try { await pullRepo({ project_id: parseInt(projectId) }); toast.success("Repository pulled"); loadFiles(fileSource); load(); }
    catch (err) { toast.error("Pull failed"); }
    finally { setPulling(false); }
  };
  var handleUpload = async function(e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    setUploading(true);
    var fd = new FormData(); fd.append("file", file);
    try { await uploadFile(projectId, fd); toast.success("Uploaded " + file.name); load(); }
    catch (err) { toast.error("Upload failed"); }
    finally { setUploading(false); e.target.value = ""; }
  };
  var handleClean = async function(type) {
    var body = { clear_scans: type === "scans" || type === "all", clear_reports: type === "reports" || type === "all", reset_workspace: type === "all" };
    try { await cleanWorkspace(projectId, body); toast.success("Workspace cleaned"); load(); }
    catch (err) { toast.error("Cleanup failed"); }
  };
  var handleSearch = async function() {
    if (!searchQuery.trim() || searchQuery.length < 2) return;
    setSearchLoading(true);
    try { var r = await searchCode(projectId, searchQuery); setSearchResults(r.data); }
    catch (err) { toast.error("Search failed"); }
    finally { setSearchLoading(false); }
  };
  var handleCreateNote = async function() {
    if (!newNote.title.trim()) { toast.error("Title is required"); return; }
    try {
      await createNote(projectId, newNote);
      toast.success("Note created"); setNoteDialogOpen(false);
      setNewNote({ title: "", content: "", severity: "info", category: "general" }); loadNotes();
    } catch (err) { toast.error("Failed to create note"); }
  };
  var handleUpdateNoteStatus = async function(noteId, status) {
    try { await updateNote(projectId, noteId, { status: status }); loadNotes(); toast.success("Status updated"); }
    catch (err) { toast.error("Update failed"); }
  };
  var handleDeleteNote = async function(noteId) {
    try { await deleteNote(projectId, noteId); loadNotes(); toast.success("Note deleted"); }
    catch (err) { toast.error("Delete failed"); }
  };

  if (loading) return <div className="flex items-center justify-center h-full"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>;
  if (!project) return <div className="p-8 text-center text-muted-foreground">Project not found. <Link to="/" className="text-[hsl(221,83%,53%)] underline">Go back</Link></div>;

  var actionIcons = { project_created: Shield, repository_cloned: FolderGit, repository_pulled: RefreshCw, file_uploaded: Upload, workspace_cleanup: Trash2, project_updated: FileCode, todo_scan: ListChecks, secret_scan: Lock, note_created: StickyNote };

  return (
    <div className="p-6 lg:p-8 max-w-[1400px]" data-testid="workspace-page">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Link to="/" data-testid="back-to-dashboard" className="p-1.5 rounded-lg hover:bg-muted transition-colors">
          <ArrowLeft className="w-4 h-4 text-muted-foreground" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-foreground">{project.name}</h1>
            <Badge variant="secondary" className="text-[10px] font-mono uppercase rounded-full">{project.status}</Badge>
          </div>
          {project.description && <p className="text-sm text-muted-foreground mt-0.5">{project.description}</p>}
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" data-testid="workspace-actions-menu" className="shadow-sm"><Trash2 className="w-3.5 h-3.5 mr-1.5" /> Clean</Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="bg-white border-border shadow-lg">
              <DropdownMenuItem data-testid="clean-scans" onClick={function() { handleClean("scans"); }}>Clear Scans</DropdownMenuItem>
              <DropdownMenuItem data-testid="clean-reports" onClick={function() { handleClean("reports"); }}>Clear Reports</DropdownMenuItem>
              <DropdownMenuItem data-testid="clean-all" className="text-destructive" onClick={function() { handleClean("all"); }}>Reset Workspace</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button variant="outline" size="sm" data-testid="clone-repo-btn" onClick={function() { setCloneDialogOpen(true); }} className="shadow-sm">
            <GitBranch className="w-3.5 h-3.5 mr-1.5" /> Connect Repo
          </Button>
          <label htmlFor="file-upload">
            <Button variant="outline" size="sm" asChild data-testid="upload-btn" className="shadow-sm">
              <span>{uploading ? <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" /> : <Upload className="w-3.5 h-3.5 mr-1.5" />}Upload</span>
            </Button>
          </label>
          <input id="file-upload" type="file" className="hidden" accept=".zip,.tar,.gz,.py,.js,.ts,.java,.go,.rb,.php,.rs" onChange={handleUpload} />
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-white border border-border mb-6 shadow-sm flex-wrap h-auto gap-0" data-testid="workspace-tabs">
          <TabsTrigger value="overview" data-testid="tab-overview" className="data-[state=active]:bg-[hsl(221,83%,53%/0.06)] data-[state=active]:text-[hsl(221,83%,53%)]"><Shield className="w-3.5 h-3.5 mr-1.5" />Overview</TabsTrigger>
          <TabsTrigger value="files" data-testid="tab-files" className="data-[state=active]:bg-[hsl(221,83%,53%/0.06)] data-[state=active]:text-[hsl(221,83%,53%)]"><FileCode className="w-3.5 h-3.5 mr-1.5" />Files</TabsTrigger>
          <TabsTrigger value="code-stats" data-testid="tab-code-stats" className="data-[state=active]:bg-[hsl(221,83%,53%/0.06)] data-[state=active]:text-[hsl(221,83%,53%)]"><BarChart3 className="w-3.5 h-3.5 mr-1.5" />Code Stats</TabsTrigger>
          <TabsTrigger value="security" data-testid="tab-security" className="data-[state=active]:bg-[hsl(221,83%,53%/0.06)] data-[state=active]:text-[hsl(221,83%,53%)]"><ShieldAlert className="w-3.5 h-3.5 mr-1.5" />Security</TabsTrigger>
          <TabsTrigger value="dependencies" data-testid="tab-dependencies" className="data-[state=active]:bg-[hsl(221,83%,53%/0.06)] data-[state=active]:text-[hsl(221,83%,53%)]"><Package className="w-3.5 h-3.5 mr-1.5" />Deps</TabsTrigger>
          <TabsTrigger value="search" data-testid="tab-search" className="data-[state=active]:bg-[hsl(221,83%,53%/0.06)] data-[state=active]:text-[hsl(221,83%,53%)]"><Search className="w-3.5 h-3.5 mr-1.5" />Search</TabsTrigger>
          <TabsTrigger value="notes" data-testid="tab-notes" className="data-[state=active]:bg-[hsl(221,83%,53%/0.06)] data-[state=active]:text-[hsl(221,83%,53%)]"><StickyNote className="w-3.5 h-3.5 mr-1.5" />Notes</TabsTrigger>
          <TabsTrigger value="activity" data-testid="tab-activity" className="data-[state=active]:bg-[hsl(221,83%,53%/0.06)] data-[state=active]:text-[hsl(221,83%,53%)]"><Activity className="w-3.5 h-3.5 mr-1.5" />Activity</TabsTrigger>
          <TabsTrigger value="reports" data-testid="tab-reports" className="data-[state=active]:bg-[hsl(221,83%,53%/0.06)] data-[state=active]:text-[hsl(221,83%,53%)]"><FileText className="w-3.5 h-3.5 mr-1.5" />Reports</TabsTrigger>
        </TabsList>

        {/* OVERVIEW */}
        <TabsContent value="overview" className="animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <Card className="bg-white border-border shadow-sm md:col-span-2 lg:col-span-2">
              <CardContent className="p-6 flex flex-col items-center justify-center">
                <HealthRing score={overview ? overview.workspace_health : 100} />
                <p className="text-xs text-muted-foreground mt-2 font-medium">Workspace Health</p>
              </CardContent>
            </Card>
            <div className="md:col-span-2 lg:col-span-4 grid grid-cols-2 gap-4">
              <StatCard icon={Terminal} label="Language" value={overview ? overview.language : null} accent="bg-violet-50 text-violet-600" />
              <StatCard icon={Globe} label="Frontend" value={overview ? overview.frontend_stack : null} accent="bg-sky-50 text-sky-600" />
              <StatCard icon={Server} label="Backend" value={overview ? overview.backend_stack : null} accent="bg-emerald-50 text-emerald-600" />
              <StatCard icon={Package} label="Dependencies" value={overview ? overview.dependency_count : 0} accent="bg-amber-50 text-amber-600" />
              <StatCard icon={FileCode} label="Total Files" value={overview ? overview.file_count : 0} accent="bg-blue-50 text-blue-600" />
              <StatCard icon={GitBranch} label="Repo" value={overview && overview.repository_connected ? "Connected" : "Not connected"} accent={overview && overview.repository_connected ? "bg-emerald-50 text-emerald-600" : "bg-slate-50 text-slate-500"} />
            </div>
            <Card className="bg-white border-border shadow-sm md:col-span-2 lg:col-span-2">
              <CardHeader className="pb-2 px-4 pt-4"><CardTitle className="text-xs text-muted-foreground uppercase tracking-wider flex items-center gap-1.5 font-medium"><Clock className="w-3.5 h-3.5" /> Timeline</CardTitle></CardHeader>
              <CardContent className="px-2 pb-3 flex justify-center">
                <Calendar mode="single" selected={calendarDate} onSelect={function(d) { if (d) setCalendarDate(d); }} className="rounded-md" />
              </CardContent>
            </Card>
            <Card className="bg-white border-border shadow-sm md:col-span-2 lg:col-span-4">
              <CardHeader className="pb-2 px-5 pt-4"><CardTitle className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Project Details</CardTitle></CardHeader>
              <CardContent className="px-5 pb-4">
                <div className="space-y-2.5">
                  {[
                    ["Project ID", project.id],
                    ["Created", project.created_at ? new Date(project.created_at).toLocaleString() : "N/A"],
                    ["Repository", project.repo_url || "Not connected"],
                    ["Last Scan", overview && overview.last_scan && overview.last_scan !== "None" ? overview.last_scan : "No scans"],
                  ].map(function(row) {
                    return (
                      <div key={row[0]} className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{row[0]}</span>
                        <span className="font-mono text-xs text-foreground truncate max-w-[320px]">{row[1]}</span>
                      </div>
                    );
                  })}
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-muted-foreground">Status</span>
                    <Badge variant="secondary" className="text-[10px] rounded-full"><span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5 pulse-dot" />{project.status}</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* FILES */}
        <TabsContent value="files" className="animate-fade-in">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex gap-1 bg-white border border-border rounded-lg p-0.5 shadow-sm">
              {["repo", "uploads"].map(function(src) {
                return (
                  <button key={src} data-testid={"file-source-" + src} onClick={function() { setFileSource(src); loadFiles(src); }}
                    className={"px-3 py-1.5 text-xs font-medium rounded-md transition-colors " + (fileSource === src ? "bg-[hsl(221,83%,53%/0.08)] text-[hsl(221,83%,53%)]" : "text-muted-foreground hover:text-foreground")}
                  >{src === "repo" ? "Repository" : "Uploads"}</button>
                );
              })}
            </div>
            {repoStatus && repoStatus.connected && (
              <div className="flex items-center gap-2 ml-auto">
                <Badge variant="secondary" className="text-[10px] font-mono rounded-full"><GitBranch className="w-3 h-3 mr-1" />{repoStatus.branch}</Badge>
                <Badge variant="secondary" className="text-[10px] font-mono rounded-full">{repoStatus.commit}</Badge>
                <Button variant="ghost" size="sm" onClick={handlePull} disabled={pulling} data-testid="pull-repo-btn">
                  {pulling ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}<span className="ml-1.5 text-xs">Pull</span>
                </Button>
              </div>
            )}
          </div>
          <FileExplorer projectId={projectId} tree={fileTree} source={fileSource} />
        </TabsContent>

        {/* CODE STATS */}
        <TabsContent value="code-stats" className="animate-fade-in">
          {!codeStats ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin mr-2" /> Analyzing code...</div>
          ) : codeStats.total_files === 0 ? (
            <Card className="bg-white border-border shadow-sm"><CardContent className="py-16 text-center"><BarChart3 className="w-10 h-10 text-muted-foreground mx-auto mb-3" /><p className="text-muted-foreground text-sm">No code to analyze. Clone a repo or upload files first.</p></CardContent></Card>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="bg-white border-border shadow-sm"><CardContent className="p-4 text-center"><p className="font-heading text-2xl font-bold text-foreground">{codeStats.total_files}</p><p className="text-xs text-muted-foreground">Files</p></CardContent></Card>
                <Card className="bg-white border-border shadow-sm"><CardContent className="p-4 text-center"><p className="font-heading text-2xl font-bold text-foreground">{codeStats.total_lines.toLocaleString()}</p><p className="text-xs text-muted-foreground">Lines of Code</p></CardContent></Card>
                <Card className="bg-white border-border shadow-sm"><CardContent className="p-4 text-center"><p className="font-heading text-2xl font-bold text-foreground">{codeStats.total_size_readable}</p><p className="text-xs text-muted-foreground">Total Size</p></CardContent></Card>
                <Card className="bg-white border-border shadow-sm"><CardContent className="p-4 text-center"><p className="font-heading text-2xl font-bold text-foreground">{codeStats.file_types.length}</p><p className="text-xs text-muted-foreground">Languages</p></CardContent></Card>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Card className="bg-white border-border shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-sm font-heading">Language Distribution</CardTitle></CardHeader>
                  <CardContent className="space-y-2">
                    {codeStats.lines_by_language.slice(0, 10).map(function(item) {
                      var pct = codeStats.total_lines > 0 ? Math.round(item.lines / codeStats.total_lines * 100) : 0;
                      return (
                        <div key={item.language}>
                          <div className="flex justify-between text-xs mb-1"><span className="font-medium text-foreground">{item.language}</span><span className="text-muted-foreground font-mono">{item.lines.toLocaleString()} ({pct}%)</span></div>
                          <Progress value={pct} className="h-1.5" />
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>
                <Card className="bg-white border-border shadow-sm">
                  <CardHeader className="pb-2"><CardTitle className="text-sm font-heading">Largest Files</CardTitle></CardHeader>
                  <ScrollArea className="h-[320px]">
                    <CardContent className="space-y-1">
                      {codeStats.largest_files.map(function(f, i) {
                        return (
                          <div key={i} className="flex items-center justify-between py-1.5 text-xs">
                            <span className="font-mono text-foreground truncate max-w-[280px]">{f.path}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              <Badge variant="secondary" className="text-[9px] rounded-full">{f.language}</Badge>
                              <span className="text-muted-foreground font-mono">{f.size < 1024 ? f.size + "B" : (f.size / 1024).toFixed(1) + "K"}</span>
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </ScrollArea>
                </Card>
              </div>
            </div>
          )}
        </TabsContent>

        {/* SECURITY */}
        <TabsContent value="security" className="animate-fade-in">
          <div className="space-y-6">
            {/* Secret Scanner */}
            <div>
              <h3 className="font-heading font-semibold text-base mb-3 flex items-center gap-2"><Lock className="w-4 h-4 text-red-500" /> Secret Scanner</h3>
              {!secretResults ? <div className="text-muted-foreground text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Scanning...</div> : secretResults.total === 0 ? (
                <Card className="bg-emerald-50 border-emerald-200 shadow-sm"><CardContent className="p-4 flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-emerald-600" /><div><p className="text-sm font-medium text-emerald-800">No secrets detected</p><p className="text-xs text-emerald-600">No hardcoded credentials or API keys found.</p></div></CardContent></Card>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2 mb-2">
                    {Object.entries(secretResults.by_severity).map(function(entry) {
                      return <SeverityBadge key={entry[0]} severity={entry[0]} />;
                    })}
                    <span className="text-sm text-muted-foreground ml-2">{secretResults.total} finding{secretResults.total !== 1 ? "s" : ""}</span>
                  </div>
                  <Card className="bg-white border-border shadow-sm">
                    <ScrollArea className="h-[300px]">
                      {secretResults.findings.map(function(f, i) {
                        return (
                          <div key={i} className="flex items-start gap-3 p-3 border-b border-border/50 last:border-0">
                            <SeverityIcon severity={f.severity} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2"><span className="text-sm font-medium text-foreground">{f.type}</span><SeverityBadge severity={f.severity} /></div>
                              <p className="font-mono text-xs text-muted-foreground mt-0.5">{f.file}:{f.line}</p>
                              <p className="font-mono text-[11px] text-slate-500 mt-1 truncate">{f.context}</p>
                            </div>
                          </div>
                        );
                      })}
                    </ScrollArea>
                  </Card>
                </div>
              )}
            </div>
            {/* TODO Scanner */}
            <div>
              <h3 className="font-heading font-semibold text-base mb-3 flex items-center gap-2"><ListChecks className="w-4 h-4 text-amber-500" /> Code Annotations (TODO/FIXME/HACK)</h3>
              {!todoResults ? <div className="text-muted-foreground text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Scanning...</div> : todoResults.total === 0 ? (
                <Card className="bg-blue-50 border-blue-200 shadow-sm"><CardContent className="p-4 flex items-center gap-3"><CheckCircle2 className="w-5 h-5 text-blue-600" /><p className="text-sm font-medium text-blue-800">No code annotations found</p></CardContent></Card>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2 mb-2 flex-wrap">
                    {Object.entries(todoResults.by_tag).map(function(entry) {
                      return <Badge key={entry[0]} variant="secondary" className="text-[10px] rounded-full">{entry[0]}: {entry[1]}</Badge>;
                    })}
                  </div>
                  <Card className="bg-white border-border shadow-sm">
                    <ScrollArea className="h-[300px]">
                      {todoResults.findings.map(function(f, i) {
                        var tagColors = { TODO: "text-blue-600 bg-blue-50", FIXME: "text-orange-600 bg-orange-50", HACK: "text-red-600 bg-red-50", BUG: "text-red-700 bg-red-50", NOTE: "text-slate-600 bg-slate-50", WARN: "text-amber-600 bg-amber-50", DEPRECATED: "text-purple-600 bg-purple-50", XXX: "text-pink-600 bg-pink-50" };
                        return (
                          <div key={i} className="flex items-start gap-3 p-3 border-b border-border/50 last:border-0">
                            <span className={"text-[10px] font-bold px-2 py-0.5 rounded " + (tagColors[f.tag] || "text-slate-600 bg-slate-50")}>{f.tag}</span>
                            <div className="flex-1 min-w-0">
                              <p className="font-mono text-xs text-muted-foreground">{f.file}:{f.line}</p>
                              <p className="text-sm text-foreground mt-0.5">{f.message || f.context}</p>
                            </div>
                          </div>
                        );
                      })}
                    </ScrollArea>
                  </Card>
                </div>
              )}
            </div>
            {/* Test Coverage */}
            <div>
              <h3 className="font-heading font-semibold text-base mb-3 flex items-center gap-2"><Zap className="w-4 h-4 text-violet-500" /> Test File Detection</h3>
              {!testCoverage ? <div className="text-muted-foreground text-sm flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />Analyzing...</div> : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card className="bg-white border-border shadow-sm"><CardContent className="p-4 text-center"><p className="font-heading text-2xl font-bold text-foreground">{testCoverage.test_file_count}</p><p className="text-xs text-muted-foreground">Test Files</p></CardContent></Card>
                  <Card className="bg-white border-border shadow-sm"><CardContent className="p-4 text-center"><p className="font-heading text-2xl font-bold text-foreground">{testCoverage.source_file_count}</p><p className="text-xs text-muted-foreground">Source Files</p></CardContent></Card>
                  <Card className="bg-white border-border shadow-sm"><CardContent className="p-4 text-center"><p className={"font-heading text-2xl font-bold " + (testCoverage.test_ratio > 10 ? "text-emerald-600" : testCoverage.test_ratio > 0 ? "text-amber-600" : "text-red-500")}>{testCoverage.test_ratio}%</p><p className="text-xs text-muted-foreground">Test Ratio</p></CardContent></Card>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* DEPENDENCIES */}
        <TabsContent value="dependencies" className="animate-fade-in">
          {!dependencies ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading...</div>
          ) : dependencies.total_count === 0 ? (
            <Card className="bg-white border-border shadow-sm"><CardContent className="py-16 text-center"><Package className="w-10 h-10 text-muted-foreground mx-auto mb-3" /><p className="text-muted-foreground text-sm">No dependencies found.</p></CardContent></Card>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <p className="text-sm text-muted-foreground"><span className="font-heading font-bold text-foreground text-lg">{dependencies.total_count}</span> dependencies</p>
                {dependencies.sources && dependencies.sources.map(function(src, i) { return <Badge key={i} variant="secondary" className="text-[10px] font-mono rounded-full">{src.file} ({src.count})</Badge>; })}
              </div>
              <Card className="bg-white border-border shadow-sm">
                <ScrollArea className="h-[500px]">
                  <table className="w-full" data-testid="dependencies-table">
                    <thead><tr className="border-b border-border text-xs text-muted-foreground"><th className="text-left p-3 font-medium">Package</th><th className="text-left p-3 font-medium">Version</th><th className="text-left p-3 font-medium">Type</th><th className="text-left p-3 font-medium">Source</th></tr></thead>
                    <tbody>
                      {dependencies.dependencies.map(function(dep, i) {
                        return (
                          <tr key={i} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                            <td className="p-3 font-mono text-sm text-foreground">{dep.name}</td>
                            <td className="p-3 font-mono text-xs text-muted-foreground">{dep.version}</td>
                            <td className="p-3"><Badge variant="secondary" className="text-[10px] rounded-full">{dep.type}</Badge></td>
                            <td className="p-3 font-mono text-xs text-muted-foreground">{dep.source}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </ScrollArea>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* SEARCH */}
        <TabsContent value="search" className="animate-fade-in">
          <Card className="bg-white border-border shadow-sm mb-4">
            <CardContent className="p-4">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input data-testid="code-search-input" placeholder="Search across all files..." value={searchQuery} onChange={function(e) { setSearchQuery(e.target.value); }}
                    onKeyDown={function(e) { if (e.key === "Enter") handleSearch(); }} className="pl-9 bg-white shadow-sm" />
                </div>
                <Button onClick={handleSearch} disabled={searchLoading} data-testid="code-search-btn" className="bg-[hsl(221,83%,53%)] hover:bg-[hsl(221,83%,46%)] text-white shadow-sm">
                  {searchLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                </Button>
              </div>
            </CardContent>
          </Card>
          {searchResults && (
            <div>
              <p className="text-sm text-muted-foreground mb-3">
                <span className="font-bold text-foreground">{searchResults.total}</span> result{searchResults.total !== 1 ? "s" : ""} for "<span className="font-mono text-foreground">{searchResults.query}</span>"
                {searchResults.truncated && <span className="text-amber-600"> (truncated)</span>}
              </p>
              <Card className="bg-white border-border shadow-sm">
                <ScrollArea className="h-[500px]">
                  {searchResults.results.map(function(r, i) {
                    return (
                      <div key={i} className="p-3 border-b border-border/50 last:border-0 hover:bg-muted/30">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs text-[hsl(221,83%,53%)] font-medium">{r.file}</span>
                          <span className="text-[10px] text-muted-foreground">line {r.line}</span>
                          <Badge variant="secondary" className="text-[9px] rounded-full ml-auto">{r.language}</Badge>
                        </div>
                        <pre className="font-mono text-xs text-foreground/80 whitespace-pre-wrap break-all">{r.content}</pre>
                      </div>
                    );
                  })}
                </ScrollArea>
              </Card>
            </div>
          )}
          {!searchResults && (
            <div className="text-center py-16 text-muted-foreground text-sm">
              <Search className="w-10 h-10 mx-auto mb-3 text-muted-foreground/50" />
              <p>Enter a search query to find code across all workspace files.</p>
            </div>
          )}
        </TabsContent>

        {/* NOTES */}
        <TabsContent value="notes" className="animate-fade-in">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-heading font-semibold text-base">QA Findings & Notes</h3>
            <Button onClick={function() { setNoteDialogOpen(true); }} data-testid="add-note-btn" className="bg-[hsl(221,83%,53%)] hover:bg-[hsl(221,83%,46%)] text-white shadow-sm" size="sm">
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Add Finding
            </Button>
          </div>
          {notes.length === 0 ? (
            <Card className="bg-white border-border shadow-sm"><CardContent className="py-16 text-center"><StickyNote className="w-10 h-10 text-muted-foreground mx-auto mb-3" /><p className="text-muted-foreground text-sm">No findings yet. Start documenting QA observations.</p></CardContent></Card>
          ) : (
            <div className="space-y-3" data-testid="notes-list">
              {notes.map(function(note) {
                var catIcons = { bug: Bug, security: Lock, performance: Zap, ui: Eye, general: MessageSquare };
                var CatIcon = catIcons[note.category] || MessageSquare;
                var statusColors = { open: "bg-blue-50 text-blue-700 border-blue-200", in_progress: "bg-amber-50 text-amber-700 border-amber-200", resolved: "bg-emerald-50 text-emerald-700 border-emerald-200", wont_fix: "bg-slate-50 text-slate-600 border-slate-200" };
                return (
                  <Card key={note.id} className="bg-white border-border shadow-sm" data-testid={"note-card-" + note.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0 mt-0.5"><CatIcon className="w-4 h-4 text-muted-foreground" /></div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-heading font-semibold text-sm text-foreground">{note.title}</h4>
                            <SeverityBadge severity={note.severity} />
                            <span className={"inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border " + (statusColors[note.status] || statusColors.open)}>{note.status.replace("_", " ")}</span>
                          </div>
                          {note.content && <p className="text-sm text-muted-foreground mt-1">{note.content}</p>}
                          {note.file_path && <p className="font-mono text-xs text-muted-foreground mt-1">{note.file_path}{note.line_number ? ":" + note.line_number : ""}</p>}
                          <div className="flex items-center gap-2 mt-2">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild><Button variant="ghost" size="sm" className="h-7 text-xs" data-testid={"note-status-" + note.id}><Pencil className="w-3 h-3 mr-1" />Status</Button></DropdownMenuTrigger>
                              <DropdownMenuContent className="bg-white border-border shadow-lg">
                                {["open", "in_progress", "resolved", "wont_fix"].map(function(s) { return <DropdownMenuItem key={s} onClick={function() { handleUpdateNoteStatus(note.id, s); }}>{s.replace("_", " ")}</DropdownMenuItem>; })}
                              </DropdownMenuContent>
                            </DropdownMenu>
                            <Button variant="ghost" size="sm" className="h-7 text-xs text-destructive" onClick={function() { handleDeleteNote(note.id); }} data-testid={"delete-note-" + note.id}><Trash2 className="w-3 h-3 mr-1" />Delete</Button>
                            <span className="ml-auto text-[10px] text-muted-foreground">{note.created_at ? new Date(note.created_at).toLocaleString() : ""}</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* ACTIVITY */}
        <TabsContent value="activity" className="animate-fade-in">
          {activities.length === 0 ? (
            <Card className="bg-white border-border shadow-sm"><CardContent className="py-16 text-center"><Activity className="w-10 h-10 text-muted-foreground mx-auto mb-3" /><p className="text-muted-foreground text-sm">No activity yet</p></CardContent></Card>
          ) : (
            <Card className="bg-white border-border shadow-sm">
              <ScrollArea className="h-[500px]">
                <div className="p-4 space-y-0" data-testid="activity-list">
                  {activities.slice().reverse().map(function(act, i) {
                    var Icon = actionIcons[act.action] || Activity;
                    return (
                      <div key={i} className="flex items-start gap-3 py-3 border-b border-border/40 last:border-0" data-testid={"activity-item-" + i}>
                        <div className="w-7 h-7 rounded-lg bg-muted flex items-center justify-center shrink-0 mt-0.5"><Icon className="w-3.5 h-3.5 text-muted-foreground" /></div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-foreground"><span className="font-mono text-xs font-medium text-[hsl(221,83%,53%)]">{act.action}</span></p>
                          <p className="text-xs text-muted-foreground mt-0.5 truncate">{act.details}</p>
                        </div>
                        <time className="text-[10px] font-mono text-muted-foreground shrink-0 mt-1">{new Date(act.timestamp).toLocaleString()}</time>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            </Card>
          )}
        </TabsContent>

        {/* REPORTS */}
        <TabsContent value="reports" className="animate-fade-in">
          {reports.length === 0 ? (
            <Card className="bg-white border-border shadow-sm"><CardContent className="py-16 text-center"><FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" /><p className="text-muted-foreground text-sm">No reports generated yet</p></CardContent></Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reports.map(function(report, i) {
                return (
                  <Card key={i} className="bg-white border-border shadow-sm" data-testid={"report-card-" + i}>
                    <CardContent className="p-4"><div className="flex items-center gap-2 mb-2"><FileText className="w-4 h-4 text-muted-foreground" /><h4 className="font-heading font-semibold text-sm text-foreground">{report.name}</h4></div><p className="font-mono text-xs text-muted-foreground">{report.filename}</p><p className="text-xs text-muted-foreground mt-1">{(report.size / 1024).toFixed(1)} KB</p></CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Clone Dialog */}
      <Dialog open={cloneDialogOpen} onOpenChange={setCloneDialogOpen}>
        <DialogContent className="sm:max-w-[480px] bg-white border-border" data-testid="clone-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">Connect Repository</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">Enter the Git repository URL to clone into this workspace.</p>
            <Input data-testid="clone-url-input" placeholder="https://github.com/user/repo.git" value={cloneUrl} onChange={function(e) { setCloneUrl(e.target.value); }} className="bg-white font-mono text-sm shadow-sm" />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={function() { setCloneDialogOpen(false); }}>Cancel</Button>
            <Button onClick={handleClone} disabled={cloning} data-testid="submit-clone-btn" className="bg-[hsl(221,83%,53%)] hover:bg-[hsl(221,83%,46%)] text-white">
              {cloning && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}Clone Repository
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Note Dialog */}
      <Dialog open={noteDialogOpen} onOpenChange={setNoteDialogOpen}>
        <DialogContent className="sm:max-w-[520px] bg-white border-border" data-testid="note-dialog">
          <DialogHeader><DialogTitle className="font-heading text-xl">New QA Finding</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Title</label>
              <Input data-testid="note-title-input" placeholder="Brief description of the finding" value={newNote.title} onChange={function(e) { setNewNote(Object.assign({}, newNote, { title: e.target.value })); }} className="bg-white shadow-sm" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Details</label>
              <Textarea data-testid="note-content-input" placeholder="Detailed description, steps to reproduce..." value={newNote.content} onChange={function(e) { setNewNote(Object.assign({}, newNote, { content: e.target.value })); }} className="bg-white shadow-sm resize-none h-24" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Severity</label>
                <Select value={newNote.severity} onValueChange={function(v) { setNewNote(Object.assign({}, newNote, { severity: v })); }}>
                  <SelectTrigger data-testid="note-severity-select" className="bg-white shadow-sm"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="info">Info</SelectItem><SelectItem value="low">Low</SelectItem><SelectItem value="medium">Medium</SelectItem><SelectItem value="high">High</SelectItem><SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Category</label>
                <Select value={newNote.category} onValueChange={function(v) { setNewNote(Object.assign({}, newNote, { category: v })); }}>
                  <SelectTrigger data-testid="note-category-select" className="bg-white shadow-sm"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-white">
                    <SelectItem value="general">General</SelectItem><SelectItem value="bug">Bug</SelectItem><SelectItem value="security">Security</SelectItem><SelectItem value="performance">Performance</SelectItem><SelectItem value="ui">UI/UX</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">File Path (optional)</label>
              <Input data-testid="note-filepath-input" placeholder="e.g. src/auth/login.js" value={newNote.file_path || ""} onChange={function(e) { setNewNote(Object.assign({}, newNote, { file_path: e.target.value })); }} className="bg-white shadow-sm font-mono text-sm" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={function() { setNoteDialogOpen(false); }}>Cancel</Button>
            <Button onClick={handleCreateNote} data-testid="submit-note-btn" className="bg-[hsl(221,83%,53%)] hover:bg-[hsl(221,83%,46%)] text-white">Create Finding</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
