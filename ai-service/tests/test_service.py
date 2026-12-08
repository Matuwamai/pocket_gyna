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


def test_summary_matches_specification_figures(monkeypatch):
    monkeypatch.setenv("REPORTS_DIR", str(REPORTS))
    data = client.get("/research/summary").json()
    ResearchSummary.model_validate(data)
    assert data["status"] == "EXPERIMENTAL"
    assert (data["rows"], data["positiveCount"], data["negativeCount"]) == (10000, 4079, 5921)
    assert data["bestBaseline"] == "Logistic Regression"
    assert data["crossValidation"] == {"folds": 5, "accuracy": 0.6113, "precision": 0.5196, "recall": 0.6291, "f1": 0.569, "rocAuc": 0.6553}
    by_name = {m["name"]: m for m in data["models"]}
    assert by_name["Decision Tree"]["recall"] == 0.6725
    assert by_name["Random Forest"]["rocAuc"] == 0.626
    assert data["ageRange"] == {"min": 18, "max": 49}


def test_summary_is_honest_about_what_is_unavailable(monkeypatch):
    monkeypatch.setenv("REPORTS_DIR", str(REPORTS))
    data = client.get("/research/summary").json()
    # Nothing was supplied for these, so nothing may be invented.
    assert data["confusionMatrix"] is None
    assert data["heldOutTest"] is None
    assert data["reportSource"] == "SPECIFICATION_SUPPLIED"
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
