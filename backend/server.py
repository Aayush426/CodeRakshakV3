from fastapi import FastAPI
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from app.database import engine, Base
from app.models.project import Project
from app.models.note import QANote
from app.routes.projects import router as projects_router
from app.routes.workspace import router as workspace_router
from app.routes.repos import router as repos_router
from app.routes.qa import router as qa_router

# Create tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="CodeRakshak API", version="2.0.0")

# Include routers
app.include_router(projects_router)
app.include_router(workspace_router)
app.include_router(repos_router)
app.include_router(qa_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.get("/api")
def root():
    return {"message": "CodeRakshak API", "version": "1.0.0"}


@app.get("/api/health")
def health_check():
    return {"status": "healthy"}
