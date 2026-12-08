"""Pocket Gyna AI - research report service.

Educational/research prototype. NOT a diagnostic API. Only two read-only endpoints exist:
    GET /health
    GET /research/summary
POST /predict and POST /diagnose are deliberately not implemented.
"""
from fastapi import FastAPI, HTTPException

from app.schemas import ResearchSummary
from app.services.research_report import ReportUnavailable, load_summary

app = FastAPI(
    title="Pocket Gyna AI Research Service",
    description="Read-only experimental research report. Not clinically validated. Not for diagnosis.",
    version="1.0.0",
    docs_url=None,
    redoc_url=None,
)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.get("/research/summary", response_model=ResearchSummary)
def research_summary() -> dict:
    try:
        return load_summary()
    except ReportUnavailable as exc:
        raise HTTPException(status_code=503, detail="Research report is not available") from exc
