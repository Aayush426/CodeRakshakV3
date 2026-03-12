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

### Phase 1 - Core Workspace System
- Full backend with 16+ API endpoints across 4 route files
- PostgreSQL database with Project and QANote models (SQLAlchemy)
- Workspace manager utility (create, metadata, cleanup, activity logging)
- Language detector (15+ languages, 6 frontend frameworks, 7 backend frameworks)
- Dependency scanner (requirements.txt, package.json, pom.xml, go.mod, composer.json)
- Repository service (clone, pull, status via GitPython)

### Phase 2 - QA Tools & Light Theme (Current)
- **Light professional theme** - clean whites, soft grays, blue accents. Easier on eyes for long sessions
- **Code Statistics** - File type distribution, LOC breakdown, largest files analysis
- **Secret Scanner** - Detects hardcoded API keys, passwords, DB URLs, JWT tokens, private keys (13 pattern types)
- **TODO/FIXME Scanner** - Finds TODO, FIXME, HACK, BUG, XXX, NOTE, WARN, DEPRECATED annotations
- **Full-text Code Search** - Search across all workspace files with file/line context
- **Test Coverage Detection** - Identifies test files, calculates test-to-source ratio
- **QA Notes/Findings** - Full CRUD for QA findings with severity, category, status tracking, file references
- **9 workspace tabs**: Overview, Files, Code Stats, Security, Dependencies, Search, Notes, Activity, Reports
- **Sora + DM Sans + JetBrains Mono** font stack

## Test Results
- Backend: 96.2% pass rate (Phase 2)
- Frontend: 95% pass rate (Phase 2)
- All core workflows and QA tools functional end-to-end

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
