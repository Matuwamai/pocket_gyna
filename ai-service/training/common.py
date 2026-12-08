"""Shared helpers for the offline research pipeline (Dataset B only)."""
from __future__ import annotations

import hashlib
import os
from pathlib import Path

import pandas as pd

FEATURES = [
    "Age",
    "Menstrual_Irregularity",
    "Chronic_Pain_Level",
    "Hormone_Level_Abnormality",
    "Infertility",
    "BMI",
]
TARGET = "Diagnosis"
ALLOWED_LABELS = {0, 1}
RANDOM_SEED = 42
TEST_SIZE = 0.2
CV_FOLDS = 5


class DatasetError(RuntimeError):
    """Raised with a clear message when the dataset is missing or invalid."""


def dataset_b_path(explicit: str | None = None) -> Path:
    return Path(explicit or os.environ.get("DATASET_B_PATH", "./data/structured_endometriosis_data.csv")).resolve()


def reports_dir() -> Path:
    path = Path(os.environ.get("REPORTS_DIR", "./reports")).resolve()
    path.mkdir(parents=True, exist_ok=True)
    return path


def models_dir() -> Path:
    path = Path(os.environ.get("MODELS_DIR", "./models")).resolve()
    path.mkdir(parents=True, exist_ok=True)
    return path


def fingerprint(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_dataset_b(path: Path) -> pd.DataFrame:
    """Load Dataset B only from a configurable local path; fail clearly if absent or invalid."""
    if not path.is_file():
        raise DatasetError(
            f"Dataset B not found at {path}. Place structured_endometriosis_data.csv there "
            "or set DATASET_B_PATH. (Datasets are never committed to Git.)"
        )
    df = pd.read_csv(path)
    missing = [c for c in FEATURES + [TARGET] if c not in df.columns]
    if missing:
        raise DatasetError(f"Dataset B is missing expected columns: {missing}")
    validate_labels(df)
    return df


def validate_labels(df: pd.DataFrame) -> None:
    """Reject unexpected target values. Labels are never silently coerced."""
    if df[TARGET].isna().any():
        raise DatasetError("Target column contains missing values; refusing to continue.")
    unexpected = set(df[TARGET].unique()) - ALLOWED_LABELS
    if unexpected:
        raise DatasetError(f"Unexpected target labels {sorted(unexpected)}; only 0 and 1 are allowed.")
