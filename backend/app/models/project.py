from sqlalchemy import Column, Integer, String, DateTime, Text, Boolean
from sqlalchemy.sql import func
from app.database import Base


class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    name = Column(String(255), nullable=False, index=True)
    description = Column(Text, nullable=True, default="")
    repo_url = Column(String(512), nullable=True, default="")
    language = Column(String(100), nullable=True)
    framework = Column(String(100), nullable=True)
    frontend_stack = Column(String(100), nullable=True)
    backend_stack = Column(String(100), nullable=True)
    status = Column(String(50), default="active")
    repository_connected = Column(Boolean, default=False)
    workspace_health = Column(Integer, default=100)
    last_scan = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
