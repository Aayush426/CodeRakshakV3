from pydantic import BaseModel, ConfigDict
from typing import Optional
from datetime import datetime


class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = ""
    repo_url: Optional[str] = ""


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    repo_url: Optional[str] = None
    status: Optional[str] = None


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: Optional[str] = ""
    repo_url: Optional[str] = ""
    language: Optional[str] = None
    framework: Optional[str] = None
    frontend_stack: Optional[str] = None
    backend_stack: Optional[str] = None
    status: str
    repository_connected: bool
    workspace_health: int
    last_scan: Optional[datetime] = None
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


class CloneRequest(BaseModel):
    project_id: int
    repo_url: str


class PullRequest(BaseModel):
    project_id: int


class WorkspaceOverview(BaseModel):
    project_id: int
    project_name: str
    language: Optional[str] = None
    framework: Optional[str] = None
    frontend_stack: Optional[str] = None
    backend_stack: Optional[str] = None
    dependency_count: int = 0
    file_count: int = 0
    last_scan: Optional[str] = None
    workspace_health: int = 100
    repository_connected: bool = False


class CleanupRequest(BaseModel):
    clear_scans: bool = False
    clear_reports: bool = False
    reset_workspace: bool = False
