from app.utils.workspace_manager import log_activity, get_activity_log


def add_activity(project_id: int, action: str, details: str):
    log_activity(project_id, action, details)


def get_project_activity(project_id: int) -> list:
    return get_activity_log(project_id)
