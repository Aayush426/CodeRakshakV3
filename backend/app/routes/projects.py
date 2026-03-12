from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectResponse
from app.utils.workspace_manager import create_workspace, delete_workspace, log_activity
import zipfile
import shutil
from pathlib import Path
from fastapi import UploadFile, File
from app.config import WORKSPACES_DIR
from app.utils.language_detector import detect_languages
from app.utils.workspace_manager import update_workspace_metadata
from app.services.dependency_service import scan_dependencies
from app.services.activity_service import get_project_activity

router = APIRouter(prefix="/api/projects", tags=["projects"])


@router.post("", response_model=ProjectResponse)
def create_project(project_data: ProjectCreate, db: Session = Depends(get_db)):
    project = Project(
        name=project_data.name,
        description=project_data.description or "",
        repo_url=project_data.repo_url or "",
    )
    db.add(project)
    db.commit()
    db.refresh(project)

    # Create workspace
    create_workspace(project.id)

    return project


@router.get("", response_model=List[ProjectResponse])
def list_projects(db: Session = Depends(get_db)):
    return db.query(Project).order_by(Project.created_at.desc()).all()


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(project_id: int, update: ProjectUpdate, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    for key, value in update.model_dump(exclude_unset=True).items():
        setattr(project, key, value)

    db.commit()
    db.refresh(project)
    log_activity(project_id, "project_updated", f"Project {project.name} updated")
    return project


@router.delete("/{project_id}")
def delete_project(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    delete_workspace(project_id)
    db.delete(project)
    db.commit()
    return {"status": "success", "message": f"Project {project.name} deleted"}


@router.post("/{project_id}/upload")
async def upload_files(project_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    uploads_path = Path(WORKSPACES_DIR) / f"project_{project_id}" / "uploads"
    uploads_path.mkdir(parents=True, exist_ok=True)

    file_path = uploads_path / file.filename
    content = await file.read()

    with open(file_path, "wb") as f:
        f.write(content)

    # If zip file, extract
    if file.filename.endswith(".zip"):
        try:
            with zipfile.ZipFile(str(file_path), "r") as zf:
                zf.extractall(str(uploads_path))
            file_path.unlink()  # Remove zip after extraction
            log_activity(project_id, "file_uploaded", f"Uploaded and extracted {file.filename}")
        except zipfile.BadZipFile:
            log_activity(project_id, "file_uploaded", f"Uploaded {file.filename} (not a valid zip)")
    else:
        log_activity(project_id, "file_uploaded", f"Uploaded {file.filename}")

    # Detect languages from uploads
    detection = detect_languages(str(uploads_path))
    if detection["primary_language"]:
        update_workspace_metadata(project_id, "language", detection["primary_language"])
        project.language = detection["primary_language"]
    if detection["frontend_stack"]:
        update_workspace_metadata(project_id, "frontend_stack", detection["frontend_stack"])
        project.frontend_stack = detection["frontend_stack"]
    if detection["backend_stack"]:
        update_workspace_metadata(project_id, "backend_stack", detection["backend_stack"])
        project.backend_stack = detection["backend_stack"]
    db.commit()

    return {"status": "success", "message": f"File {file.filename} uploaded successfully"}


@router.get("/{project_id}/dependencies")
def get_dependencies(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    return scan_dependencies(project_id)


@router.get("/{project_id}/reports")
def get_reports(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    import json
    reports_path = Path(WORKSPACES_DIR) / f"project_{project_id}" / "reports"
    reports = []
    if reports_path.exists():
        for report_file in reports_path.iterdir():
            if report_file.is_file() and report_file.suffix == ".json":
                try:
                    with open(report_file) as f:
                        data = json.load(f)
                    reports.append({
                        "name": report_file.stem,
                        "filename": report_file.name,
                        "data": data,
                        "size": report_file.stat().st_size,
                    })
                except (json.JSONDecodeError, IOError):
                    reports.append({
                        "name": report_file.stem,
                        "filename": report_file.name,
                        "data": None,
                        "size": report_file.stat().st_size,
                    })
    return {"reports": reports, "total": len(reports)}


@router.get("/{project_id}/activity")
def get_activity(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    activities = get_project_activity(project_id)
    return {"activities": activities, "total": len(activities)}
