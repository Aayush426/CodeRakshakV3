from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from app.database import get_db
from app.models.project import Project
from app.models.note import QANote
from app.services.qa_service import (
    get_code_stats, scan_todos, scan_secrets,
    search_code, detect_test_files,
)
from app.utils.workspace_manager import log_activity

router = APIRouter(prefix="/api/projects", tags=["qa"])


# ── Schemas ──
class NoteCreate(BaseModel):
    title: str
    content: Optional[str] = ""
    severity: Optional[str] = "info"
    category: Optional[str] = "general"
    file_path: Optional[str] = None
    line_number: Optional[int] = None


class NoteUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    severity: Optional[str] = None
    category: Optional[str] = None
    status: Optional[str] = None
    file_path: Optional[str] = None
    line_number: Optional[int] = None


class NoteResponse(BaseModel):
    id: int
    project_id: int
    title: str
    content: str
    severity: str
    category: str
    status: str
    file_path: Optional[str]
    line_number: Optional[int]
    created_at: Optional[str]
    updated_at: Optional[str]


def _check_project(project_id, db):
    project = db.query(Project).filter(Project.id == project_id).first()
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    return project


# ── Code Stats ──
@router.get("/{project_id}/code-stats")
def code_stats(project_id: int, db: Session = Depends(get_db)):
    _check_project(project_id, db)
    return get_code_stats(project_id)


# ── TODO / FIXME Scanner ──
@router.get("/{project_id}/todo-scan")
def todo_scan(project_id: int, db: Session = Depends(get_db)):
    _check_project(project_id, db)
    result = scan_todos(project_id)
    log_activity(project_id, "todo_scan", f"Found {result['total']} annotations")
    return result


# ── Secret Scanner ──
@router.get("/{project_id}/secret-scan")
def secret_scan(project_id: int, db: Session = Depends(get_db)):
    _check_project(project_id, db)
    result = scan_secrets(project_id)
    log_activity(project_id, "secret_scan", f"Found {result['total']} potential secrets")
    return result


# ── Code Search ──
@router.get("/{project_id}/search")
def code_search(project_id: int, q: str = Query(..., min_length=2), db: Session = Depends(get_db)):
    _check_project(project_id, db)
    return search_code(project_id, q)


# ── Test Coverage Detection ──
@router.get("/{project_id}/test-coverage")
def test_coverage(project_id: int, db: Session = Depends(get_db)):
    _check_project(project_id, db)
    return detect_test_files(project_id)


# ── QA Notes CRUD ──
@router.get("/{project_id}/notes")
def list_notes(project_id: int, db: Session = Depends(get_db)):
    _check_project(project_id, db)
    notes = db.query(QANote).filter(QANote.project_id == project_id).order_by(QANote.created_at.desc()).all()
    return {
        "notes": [
            {
                "id": n.id,
                "project_id": n.project_id,
                "title": n.title,
                "content": n.content or "",
                "severity": n.severity,
                "category": n.category,
                "status": n.status,
                "file_path": n.file_path,
                "line_number": n.line_number,
                "created_at": n.created_at.isoformat() if n.created_at else None,
                "updated_at": n.updated_at.isoformat() if n.updated_at else None,
            }
            for n in notes
        ],
        "total": len(notes),
    }


@router.post("/{project_id}/notes")
def create_note(project_id: int, note: NoteCreate, db: Session = Depends(get_db)):
    _check_project(project_id, db)
    qa_note = QANote(
        project_id=project_id,
        title=note.title,
        content=note.content or "",
        severity=note.severity or "info",
        category=note.category or "general",
        file_path=note.file_path,
        line_number=note.line_number,
    )
    db.add(qa_note)
    db.commit()
    db.refresh(qa_note)
    log_activity(project_id, "note_created", f"QA note: {note.title}")
    return {
        "id": qa_note.id,
        "project_id": qa_note.project_id,
        "title": qa_note.title,
        "content": qa_note.content,
        "severity": qa_note.severity,
        "category": qa_note.category,
        "status": qa_note.status,
        "file_path": qa_note.file_path,
        "line_number": qa_note.line_number,
        "created_at": qa_note.created_at.isoformat() if qa_note.created_at else None,
        "updated_at": qa_note.updated_at.isoformat() if qa_note.updated_at else None,
    }


@router.put("/{project_id}/notes/{note_id}")
def update_note(project_id: int, note_id: int, update: NoteUpdate, db: Session = Depends(get_db)):
    _check_project(project_id, db)
    qa_note = db.query(QANote).filter(QANote.id == note_id, QANote.project_id == project_id).first()
    if not qa_note:
        raise HTTPException(status_code=404, detail="Note not found")
    for key, value in update.model_dump(exclude_unset=True).items():
        setattr(qa_note, key, value)
    db.commit()
    db.refresh(qa_note)
    return {
        "id": qa_note.id,
        "project_id": qa_note.project_id,
        "title": qa_note.title,
        "content": qa_note.content,
        "severity": qa_note.severity,
        "category": qa_note.category,
        "status": qa_note.status,
        "file_path": qa_note.file_path,
        "line_number": qa_note.line_number,
        "created_at": qa_note.created_at.isoformat() if qa_note.created_at else None,
        "updated_at": qa_note.updated_at.isoformat() if qa_note.updated_at else None,
    }


@router.delete("/{project_id}/notes/{note_id}")
def delete_note(project_id: int, note_id: int, db: Session = Depends(get_db)):
    _check_project(project_id, db)
    qa_note = db.query(QANote).filter(QANote.id == note_id, QANote.project_id == project_id).first()
    if not qa_note:
        raise HTTPException(status_code=404, detail="Note not found")
    db.delete(qa_note)
    db.commit()
    return {"status": "success", "message": "Note deleted"}
