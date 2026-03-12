# CodeRakshak - Workspace Management System PRD

## Original Problem Statement
Build a complete Workspace Management Module for a QA and Security SaaS platform named **CodeRakshak**. The workspace system manages project code environments including repositories, uploaded files, scans, reports, metadata, and workspace activity.

## Architecture
- **Backend**: FastAPI + PostgreSQL + SQLAlchemy
- **Frontend**: React + Tailwind CSS + shadcn/ui (dark theme)
- **File System**: Workspace directories at `/app/backend/workspaces/project_<id>/`
- **Git**: GitPython for real repository cloning/pulling

## User Personas
- Software Developers - creating and managing project workspaces
- QA Engineers - reviewing code quality and dependency reports
- Security Analysts - scanning code for vulnerabilities
- DevOps Teams - monitoring project health and workspace status

## Core Requirements (Static)
1. Project CRUD with automatic workspace creation
2. Git repository management (clone/pull/status)
3. Language & framework detection
4. Dependency analysis
5. File upload (zip extraction)
6. Workspace file explorer
7. Activity logging
8. Report storage & retrieval
9. Workspace cleanup
10. Dashboard API (overview)

## What's Been Implemented (March 12, 2026)
- Full backend with 16 API endpoints across 3 route files
- PostgreSQL database with Project model (SQLAlchemy)
- Workspace manager utility (create, metadata, cleanup, activity logging)
- Language detector (15+ languages, 6 frontend frameworks, 7 backend frameworks)
- Dependency scanner (requirements.txt, package.json, pom.xml, go.mod, composer.json)
- Repository service (clone, pull, status via GitPython)
- React frontend with dark "Cyber-Security" theme
- Dashboard page with project cards, search, create dialog
- Workspace page with 5 tabs: Overview, Files, Dependencies, Activity, Reports
- File explorer with iterative tree rendering + file content viewer
- Health score visualization (SVG ring)
- Calendar widget, dropdown menus, toast notifications

## Test Results
- Backend: 94.1% pass rate (16/17 tests)
- Frontend: 85% pass rate
- All core workflows functional end-to-end

## Prioritized Backlog
### P0 (Critical - Next)
- None (core features complete)

### P1 (Important)
- Real security scanning integration (Bandit, SonarQube)
- Background job processing (Celery + Redis)
- Authentication & user management
- Code quality analysis

### P2 (Nice to Have)
- Syntax-highlighted file viewer
- Real-time workspace status updates (WebSockets)
- Project collaboration / multi-user
- CI/CD integration
- Export reports as PDF

## Next Tasks
1. Add authentication (JWT or OAuth)
2. Integrate Bandit for Python security scanning
3. Add Celery background workers for async operations
4. Implement real health score calculation based on scan results
5. Add syntax highlighting to file explorer
