"""Pipeline tests use SYNTHETIC data generated on the fly (never real patient data)."""
import json

import numpy as np
import pandas as pd
import pytest

from training import audit_dataset, evaluate_models, train_models
from training.common import DatasetError, load_dataset_b


def synthetic(n=800, seed=7):
    rng = np.random.default_rng(seed)
    df = pd.DataFrame({
        "Age": rng.integers(18, 50, n),
        "Menstrual_Irregularity": rng.integers(0, 2, n),
        "Chronic_Pain_Level": rng.integers(0, 11, n),
        "Hormone_Level_Abnormality": rng.integers(0, 2, n),
        "Infertility": rng.integers(0, 2, n),
        "BMI": rng.normal(25, 4, n).round(1),
    })
    logit = 0.25 * df["Chronic_Pain_Level"] - 1.4 + rng.normal(0, 1, n)
    df["Diagnosis"] = (logit > 0.5).astype(int)
    return df


@pytest.fixture()
def workspace(tmp_path, monkeypatch):
    csv = tmp_path / "structured_endometriosis_data.csv"
    synthetic().to_csv(csv, index=False)
    monkeypatch.setenv("REPORTS_DIR", str(tmp_path / "reports"))
    monkeypatch.setenv("MODELS_DIR", str(tmp_path / "models"))
    monkeypatch.setenv("DATASET_B_PATH", str(csv))
    return tmp_path, csv


def test_missing_dataset_fails_clearly(tmp_path):
    with pytest.raises(DatasetError, match="not found"):
        load_dataset_b(tmp_path / "nope.csv")


def test_unexpected_labels_are_rejected_not_coerced(tmp_path):
    df = synthetic(100)
    df.loc[0, "Diagnosis"] = 2
    p = tmp_path / "bad.csv"
    df.to_csv(p, index=False)
    with pytest.raises(DatasetError, match="Unexpected target labels"):
        load_dataset_b(p)


def test_audit_records_balance_and_unverified_independence(workspace):
    _tmp, csv = workspace
    profile = audit_dataset.audit_dataset_b(csv)
    assert profile["rows"] == 800
    assert sum(profile["targetCounts"].values()) == 800
    assert profile["patientIndependence"] == "UNVERIFIED"
    assert profile["duplicateRows"] >= 0
    assert len(profile["datasetFingerprint"]) == 64


def test_split_is_stratified_and_deterministic():
    df = synthetic()
    a = train_models.split(df)
    b = train_models.split(df)
    assert a[1].index.equals(b[1].index)
    assert abs(a[3].mean() - df["Diagnosis"].mean()) < 0.02


def test_models_use_leakage_safe_pipelines():
    models = train_models.build_models()
    assert set(models) == {"Logistic Regression", "Decision Tree", "Random Forest"}
    lr = models["Logistic Regression"]
    for m in models.values():
        assert m.named_steps["clf"].class_weight == "balanced"
    assert "prep" in lr.named_steps  # scaler lives inside the pipeline


def test_full_pipeline_produces_a_valid_report(workspace, monkeypatch):
    tmp, csv = workspace
    reports = tmp / "reports"
    reports.mkdir(exist_ok=True)
    (reports / "dataset_b_profile.json").write_text(json.dumps(audit_dataset.audit_dataset_b(csv)))
    monkeypatch.setattr("sys.argv", ["train_models"])
    train_models.main()
    monkeypatch.setattr("sys.argv", ["evaluate_models"])
    evaluate_models.main()

    summary = json.loads((reports / "research_summary.json").read_text())
    assert summary["reportSource"] == "TRAINING_PIPELINE"
    assert summary["status"] == "EXPERIMENTAL"
    cm = summary["confusionMatrix"]
    assert cm["tn"] + cm["fp"] + cm["fn"] + cm["tp"] == summary["heldOutTest"]["rows"] == 160
    assert 0 <= summary["heldOutTest"]["rocAuc"] <= 1
    assert summary["model"]["datasetFingerprint"] and summary["model"]["randomSeed"] == 42
    assert summary["datasetA"]["status"] == "EXCLUDED"
    assert all("cvStd" in m for m in summary["models"])
    assert (tmp / "models" / "logistic_regression.joblib").is_file()

    # The service validates and serves what the pipeline wrote.
    from fastapi.testclient import TestClient
    from app.main import app
    served = TestClient(app).get("/research/summary")
    assert served.status_code == 200
    assert served.json()["confusionMatrix"] == cm


def test_dataset_a_audit_is_isolated(tmp_path):
    p = tmp_path / "a.csv"
    pd.DataFrame({"Endometriosis_Risk": [1, 2, 2, 2], "Age": [20, 30, 40, 50]}).to_csv(p, index=False)
    audit = audit_dataset.audit_dataset_a(p)
    assert audit["status"] == "EXCLUDED"
    assert audit["labelCounts"] == {"1": 1, "2": 3}
    assert "unresolved" in audit["warning"].lower()
