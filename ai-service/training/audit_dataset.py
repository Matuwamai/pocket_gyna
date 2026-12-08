"""Step 1-3: audit Dataset B (and, in isolation, Dataset A). Writes JSON reports only.

Usage:
    python -m training.audit_dataset [--dataset-b PATH] [--dataset-a PATH]
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import pandas as pd

from training.common import FEATURES, TARGET, DatasetError, dataset_b_path, fingerprint, load_dataset_b, reports_dir


def audit_dataset_b(path: Path) -> dict:
    df = load_dataset_b(path)
    counts = df[TARGET].value_counts().sort_index()
    balance = (counts / len(df)).round(4)
    profile = {
        "reportSource": "TRAINING_PIPELINE",
        "dataset": path.name,
        "datasetFingerprint": fingerprint(path),
        "rows": int(len(df)),
        "columns": list(df.columns),
        "dtypes": {c: str(t) for c, t in df.dtypes.items()},
        "targetColumn": TARGET,
        "targetCounts": {str(int(k)): int(v) for k, v in counts.items()},
        "classBalance": {str(int(k)): float(v) for k, v in balance.items()},
        "majorityClassAccuracy": float(balance.max()),
        "missingValues": {c: int(n) for c, n in df.isna().sum().items()},
        "duplicateRows": int(df.duplicated().sum()),
        "ranges": {c: {"min": float(df[c].min()), "max": float(df[c].max())} for c in FEATURES},
        "ageRange": {"min": int(df["Age"].min()), "max": int(df["Age"].max())},
        "patientIdentifierPresent": any("patient" in c.lower() and "id" in c.lower() for c in df.columns),
        "patientIndependence": "UNVERIFIED",
    }
    return profile


def audit_dataset_a(path: Path) -> dict:
    """Isolated audit. Never trains, never merges, never guesses label meanings."""
    if not path.is_file():
        raise DatasetError(f"Dataset A not found at {path}")
    df = pd.read_csv(path)
    target = "Endometriosis_Risk"
    return {
        "reportSource": "TRAINING_PIPELINE",
        "dataset": path.name,
        "rows": int(len(df)),
        "columns": int(df.shape[1]),
        "labelCounts": {str(k): int(v) for k, v in df[target].value_counts().sort_index().items()} if target in df else None,
        "status": "EXCLUDED",
        "warning": "Label mapping unresolved. Audit only; not used for training and never merged with Dataset B.",
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset-b", default=None)
    parser.add_argument("--dataset-a", default=None, help="Optional isolated audit of Dataset A")
    args = parser.parse_args()
    out = reports_dir()
    profile = audit_dataset_b(dataset_b_path(args.dataset_b))
    (out / "dataset_b_profile.json").write_text(json.dumps(profile, indent=2), encoding="utf-8")
    print(f"Wrote {out / 'dataset_b_profile.json'}")
    if args.dataset_a:
        (out / "dataset_a_audit.json").write_text(json.dumps(audit_dataset_a(Path(args.dataset_a)), indent=2), encoding="utf-8")
        print(f"Wrote {out / 'dataset_a_audit.json'}")


if __name__ == "__main__":
    try:
        main()
    except DatasetError as exc:
        raise SystemExit(f"ERROR: {exc}")
