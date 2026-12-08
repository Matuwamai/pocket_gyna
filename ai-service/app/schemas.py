"""Response schemas for the read-only research report.

There is intentionally NO request schema for prediction or diagnosis: this service
does not score individuals.
"""
from typing import Any, Optional
from pydantic import BaseModel, ConfigDict


class ModelMetrics(BaseModel):
    model_config = ConfigDict(extra="allow")
    name: str
    cvAccuracy: Optional[float] = None
    precision: Optional[float] = None
    recall: Optional[float] = None
    f1: Optional[float] = None
    rocAuc: Optional[float] = None


class ResearchSummary(BaseModel):
    model_config = ConfigDict(extra="allow")
    status: str
    banner: str
    reportSource: str
    dataset: str
    rows: int
    positiveCount: int
    negativeCount: int
    bestBaseline: str
    crossValidation: dict[str, Any]
    models: list[ModelMetrics]
    limitations: list[str]
