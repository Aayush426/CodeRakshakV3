import json
from pathlib import Path


LANGUAGE_INDICATORS = {
    "Python": ["requirements.txt", "pyproject.toml", "setup.py", "Pipfile"],
    "JavaScript": ["package.json"],
    "TypeScript": ["tsconfig.json"],
    "Java": ["pom.xml", "build.gradle"],
    "Go": ["go.mod"],
    "PHP": ["composer.json"],
    "Ruby": ["Gemfile"],
    "Rust": ["Cargo.toml"],
    "C#": [".csproj"],
    "C++": ["CMakeLists.txt"],
    "Kotlin": ["build.gradle.kts"],
    "Swift": ["Package.swift"],
}

FRONTEND_INDICATORS = {
    "React": {"file": "package.json", "dependency": "react"},
    "Angular": {"file": "angular.json"},
    "Vue": {"file": "vue.config.js"},
    "Next.js": {"file": "next.config.js"},
    "Nuxt": {"file": "nuxt.config.js"},
    "Svelte": {"file": "svelte.config.js"},
}

BACKEND_INDICATORS = {
    "Django": {"file": "manage.py"},
    "Flask": {"file": "app.py", "import": "flask"},
    "Spring": {"file": "pom.xml", "dependency": "spring"},
    "Express": {"file": "package.json", "dependency": "express"},
    "FastAPI": {"import": "fastapi"},
    "Rails": {"file": "Gemfile", "dependency": "rails"},
    "Laravel": {"file": "composer.json", "dependency": "laravel"},
}


def _check_package_json_dependency(base_path: Path, dep_name: str) -> bool:
    pkg_json = base_path / "package.json"
    if not pkg_json.exists():
        return False
    try:
        with open(pkg_json, "r") as f:
            data = json.load(f)
        deps = data.get("dependencies", {})
        dev_deps = data.get("devDependencies", {})
        return dep_name in deps or dep_name in dev_deps
    except (json.JSONDecodeError, IOError):
        return False


def _check_pom_dependency(base_path: Path, dep_name: str) -> bool:
    pom = base_path / "pom.xml"
    if not pom.exists():
        return False
    try:
        content = pom.read_text()
        return dep_name in content
    except IOError:
        return False


def _check_import_in_files(base_path: Path, import_name: str) -> bool:
    for py_file in base_path.rglob("*.py"):
        try:
            content = py_file.read_text(errors="ignore")
            if f"import {import_name}" in content or f"from {import_name}" in content:
                return True
        except IOError:
            continue
    return False


def detect_languages(base_path: str) -> dict:
    base = Path(base_path)
    result = {
        "languages": [],
        "frontend_stack": None,
        "backend_stack": None,
    }

    if not base.exists():
        return result

    # Detect languages
    for lang, indicators in LANGUAGE_INDICATORS.items():
        for indicator in indicators:
            if indicator.startswith("."):
                # Search for files with this extension
                if list(base.rglob(f"*{indicator}")):
                    result["languages"].append(lang)
                    break
            else:
                if (base / indicator).exists():
                    result["languages"].append(lang)
                    break

    # Detect frontend
    for framework, checks in FRONTEND_INDICATORS.items():
        file_check = checks.get("file")
        dep_check = checks.get("dependency")

        if file_check and not (base / file_check).exists():
            continue

        if dep_check:
            if _check_package_json_dependency(base, dep_check):
                result["frontend_stack"] = framework
                break
        else:
            result["frontend_stack"] = framework
            break

    # Detect backend
    for framework, checks in BACKEND_INDICATORS.items():
        file_check = checks.get("file")
        dep_check = checks.get("dependency")
        import_check = checks.get("import")

        if file_check and not (base / file_check).exists():
            if not import_check:
                continue

        if dep_check:
            if file_check == "package.json" and _check_package_json_dependency(base, dep_check):
                result["backend_stack"] = framework
                break
            elif file_check == "pom.xml" and _check_pom_dependency(base, dep_check):
                result["backend_stack"] = framework
                break
            elif file_check == "composer.json":
                composer = base / "composer.json"
                if composer.exists():
                    try:
                        data = json.load(open(composer))
                        if dep_check in str(data.get("require", {})):
                            result["backend_stack"] = framework
                            break
                    except (json.JSONDecodeError, IOError):
                        pass
            elif file_check == "Gemfile":
                gemfile = base / "Gemfile"
                if gemfile.exists():
                    try:
                        content = gemfile.read_text()
                        if dep_check in content:
                            result["backend_stack"] = framework
                            break
                    except IOError:
                        pass
        elif import_check:
            if _check_import_in_files(base, import_check):
                result["backend_stack"] = framework
                break
        else:
            result["backend_stack"] = framework
            break

    # Set primary language
    result["primary_language"] = result["languages"][0] if result["languages"] else None

    return result
