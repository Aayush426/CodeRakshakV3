import json
from pathlib import Path
from app.config import WORKSPACES_DIR


def get_workspace_path(project_id: int) -> Path:
    return Path(WORKSPACES_DIR) / f"project_{project_id}"


def scan_dependencies(project_id: int) -> dict:
    workspace = get_workspace_path(project_id)
    result = {"dependencies": [], "total_count": 0, "sources": []}

    # Check repo and uploads
    for source_dir in ["repo", "uploads"]:
        base = workspace / source_dir
        if not base.exists():
            continue

        # Python: requirements.txt
        req_file = base / "requirements.txt"
        if req_file.exists():
            deps = _parse_requirements_txt(req_file)
            result["dependencies"].extend(deps)
            result["sources"].append({"file": "requirements.txt", "type": "python", "count": len(deps)})

        # Python: pyproject.toml
        pyproject = base / "pyproject.toml"
        if pyproject.exists():
            deps = _parse_pyproject_toml(pyproject)
            result["dependencies"].extend(deps)
            result["sources"].append({"file": "pyproject.toml", "type": "python", "count": len(deps)})

        # JavaScript: package.json
        pkg_json = base / "package.json"
        if pkg_json.exists():
            deps = _parse_package_json(pkg_json)
            result["dependencies"].extend(deps)
            result["sources"].append({"file": "package.json", "type": "javascript", "count": len(deps)})

        # Java: pom.xml
        pom = base / "pom.xml"
        if pom.exists():
            deps = _parse_pom_xml(pom)
            result["dependencies"].extend(deps)
            result["sources"].append({"file": "pom.xml", "type": "java", "count": len(deps)})

        # Go: go.mod
        go_mod = base / "go.mod"
        if go_mod.exists():
            deps = _parse_go_mod(go_mod)
            result["dependencies"].extend(deps)
            result["sources"].append({"file": "go.mod", "type": "go", "count": len(deps)})

        # PHP: composer.json
        composer = base / "composer.json"
        if composer.exists():
            deps = _parse_composer_json(composer)
            result["dependencies"].extend(deps)
            result["sources"].append({"file": "composer.json", "type": "php", "count": len(deps)})

    result["total_count"] = len(result["dependencies"])
    return result


def _parse_requirements_txt(filepath: Path) -> list:
    deps = []
    try:
        for line in filepath.read_text().splitlines():
            line = line.strip()
            if not line or line.startswith("#") or line.startswith("-"):
                continue
            # Handle version specifiers
            name = line.split("==")[0].split(">=")[0].split("<=")[0].split("~=")[0].split("!=")[0].split(">")[0].split("<")[0].strip()
            version = line.replace(name, "").strip().lstrip("=<>!~")
            if name:
                deps.append({"name": name, "version": version or "unknown", "type": "python", "source": "requirements.txt"})
    except IOError:
        pass
    return deps


def _parse_pyproject_toml(filepath: Path) -> list:
    deps = []
    try:
        content = filepath.read_text()
        in_deps = False
        for line in content.splitlines():
            if "dependencies" in line and "=" in line:
                in_deps = True
                continue
            if in_deps:
                if line.strip().startswith("]"):
                    in_deps = False
                    continue
                line = line.strip().strip('"').strip("'").strip(",")
                if line:
                    name = line.split(">=")[0].split("==")[0].split("<")[0].strip()
                    if name:
                        deps.append({"name": name, "version": "specified", "type": "python", "source": "pyproject.toml"})
    except IOError:
        pass
    return deps


def _parse_package_json(filepath: Path) -> list:
    deps = []
    try:
        with open(filepath) as f:
            data = json.load(f)
        for section in ["dependencies", "devDependencies"]:
            for name, version in data.get(section, {}).items():
                deps.append({
                    "name": name,
                    "version": version,
                    "type": "javascript",
                    "source": "package.json",
                    "dev": section == "devDependencies",
                })
    except (json.JSONDecodeError, IOError):
        pass
    return deps


def _parse_pom_xml(filepath: Path) -> list:
    deps = []
    try:
        content = filepath.read_text()
        import re
        pattern = r"<dependency>\s*<groupId>(.*?)</groupId>\s*<artifactId>(.*?)</artifactId>"
        matches = re.findall(pattern, content, re.DOTALL)
        for group_id, artifact_id in matches:
            deps.append({"name": f"{group_id}:{artifact_id}", "version": "specified", "type": "java", "source": "pom.xml"})
    except IOError:
        pass
    return deps


def _parse_go_mod(filepath: Path) -> list:
    deps = []
    try:
        in_require = False
        for line in filepath.read_text().splitlines():
            if line.strip().startswith("require"):
                in_require = True
                if "(" not in line:
                    parts = line.split()
                    if len(parts) >= 3:
                        deps.append({"name": parts[1], "version": parts[2], "type": "go", "source": "go.mod"})
                    in_require = False
                continue
            if in_require:
                if line.strip() == ")":
                    in_require = False
                    continue
                parts = line.strip().split()
                if len(parts) >= 2:
                    deps.append({"name": parts[0], "version": parts[1], "type": "go", "source": "go.mod"})
    except IOError:
        pass
    return deps


def _parse_composer_json(filepath: Path) -> list:
    deps = []
    try:
        with open(filepath) as f:
            data = json.load(f)
        for section in ["require", "require-dev"]:
            for name, version in data.get(section, {}).items():
                if name != "php":
                    deps.append({"name": name, "version": version, "type": "php", "source": "composer.json"})
    except (json.JSONDecodeError, IOError):
        pass
    return deps
