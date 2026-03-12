from sqlalchemy import Column, Integer, String, DateTime, Text
from sqlalchemy.sql import func
from app.database import Base


class QANote(Base):
    __tablename__ = "qa_notes"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    project_id = Column(Integer, nullable=False, index=True)
    title = Column(String(255), nullable=False)
    content = Column(Text, nullable=True, default="")
    severity = Column(String(50), default="info")  # info, low, medium, high, critical
    category = Column(String(100), default="general")  # general, bug, security, performance, ui
    status = Column(String(50), default="open")  # open, in_progress, resolved, wont_fix
    file_path = Column(String(512), nullable=True)
    line_number = Column(Integer, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
