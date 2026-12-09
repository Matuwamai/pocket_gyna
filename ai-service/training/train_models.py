"""Steps 4-7 and 9: stratified split, leakage-safe pipelines, 5-fold CV on TRAINING data only.

Usage:
    python -m training.train_models [--dataset-b PATH]
Outputs: reports/cv_results.json and models/*.joblib (git-ignored).
"""
from __future__ import annotations

import argparse
import json
import platform
from datetime import datetime, timezone

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_validate, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.tree import DecisionTreeClassifier

from training.common import (
    CV_FOLDS, FEATURES, RANDOM_SEED, TARGET, TEST_SIZE, DatasetError,
    dataset_b_path, fingerprint, load_dataset_b, models_dir, reports_dir,
)

SCORING = {"accuracy": "accuracy", "precision": "precision", "recall": "recall", "f1": "f1",
           "roc_auc": "roc_auc", "pr_auc": "average_precision"}


def split(df: pd.DataFrame):
    """Stratified split. Patient IDs are unavailable, so patient-level independence is UNVERIFIED."""
    return train_test_split(df[FEATURES], df[TARGET].astype(int), test_size=TEST_SIZE,
                            stratify=df[TARGET], random_state=RANDOM_SEED)


def build_models() -> dict[str, Pipeline]:
    # Preprocessing lives INSIDE the pipeline so scaling is fit on training folds only (no leakage).
    scale = ColumnTransformer([("scale", StandardScaler(), FEATURES)])
    return {
        "Logistic Regression": Pipeline([("prep", scale), ("clf", LogisticRegression(class_weight="balanced", max_iter=1000, random_state=RANDOM_SEED))]),
        "Decision Tree": Pipeline([("clf", DecisionTreeClassifier(max_depth=4, min_samples_leaf=50, class_weight="balanced", random_state=RANDOM_SEED))]),
        "Random Forest": Pipeline([("clf", RandomForestClassifier(n_estimators=200, max_depth=6, min_samples_leaf=30, class_weight="balanced", n_jobs=1, random_state=RANDOM_SEED))]),
    }


def cross_validate_models(x_train, y_train) -> list[dict]:
    cv = StratifiedKFold(n_splits=CV_FOLDS, shuffle=True, random_state=RANDOM_SEED)
    rows = []
    for name, model in build_models().items():
        res = cross_validate(model, x_train, y_train, cv=cv, scoring=SCORING, n_jobs=1)
        row = {"name": name}
        for metric in SCORING:
            vals = res[f"test_{metric}"]
            row[metric] = {"mean": round(float(np.mean(vals)), 4), "std": round(float(np.std(vals)), 4)}
        rows.append(row)
    return rows


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset-b", default=None)
    args = parser.parse_args()
    path = dataset_b_path(args.dataset_b)
    df = load_dataset_b(path)
    x_train, _x_test, y_train, _y_test = split(df)

    cv_rows = cross_validate_models(x_train, y_train)
    best = max(cv_rows, key=lambda r: r["roc_auc"]["mean"])["name"]

    # Fit each model on the full training split and save the artefacts (never committed).
    for name, model in build_models().items():
        model.fit(x_train, y_train)
        joblib.dump({"model": model, "features": FEATURES}, models_dir() / f"{name.lower().replace(' ', '_')}.joblib")

    results = {
        "trainedAt": datetime.now(timezone.utc).isoformat(),
        "randomSeed": RANDOM_SEED, "testSize": TEST_SIZE, "cvFolds": CV_FOLDS,
        "datasetFingerprint": fingerprint(path),
        "trainRows": int(len(x_train)),
        "packageVersions": {"python": platform.python_version(), "scikit-learn": sklearn.__version__,
                            "pandas": pd.__version__, "numpy": np.__version__},
        "bestBaseline": best,
        "models": cv_rows,
    }
    out = reports_dir() / "cv_results.json"
    out.write_text(json.dumps(results, indent=2), encoding="utf-8")
    print(f"Best baseline by mean ROC-AUC: {best}\nWrote {out}")


if __name__ == "__main__":
    try:
        main()
    except DatasetError as exc:
        raise SystemExit(f"ERROR: {exc}")
