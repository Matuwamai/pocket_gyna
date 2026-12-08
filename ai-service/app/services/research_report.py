"""Loads the precomputed, versioned research report from disk (read-only)."""
import json
import os
from pathlib import Path

SUMMARY_FILE = "research_summary.json"


def reports_dir() -> Path:
    return Path(os.environ.get("REPORTS_DIR", "./reports")).resolve()


class ReportUnavailable(RuntimeError):
    pass


def load_summary() -> dict:
    path = reports_dir() / SUMMARY_FILE
    if not path.is_file():
        raise ReportUnavailable(f"Research report not found at {path}")
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise ReportUnavailable(f"Research report is not valid JSON: {exc}") from exc
