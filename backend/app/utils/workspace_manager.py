import os
import json
import shutil
from pathlib import Path
from datetime import datetime, timezone
from app.config import WORKSPACES_DIR


def get_workspace_path(project_id: int) -> Path:
    return Path(WORKSPACES_DIR) / f"project_{project_id}"


def create_workspace(project_id: int) -> dict:
    workspace = get_workspace_path(project_id)
    dirs = ["repo", "uploads", "scans", "reports"]

    for d in dirs:
        (workspace / d).mkdir(parents=True, exist_ok=True)

    metadata = {
        "project_id": project_id,
        "language": None,
        "framework": None,
        "frontend_stack": None,
        "backend_stack": None,
        "repository_connected": False,
        "last_scan": None,
        "workspace_health": 100,
    }
    save_workspace_metadata(project_id, metadata)

    activity_log = workspace / "activity.log"
    if not activity_log.exists():
        activity_log.touch()

    log_activity(project_id, "project_created", f"Workspace created for project {project_id}")

    return {
        "workspace_path": str(workspace),
        "repo_path": str(workspace / "repo"),
        "uploads_path": str(workspace / "uploads"),
        "scans_path": str(workspace / "scans"),
        "reports_path": str(workspace / "reports"),
    }


def load_workspace_metadata(project_id: int) -> dict:
    metadata_path = get_workspace_path(project_id) / "metadata.json"
    if metadata_path.exists():
        with open(metadata_path, "r") as f:
            return json.load(f)
    return {}


def save_workspace_metadata(project_id: int, metadata: dict):
    metadata_path = get_workspace_path(project_id) / "metadata.json"
    metadata_path.parent.mkdir(parents=True, exist_ok=True)
    with open(metadata_path, "w") as f:
        json.dump(metadata, f, indent=2, default=str)


def update_workspace_metadata(project_id: int, key: str, value):
    metadata = load_workspace_metadata(project_id)
    metadata[key] = value
    save_workspace_metadata(project_id, metadata)


def log_activity(project_id: int, action: str, details: str):
    workspace = get_workspace_path(project_id)
    activity_file = workspace / "activity.log"
    workspace.mkdir(parents=True, exist_ok=True)
    timestamp = datetime.now(timezone.utc).isoformat()
    line = f"{timestamp} | {action} | {details}\n"
    with open(activity_file, "a") as f:
        f.write(line)


def get_activity_log(project_id: int) -> list:
    activity_file = get_workspace_path(project_id) / "activity.log"
    if not activity_file.exists():
        return []
    entries = []
    with open(activity_file, "r") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            parts = line.split(" | ", 2)
            if len(parts) == 3:
                entries.append({
                    "timestamp": parts[0],
                    "action": parts[1],
                    "details": parts[2],
                })
    return entries


def get_directory_tree(base_path: str, prefix: str = "") -> list:
    tree = []
    base = Path(base_path)
    if not base.exists():
        return tree
    try:
        items = sorted(base.iterdir(), key=lambda x: (not x.is_dir(), x.name.lower()))
    except PermissionError:
        return tree

    for item in items:
        if item.name.startswith("."):
            continue
        rel_path = f"{prefix}/{item.name}" if prefix else item.name
        node = {
            "name": item.name,
            "path": rel_path,
            "type": "directory" if item.is_dir() else "file",
        }
        if item.is_dir():
            node["children"] = get_directory_tree(str(item), rel_path)
        else:
            node["size"] = item.stat().st_size
        tree.append(node)
    return tree


def count_files(base_path: str) -> int:
    base = Path(base_path)
    if not base.exists():
        return 0
    count = 0
    for item in base.rglob("*"):
        if item.is_file() and not item.name.startswith("."):
            count += 1
    return count


def cleanup_workspace(project_id: int, clear_scans: bool, clear_reports: bool, reset_workspace: bool) -> dict:
    workspace = get_workspace_path(project_id)
    cleaned = []

    if clear_scans:
        scans_dir = workspace / "scans"
        if scans_dir.exists():
            shutil.rmtree(scans_dir)
            scans_dir.mkdir()
            cleaned.append("scans")

    if clear_reports:
        reports_dir = workspace / "reports"
        if reports_dir.exists():
            shutil.rmtree(reports_dir)
            reports_dir.mkdir()
            cleaned.append("reports")

    if reset_workspace:
        for d in ["repo", "uploads", "scans", "reports"]:
            target = workspace / d
            if target.exists():
                shutil.rmtree(target)
            target.mkdir(parents=True)
        metadata = {
            "project_id": project_id,
            "language": None,
            "framework": None,
            "frontend_stack": None,
            "backend_stack": None,
            "repository_connected": False,
            "last_scan": None,
            "workspace_health": 100,
        }
        save_workspace_metadata(project_id, metadata)
        cleaned.append("full_reset")

    log_activity(project_id, "workspace_cleanup", f"Cleaned: {', '.join(cleaned)}")
    return {"cleaned": cleaned}


def delete_workspace(project_id: int):
    workspace = get_workspace_path(project_id)
    if workspace.exists():
        shutil.rmtree(workspace)
