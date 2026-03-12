from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import PlainTextResponse
from sqlalchemy.orm import Session
from pathlib import Path
from app.database import get_db
from app.models.project import Project
from app.config import WORKSPACES_DIR
from app.utils.workspace_manager import (
    get_directory_tree,
    count_files,
    load_workspace_metadata,
    cleanup_workspace,
    log_activity,
)
from app.schemas.project import WorkspaceOverview, CleanupRequest
from app.services.dependency_service import scan_dependencies

router = APIRouter(prefix="/api/workspace", tags=["workspace"])


@router.get("/{project_id}/files")
def get_workspace_files(project_id: int, source: str = "repo", db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    base_path = Path(WORKSPACES_DIR) / f"project_{project_id}" / source
    if not base_path.exists():
        return {"tree": [], "source": source}

    tree = get_directory_tree(str(base_path))
    return {"tree": tree, "source": source}


@router.get("/{project_id}/files/{file_path:path}")
def get_file_content(project_id: int, file_path: str, source: str = "repo", db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    full_path = Path(WORKSPACES_DIR) / f"project_{project_id}" / source / file_path

    # Security check - prevent path traversal
    workspace_root = Path(WORKSPACES_DIR) / f"project_{project_id}"
    try:
        full_path.resolve().relative_to(workspace_root.resolve())
    except ValueError:
        raise HTTPException(status_code=403, detail="Access denied")

    if not full_path.exists():
        raise HTTPException(status_code=404, detail="File not found")

    if full_path.is_dir():
        return {"type": "directory", "tree": get_directory_tree(str(full_path))}

    # Check if binary
    try:
        content = full_path.read_text(errors="replace")
        # Limit response size
        if len(content) > 500_000:
            content = content[:500_000] + "\n\n... [File truncated at 500KB] ..."
        return {
            "type": "file",
            "name": full_path.name,
            "path": file_path,
            "content": content,
            "size": full_path.stat().st_size,
            "extension": full_path.suffix,
        }
    except Exception:
        return {
            "type": "binary",
            "name": full_path.name,
            "path": file_path,
            "content": None,
            "size": full_path.stat().st_size,
            "extension": full_path.suffix,
        }


@router.get("/{project_id}/overview")
def get_workspace_overview(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    metadata = load_workspace_metadata(project_id)
    workspace_path = Path(WORKSPACES_DIR) / f"project_{project_id}"

    # Count files across repo and uploads
    repo_count = count_files(str(workspace_path / "repo"))
    upload_count = count_files(str(workspace_path / "uploads"))

    # Get dependency count
    deps = scan_dependencies(project_id)

    return {
        "project_id": project.id,
        "project_name": project.name,
        "description": project.description,
        "language": metadata.get("language") or project.language,
        "framework": metadata.get("framework") or project.framework,
        "frontend_stack": metadata.get("frontend_stack") or project.frontend_stack,
        "backend_stack": metadata.get("backend_stack") or project.backend_stack,
        "dependency_count": deps["total_count"],
        "file_count": repo_count + upload_count,
        "repo_file_count": repo_count,
        "upload_file_count": upload_count,
        "last_scan": str(metadata.get("last_scan")) if metadata.get("last_scan") else None,
        "workspace_health": metadata.get("workspace_health", 100),
        "repository_connected": metadata.get("repository_connected", False),
        "status": project.status,
        "created_at": project.created_at.isoformat() if project.created_at else None,
    }


@router.delete("/{project_id}/clean")
def clean_workspace(project_id: int, request: CleanupRequest, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    result = cleanup_workspace(
        project_id,
        clear_scans=request.clear_scans,
        clear_reports=request.clear_reports,
        reset_workspace=request.reset_workspace,
    )

    if request.reset_workspace:
        project.language = None
        project.framework = None
        project.frontend_stack = None
        project.backend_stack = None
        project.repository_connected = False
        project.workspace_health = 100
        db.commit()

    return {"status": "success", "cleaned": result["cleaned"]}
