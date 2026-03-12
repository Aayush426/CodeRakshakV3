import os
import re
import json
from pathlib import Path
from collections import Counter, defaultdict
from app.config import WORKSPACES_DIR


EXTENSION_LANG_MAP = {
    ".py": "Python", ".js": "JavaScript", ".ts": "TypeScript", ".tsx": "TypeScript",
    ".jsx": "JavaScript", ".java": "Java", ".go": "Go", ".rs": "Rust",
    ".rb": "Ruby", ".php": "PHP", ".html": "HTML", ".css": "CSS",
    ".scss": "SCSS", ".json": "JSON", ".xml": "XML", ".yaml": "YAML",
    ".yml": "YAML", ".md": "Markdown", ".sh": "Shell", ".sql": "SQL",
    ".c": "C", ".cpp": "C++", ".h": "C/C++ Header", ".cs": "C#",
    ".swift": "Swift", ".kt": "Kotlin", ".toml": "TOML", ".cfg": "Config",
    ".ini": "Config", ".env": "Environment", ".txt": "Text",
    ".gradle": "Gradle", ".vue": "Vue", ".svelte": "Svelte",
}

SECRET_PATTERNS = [
    {"name": "AWS Access Key", "pattern": r"(?:AKIA|ASIA)[A-Z0-9]{16}", "severity": "critical"},
    {"name": "AWS Secret Key", "pattern": r"(?:aws_secret_access_key|aws_secret)\s*[=:]\s*['\"]?[A-Za-z0-9/+=]{40}", "severity": "critical"},
    {"name": "Generic API Key", "pattern": r"(?:api[_-]?key|apikey)\s*[=:]\s*['\"]?[A-Za-z0-9_\-]{20,}", "severity": "high"},
    {"name": "Generic Secret", "pattern": r"(?:secret|SECRET)\s*[=:]\s*['\"]?[A-Za-z0-9_\-]{16,}", "severity": "high"},
    {"name": "Private Key", "pattern": r"-----BEGIN (?:RSA |EC |DSA )?PRIVATE KEY-----", "severity": "critical"},
    {"name": "Password in Code", "pattern": r"(?:password|passwd|pwd)\s*[=:]\s*['\"][^'\"]{8,}['\"]", "severity": "high"},
    {"name": "Database URL", "pattern": r"(?:postgres|mysql|mongodb)://[^\s'\"]+:[^\s'\"]+@", "severity": "critical"},
    {"name": "JWT Token", "pattern": r"eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}", "severity": "medium"},
    {"name": "GitHub Token", "pattern": r"(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9_]{36,}", "severity": "critical"},
    {"name": "Slack Token", "pattern": r"xox[baprs]-[A-Za-z0-9-]+", "severity": "high"},
    {"name": "Hardcoded IP", "pattern": r"\b(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\.(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\.(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\.(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)\b", "severity": "low"},
    {"name": "Bearer Token", "pattern": r"[Bb]earer\s+[A-Za-z0-9_\-.]{20,}", "severity": "medium"},
]

TODO_PATTERNS = [
    {"tag": "TODO", "pattern": r"(?:#|//|/\*|\*|<!--)\s*TODO\b[:\s]*(.*)", "priority": "medium"},
    {"tag": "FIXME", "pattern": r"(?:#|//|/\*|\*|<!--)\s*FIXME\b[:\s]*(.*)", "priority": "high"},
    {"tag": "HACK", "pattern": r"(?:#|//|/\*|\*|<!--)\s*HACK\b[:\s]*(.*)", "priority": "high"},
    {"tag": "BUG", "pattern": r"(?:#|//|/\*|\*|<!--)\s*BUG\b[:\s]*(.*)", "priority": "critical"},
    {"tag": "XXX", "pattern": r"(?:#|//|/\*|\*|<!--)\s*XXX\b[:\s]*(.*)", "priority": "medium"},
    {"tag": "NOTE", "pattern": r"(?:#|//|/\*|\*|<!--)\s*NOTE\b[:\s]*(.*)", "priority": "low"},
    {"tag": "WARN", "pattern": r"(?:#|//|/\*|\*|<!--)\s*WARN(?:ING)?\b[:\s]*(.*)", "priority": "medium"},
    {"tag": "DEPRECATED", "pattern": r"(?:#|//|/\*|\*|<!--)\s*DEPRECATED\b[:\s]*(.*)", "priority": "medium"},
]

BINARY_EXTENSIONS = {
    ".png", ".jpg", ".jpeg", ".gif", ".ico", ".svg", ".bmp", ".webp",
    ".woff", ".woff2", ".ttf", ".eot", ".otf",
    ".zip", ".tar", ".gz", ".rar", ".7z",
    ".pdf", ".doc", ".docx", ".xls", ".xlsx",
    ".exe", ".dll", ".so", ".dylib", ".o", ".class", ".jar",
    ".mp3", ".mp4", ".wav", ".avi", ".mov",
    ".pyc", ".pyo", ".lock",
}

SKIP_DIRS = {
    "node_modules", ".git", "__pycache__", ".venv", "venv", "dist",
    "build", ".next", ".nuxt", "target", "vendor", ".idea", ".vscode",
    "coverage", ".cache", "env", ".eggs",
}


def _get_source_paths(project_id):
    workspace = Path(WORKSPACES_DIR) / f"project_{project_id}"
    paths = []
    for source in ["repo", "uploads"]:
        p = workspace / source
        if p.exists():
            paths.append(p)
    return paths


def _iter_source_files(project_id):
    for base in _get_source_paths(project_id):
        for root_path, dirs, files in os.walk(base):
            dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
            for fname in files:
                fpath = Path(root_path) / fname
                ext = fpath.suffix.lower()
                if ext in BINARY_EXTENSIONS:
                    continue
                rel = str(fpath.relative_to(base))
                yield fpath, rel, ext


def get_code_stats(project_id):
    file_types = Counter()
    lang_lines = defaultdict(int)
    total_lines = 0
    total_files = 0
    total_size = 0
    largest_files = []

    for fpath, rel, ext in _iter_source_files(project_id):
        try:
            size = fpath.stat().st_size
            total_size += size
            total_files += 1
            lang = EXTENSION_LANG_MAP.get(ext, "Other")
            file_types[lang] += 1
            largest_files.append({"path": rel, "size": size, "language": lang})

            content = fpath.read_text(errors="ignore")
            lines = content.count("\n") + 1
            total_lines += lines
            lang_lines[lang] += lines
        except (IOError, OSError):
            continue

    largest_files.sort(key=lambda x: x["size"], reverse=True)

    return {
        "total_files": total_files,
        "total_lines": total_lines,
        "total_size_bytes": total_size,
        "total_size_readable": _human_size(total_size),
        "file_types": [{"language": k, "count": v} for k, v in file_types.most_common(20)],
        "lines_by_language": [{"language": k, "lines": v} for k, v in sorted(lang_lines.items(), key=lambda x: -x[1])],
        "largest_files": largest_files[:15],
    }


def scan_todos(project_id):
    findings = []
    for fpath, rel, ext in _iter_source_files(project_id):
        try:
            lines = fpath.read_text(errors="ignore").splitlines()
            for line_no, line in enumerate(lines, 1):
                for pat_info in TODO_PATTERNS:
                    match = re.search(pat_info["pattern"], line, re.IGNORECASE)
                    if match:
                        findings.append({
                            "tag": pat_info["tag"],
                            "priority": pat_info["priority"],
                            "message": match.group(1).strip() if match.group(1) else "",
                            "file": rel,
                            "line": line_no,
                            "context": line.strip()[:200],
                        })
        except (IOError, OSError):
            continue

    summary = Counter(f["tag"] for f in findings)
    priority_counts = Counter(f["priority"] for f in findings)

    return {
        "findings": findings,
        "total": len(findings),
        "by_tag": dict(summary),
        "by_priority": dict(priority_counts),
    }


def scan_secrets(project_id):
    findings = []
    for fpath, rel, ext in _iter_source_files(project_id):
        if ext in {".lock", ".min.js", ".min.css", ".map"}:
            continue
        try:
            content = fpath.read_text(errors="ignore")
            lines = content.splitlines()
            for line_no, line in enumerate(lines, 1):
                for pat_info in SECRET_PATTERNS:
                    if re.search(pat_info["pattern"], line):
                        redacted = line.strip()[:120]
                        findings.append({
                            "type": pat_info["name"],
                            "severity": pat_info["severity"],
                            "file": rel,
                            "line": line_no,
                            "context": redacted,
                        })
        except (IOError, OSError):
            continue

    severity_counts = Counter(f["severity"] for f in findings)

    return {
        "findings": findings,
        "total": len(findings),
        "by_severity": dict(severity_counts),
    }


def search_code(project_id, query, max_results=100):
    if not query or len(query) < 2:
        return {"results": [], "total": 0, "query": query}

    results = []
    pattern = re.compile(re.escape(query), re.IGNORECASE)

    for fpath, rel, ext in _iter_source_files(project_id):
        try:
            content = fpath.read_text(errors="ignore")
            lines = content.splitlines()
            for line_no, line in enumerate(lines, 1):
                if pattern.search(line):
                    results.append({
                        "file": rel,
                        "line": line_no,
                        "content": line.strip()[:300],
                        "language": EXTENSION_LANG_MAP.get(ext, "Other"),
                    })
                    if len(results) >= max_results:
                        return {"results": results, "total": len(results), "query": query, "truncated": True}
        except (IOError, OSError):
            continue

    return {"results": results, "total": len(results), "query": query, "truncated": False}


def detect_test_files(project_id):
    test_files = []
    source_files = []
    test_patterns = [
        r"test[_\.]", r"spec[_\.]", r"_test\.", r"\.test\.", r"\.spec\.",
        r"__tests__", r"tests/", r"test/",
    ]

    for fpath, rel, ext in _iter_source_files(project_id):
        is_test = any(re.search(p, rel, re.IGNORECASE) for p in test_patterns)
        if is_test:
            test_files.append({"path": rel, "language": EXTENSION_LANG_MAP.get(ext, "Other")})
        else:
            source_files.append(rel)

    total = len(test_files) + len(source_files)
    ratio = (len(test_files) / total * 100) if total > 0 else 0

    return {
        "test_files": test_files,
        "test_file_count": len(test_files),
        "source_file_count": len(source_files),
        "test_ratio": round(ratio, 1),
        "has_tests": len(test_files) > 0,
    }


def _human_size(size_bytes):
    for unit in ["B", "KB", "MB", "GB"]:
        if size_bytes < 1024:
            return f"{size_bytes:.1f} {unit}"
        size_bytes /= 1024
    return f"{size_bytes:.1f} TB"
