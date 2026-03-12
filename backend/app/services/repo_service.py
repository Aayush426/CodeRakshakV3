import git
from pathlib import Path
from app.config import WORKSPACES_DIR
from app.utils.workspace_manager import log_activity, update_workspace_metadata
from app.utils.language_detector import detect_languages


def get_repo_path(project_id: int) -> Path:
    return Path(WORKSPACES_DIR) / f"project_{project_id}" / "repo"


def clone_repository(project_id: int, repo_url: str) -> dict:
    repo_path = get_repo_path(project_id)

    # Clear existing repo content
    if repo_path.exists():
        import shutil
        for item in repo_path.iterdir():
            if item.is_dir():
                shutil.rmtree(item)
            else:
                item.unlink()

    try:
        repo = git.Repo.clone_from(repo_url, str(repo_path))
        log_activity(project_id, "repository_cloned", f"Cloned from {repo_url}")
        update_workspace_metadata(project_id, "repository_connected", True)

        # Detect languages after clone
        detection = detect_languages(str(repo_path))
        if detection["primary_language"]:
            update_workspace_metadata(project_id, "language", detection["primary_language"])
        if detection["frontend_stack"]:
            update_workspace_metadata(project_id, "frontend_stack", detection["frontend_stack"])
        if detection["backend_stack"]:
            update_workspace_metadata(project_id, "backend_stack", detection["backend_stack"])

        return {
            "status": "success",
            "message": f"Repository cloned successfully",
            "branch": str(repo.active_branch),
            "commit": str(repo.head.commit.hexsha[:8]),
            "languages": detection,
        }
    except git.exc.GitCommandError as e:
        log_activity(project_id, "repository_clone_failed", str(e))
        raise Exception(f"Failed to clone repository: {e}")


def pull_repository(project_id: int) -> dict:
    repo_path = get_repo_path(project_id)
    if not (repo_path / ".git").exists():
        raise Exception("No repository found. Clone a repository first.")

    try:
        repo = git.Repo(str(repo_path))
        origin = repo.remotes.origin
        info = origin.pull()
        log_activity(project_id, "repository_pulled", "Pulled latest changes")

        # Re-detect languages
        detection = detect_languages(str(repo_path))
        if detection["primary_language"]:
            update_workspace_metadata(project_id, "language", detection["primary_language"])
        if detection["frontend_stack"]:
            update_workspace_metadata(project_id, "frontend_stack", detection["frontend_stack"])
        if detection["backend_stack"]:
            update_workspace_metadata(project_id, "backend_stack", detection["backend_stack"])

        return {
            "status": "success",
            "message": "Repository pulled successfully",
            "branch": str(repo.active_branch),
            "commit": str(repo.head.commit.hexsha[:8]),
        }
    except git.exc.GitCommandError as e:
        log_activity(project_id, "repository_pull_failed", str(e))
        raise Exception(f"Failed to pull repository: {e}")


def get_repository_status(project_id: int) -> dict:
    repo_path = get_repo_path(project_id)
    if not (repo_path / ".git").exists():
        return {
            "connected": False,
            "message": "No repository connected",
        }

    try:
        repo = git.Repo(str(repo_path))
        return {
            "connected": True,
            "branch": str(repo.active_branch),
            "commit": str(repo.head.commit.hexsha[:8]),
            "commit_message": repo.head.commit.message.strip(),
            "author": str(repo.head.commit.author),
            "is_dirty": repo.is_dirty(),
            "untracked_files": len(repo.untracked_files),
            "remote_url": next(repo.remotes.origin.urls, None) if repo.remotes else None,
        }
    except Exception as e:
        return {
            "connected": False,
            "message": str(e),
        }
