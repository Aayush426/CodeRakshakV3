from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.project import Project
from app.schemas.project import CloneRequest, PullRequest
from app.services.repo_service import clone_repository, pull_repository, get_repository_status

router = APIRouter(prefix="/api/repos", tags=["repos"])


@router.post("/clone")
def clone_repo(request: CloneRequest, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == request.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    try:
        result = clone_repository(request.project_id, request.repo_url)

        # Update project in DB
        project.repo_url = request.repo_url
        project.repository_connected = True
        langs = result.get("languages", {})
        if langs.get("primary_language"):
            project.language = langs["primary_language"]
        if langs.get("frontend_stack"):
            project.frontend_stack = langs["frontend_stack"]
        if langs.get("backend_stack"):
            project.backend_stack = langs["backend_stack"]
        db.commit()

        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail={"status": "error", "message": str(e)})


@router.post("/pull")
def pull_repo(request: PullRequest, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == request.project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    try:
        result = pull_repository(request.project_id)
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail={"status": "error", "message": str(e)})


@router.get("/status/{project_id}")
def repo_status(project_id: int, db: Session = Depends(get_db)):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")

    return get_repository_status(project_id)
