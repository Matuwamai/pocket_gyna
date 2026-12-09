"""Steps 8-10: evaluate the selected baseline ONCE on the held-out test split, then assemble the
research summary that the read-only service exposes.

Usage:
    python -m training.evaluate_models [--dataset-b PATH]
Requires: training.audit_dataset and training.train_models have been run.
"""
from __future__ import annotations

import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
from sklearn.metrics import confusion_matrix, f1_score, precision_score, roc_auc_score

from training.common import DatasetError, dataset_b_path, load_dataset_b, models_dir, reports_dir
from training.train_models import split

BANNER = "Experimental research only. Not clinically validated. Not for diagnosis or treatment decisions."


def evaluate_once(model, x_test, y_test) -> dict:
    proba = model.predict_proba(x_test)[:, 1]
    pred = (proba >= 0.5).astype(int)
    tn, fp, fn, tp = confusion_matrix(y_test, pred, labels=[0, 1]).ravel()
    return {
        "confusionMatrix": {"labels": ["0 (negative)", "1 (positive)"], "tn": int(tn), "fp": int(fp), "fn": int(fn), "tp": int(tp)},
        "heldOutTest": {
            "rows": int(len(y_test)),
            "sensitivity": round(float(tp / (tp + fn)), 4) if (tp + fn) else None,
            "specificity": round(float(tn / (tn + fp)), 4) if (tn + fp) else None,
            "precision": round(float(precision_score(y_test, pred, zero_division=0)), 4),
            "f1": round(float(f1_score(y_test, pred, zero_division=0)), 4),
            "rocAuc": round(float(roc_auc_score(y_test, proba)), 4),
        },
    }


def build_summary(profile: dict, cv: dict, evaluation: dict) -> dict:
    models = []
    for row in cv["models"]:
        models.append({
            "name": row["name"], "cvAccuracy": row["accuracy"]["mean"], "precision": row["precision"]["mean"],
            "recall": row["recall"]["mean"], "f1": row["f1"]["mean"], "rocAuc": row["roc_auc"]["mean"],
            "prAuc": row["pr_auc"]["mean"],
            "cvStd": {k: row[k]["std"] for k in ("accuracy", "precision", "recall", "f1", "roc_auc", "pr_auc")},
        })
    best = next(m for m in models if m["name"] == cv["bestBaseline"])
    ranked = sorted(models, key=lambda m: m["rocAuc"], reverse=True)
    gap = round(ranked[0]["rocAuc"] - ranked[1]["rocAuc"], 4)
    spread = best["cvStd"]["roc_auc"]
    reason = (f"Highest mean ROC-AUC ({best['rocAuc']}). The gap to {ranked[1]['name']} is {gap}, "
              + ("smaller than the fold-to-fold spread, so these models are statistically indistinguishable. " if gap < spread else "larger than the fold-to-fold spread. ")
              + "Discrimination is modest for all models.")
    counts = profile["targetCounts"]
    return {
        "status": "EXPERIMENTAL", "banner": BANNER, "reportSource": "TRAINING_PIPELINE",
        "reportVersion": f"pipeline-{cv['trainedAt'][:10]}",
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "dataset": profile["dataset"], "datasetLabel": "Dataset B", "datasetRole": "Primary baseline research dataset only",
        "rows": profile["rows"], "positiveCount": counts.get("1", 0), "negativeCount": counts.get("0", 0),
        "positiveRate": profile["classBalance"].get("1"), "majorityClassAccuracy": profile["majorityClassAccuracy"],
        "targetColumn": profile["targetColumn"], "labelMeaning": {"0": "negative", "1": "positive"},
        "labelMeaningSource": "Reported by the project owner; not independently verified",
        "features": [c for c in profile["columns"] if c != profile["targetColumn"]],
        "ageRange": profile["ageRange"], "adultsOnly": True,
        "dataQuality": {"missingValues": profile["missingValues"], "duplicateRows": profile["duplicateRows"],
                        "note": "Patient-level independence of rows cannot be confirmed: no patient identifier."},
        "bestBaseline": cv["bestBaseline"], "bestBaselineReason": reason,
        "crossValidation": {"folds": cv["cvFolds"], "accuracy": best["cvAccuracy"], "precision": best["precision"],
                            "recall": best["recall"], "f1": best["f1"], "rocAuc": best["rocAuc"]},
        "models": models,
        "interpretation": ["Majority-class accuracy is the baseline that accuracy must beat.",
                           "These are research observations, not clinical performance claims."],
        **evaluation,
        "model": {"version": cv["trainedAt"][:10], "trainingDate": cv["trainedAt"], "randomSeed": cv["randomSeed"],
                  "packageVersions": cv["packageVersions"], "datasetFingerprint": cv["datasetFingerprint"]},
        "datasetA": {"status": "EXCLUDED", "warning": "Label mapping unresolved. Audit only; not used for training."},
        "limitations": [
            "Not clinically validated",
            "Diagnostic reference standard and data permissions need confirmation",
            "Patient-level independence of rows has not been established",
            "Not suitable for individual diagnosis or treatment decisions",
            "Both supplied datasets are adults only; adolescent performance is unknown",
            "Dataset A label meanings are unresolved, so it is excluded from training",
        ],
        "futureRequirements": ["Calibration assessment", "Subgroup analysis", "External validation on independent data",
                               "Prospective evaluation", "Clinician review and regulatory assessment"],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dataset-b", default=None)
    args = parser.parse_args()
    out = reports_dir()
    profile_path, cv_path = out / "dataset_b_profile.json", out / "cv_results.json"
    if not cv_path.is_file() or not profile_path.is_file():
        raise DatasetError("Run training.audit_dataset and training.train_models first.")
    profile, cv = json.loads(profile_path.read_text()), json.loads(cv_path.read_text())
    if profile.get("reportSource") != "TRAINING_PIPELINE":
        raise DatasetError("dataset_b_profile.json is not from the pipeline; run training.audit_dataset first.")
    df = load_dataset_b(dataset_b_path(args.dataset_b))
    _x_train, x_test, _y_train, y_test = split(df)
    artefact = joblib.load(models_dir() / f"{cv['bestBaseline'].lower().replace(' ', '_')}.joblib")
    summary = build_summary(profile, cv, evaluate_once(artefact["model"], x_test, y_test))
    Path(out / "research_summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(f"Wrote {out / 'research_summary.json'}")


if __name__ == "__main__":
    try:
        main()
    except DatasetError as exc:
        raise SystemExit(f"ERROR: {exc}")
