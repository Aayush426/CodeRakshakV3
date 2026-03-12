import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createProject } from "@/lib/api";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function CreateProjectDialog({ open, onOpenChange, onCreated }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("Project name is required");
      return;
    }
    setLoading(true);
    try {
      const res = await createProject({
        name: name.trim(),
        description: description.trim(),
        repo_url: repoUrl.trim(),
      });
      toast.success(`Project "${res.data.name}" created`);
      onCreated?.(res.data);
      onOpenChange(false);
      setName("");
      setDescription("");
      setRepoUrl("");
    } catch (err) {
      toast.error("Failed to create project");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] bg-card border-border" data-testid="create-project-dialog">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">New Project</DialogTitle>
          <DialogDescription>
            Create a workspace for your codebase. You can connect a repository later.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="project-name">Project Name</Label>
            <Input
              id="project-name"
              data-testid="project-name-input"
              placeholder="e.g. my-backend-api"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-background"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="project-desc">Description</Label>
            <Textarea
              id="project-desc"
              data-testid="project-description-input"
              placeholder="Brief description of the project..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="bg-background resize-none h-20"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="repo-url">Repository URL (optional)</Label>
            <Input
              id="repo-url"
              data-testid="project-repo-url-input"
              placeholder="https://github.com/user/repo.git"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              className="bg-background font-mono text-sm"
            />
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              data-testid="cancel-create-project"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              data-testid="submit-create-project"
              className="bg-[hsl(211,100%,50%)] hover:bg-[hsl(211,100%,45%)] text-white"
            >
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Create Project
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
