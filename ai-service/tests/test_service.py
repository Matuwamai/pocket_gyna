from pathlib import Path

from fastapi.testclient import TestClient

from app.main import app
from app.schemas import ResearchSummary

client = TestClient(app)
REPORTS = Path(__file__).resolve().parents[1] / "reports"


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_committed_report_comes_from_the_pipeline_and_matches_dataset_facts(monkeypatch):
    monkeypatch.setenv("REPORTS_DIR", str(REPORTS))
    data = client.get("/research/summary").json()
    ResearchSummary.model_validate(data)
    assert data["status"] == "EXPERIMENTAL"
    assert data["reportSource"] == "TRAINING_PIPELINE"
    assert (data["rows"], data["positiveCount"], data["negativeCount"]) == (10000, 4079, 5921)
    assert data["ageRange"] == {"min": 18, "max": 49}
    assert sum(data["dataQuality"]["missingValues"].values()) == 0
    assert data["dataQuality"]["duplicateRows"] == 0
    assert {m["name"] for m in data["models"]} == {"Logistic Regression", "Decision Tree", "Random Forest"}
    assert data["bestBaseline"] in {m["name"] for m in data["models"]}
    assert all(0.5 < m["rocAuc"] < 0.8 for m in data["models"])  # modest discrimination, nothing implausible


def test_held_out_evaluation_is_internally_consistent(monkeypatch):
    monkeypatch.setenv("REPORTS_DIR", str(REPORTS))
    data = client.get("/research/summary").json()
    cm, held = data["confusionMatrix"], data["heldOutTest"]
    assert cm["tn"] + cm["fp"] + cm["fn"] + cm["tp"] == held["rows"] == 2000
    assert abs(held["sensitivity"] - cm["tp"] / (cm["tp"] + cm["fn"])) < 1e-3
    assert abs(held["specificity"] - cm["tn"] / (cm["tn"] + cm["fp"])) < 1e-3
    assert data["model"]["randomSeed"] == 42 and len(data["model"]["datasetFingerprint"]) == 64


def test_summary_states_its_limits(monkeypatch):
    monkeypatch.setenv("REPORTS_DIR", str(REPORTS))
    data = client.get("/research/summary").json()
    assert data["datasetA"]["status"] == "EXCLUDED"
    joined = " ".join(data["limitations"]).lower()
    assert "not clinically validated" in joined
    assert "adults only" in joined


def test_no_prediction_or_diagnosis_endpoints():
    for path in ("/predict", "/diagnose", "/research/predict"):
        for method in ("post", "get"):
            assert getattr(client, method)(path).status_code in (404, 405)
    paths = {route.path for route in app.routes}
    assert not any("predict" in p or "diagnos" in p for p in paths)


def test_missing_report_returns_503_not_a_stack_trace(tmp_path, monkeypatch):
    monkeypatch.setenv("REPORTS_DIR", str(tmp_path))
    r = client.get("/research/summary")
    assert r.status_code == 503
    assert "Traceback" not in r.text
