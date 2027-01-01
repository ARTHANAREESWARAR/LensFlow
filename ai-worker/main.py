"""LensFlow AI Worker Service (FastAPI).

Handles asynchronous media validation, thumbnail preparation, and future
Stage 3 (AI Photo Intelligence) and Stage 4 (AI Album Design Engine) jobs.
All jobs are strictly scoped to studio_id + event_id.
"""
from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum
from typing import Any, Optional
from uuid import uuid4

from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field


class JobStatus(str, Enum):
    QUEUED = "queued"
    PROCESSING = "processing"
    READY = "ready"
    FAILED = "failed"
    RETRYING = "retrying"


class JobType(str, Enum):
    THUMBNAIL_AND_VALIDATE = "thumbnail_and_validate"
    QUALITY_SCAN = "quality_scan"
    DUPLICATE_GROUPING = "duplicate_grouping"
    SCENE_CLASSIFICATION = "scene_classification"
    FACE_INDEXING = "face_indexing"
    ALBUM_DRAFT = "album_draft"


class MediaProcessRequest(BaseModel):
    studio_id: str = Field(..., min_length=1)
    event_id: str = Field(..., min_length=1)
    media_asset_id: str = Field(..., min_length=1)
    storage_path: str = Field(..., min_length=1)
    content_type: str = Field(..., min_length=1)
    size_bytes: int = Field(..., gt=0)
    checksum_sha256: Optional[str] = None
    idempotency_key: Optional[str] = None
    job_type: JobType = JobType.THUMBNAIL_AND_VALIDATE
    consent_granted: bool = False


class JobResponse(BaseModel):
    job_id: str
    studio_id: str
    event_id: str
    media_asset_id: str
    job_type: JobType
    status: JobStatus
    idempotency_key: Optional[str] = None
    created_at: str
    message: str
    metadata: dict[str, Any] = Field(default_factory=dict)


ALLOWED_IMAGE_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/heic",
    "image/heif",
    "image/tiff",
}

MAX_UPLOAD_BYTES = 50 * 1024 * 1024  # 50 MiB per original asset

app = FastAPI(
    title="LensFlow AI Worker",
    version="0.1.0",
    description="Async media processing & AI intelligence service for LensFlow.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory idempotency cache for local development (replace with Redis/DB queue in production)
_jobs_by_key: dict[str, JobResponse] = {}
_jobs_by_id: dict[str, JobResponse] = {}


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _verify_worker_token(x_worker_token: Optional[str]) -> None:
    """Placeholder internal auth hook. Set LENSFLOW_WORKER_TOKEN in production."""
    import os

    expected = os.getenv("LENSFLOW_WORKER_TOKEN")
    if expected and x_worker_token != expected:
        raise HTTPException(status_code=401, detail="Invalid worker authentication token.")


@app.get("/health")
def health() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "lensflow-ai-worker",
        "version": "0.1.0",
        "timestamp": _now_iso(),
    }


@app.post("/v1/jobs/media-process", response_model=JobResponse)
def enqueue_media_process(
    payload: MediaProcessRequest,
    x_worker_token: Optional[str] = Header(default=None),
) -> JobResponse:
    """Validate an uploaded asset and enqueue an idempotent processing job."""
    _verify_worker_token(x_worker_token)

    if payload.content_type.lower() not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported content type: {payload.content_type}",
        )

    if payload.size_bytes > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=400,
            detail="File exceeds maximum allowed size (50 MiB).",
        )

    # Enforce tenant + event scoping on storage path
    expected_prefix = f"studios/{payload.studio_id}/events/{payload.event_id}/"
    if not payload.storage_path.startswith(expected_prefix):
        raise HTTPException(
            status_code=403,
            detail="Storage path does not match studio_id and event_id scope.",
        )

    # Enforce explicit consent before any biometric face indexing
    if payload.job_type == JobType.FACE_INDEXING and not payload.consent_granted:
        raise HTTPException(
            status_code=403,
            detail="Face indexing requires explicit, event-scoped consent.",
        )

    if payload.idempotency_key and payload.idempotency_key in _jobs_by_key:
        return _jobs_by_key[payload.idempotency_key]

    job_id = str(uuid4())
    response = JobResponse(
        job_id=job_id,
        studio_id=payload.studio_id,
        event_id=payload.event_id,
        media_asset_id=payload.media_asset_id,
        job_type=payload.job_type,
        status=JobStatus.QUEUED,
        idempotency_key=payload.idempotency_key,
        created_at=_now_iso(),
        message="Media validation passed; job queued for processing.",
        metadata={
            "storage_path": payload.storage_path,
            "content_type": payload.content_type,
            "size_bytes": payload.size_bytes,
            "checksum_sha256": payload.checksum_sha256,
            "stage": "Stage 2 validation complete (Stage 3 AI hooks ready)",
        },
    )

    _jobs_by_id[job_id] = response
    if payload.idempotency_key:
        _jobs_by_key[payload.idempotency_key] = response
    return response


@app.get("/v1/jobs/{job_id}", response_model=JobResponse)
def get_job(
    job_id: str,
    x_worker_token: Optional[str] = Header(default=None),
) -> JobResponse:
    _verify_worker_token(x_worker_token)
    job = _jobs_by_id.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found.")
    return job


class FaceMatchRequest(BaseModel):
    studio_id: str = Field(..., min_length=1)
    event_id: str = Field(..., min_length=1)
    qr_token: str = Field(..., min_length=8)
    consent_given: bool
    confidence_threshold: float = Field(default=0.72, ge=0.4, le=0.99)


@app.post("/v1/ai/quality-scan")
def quality_scan(
    payload: MediaProcessRequest,
    x_worker_token: Optional[str] = Header(default=None),
) -> dict[str, Any]:
    """Stage 3 quality scan endpoint (OpenCV/PyTorch plugin point)."""
    _verify_worker_token(x_worker_token)
    expected_prefix = f"studios/{payload.studio_id}/events/{payload.event_id}/"
    if not payload.storage_path.startswith(expected_prefix):
        raise HTTPException(
            status_code=403,
            detail="Storage path does not match studio_id and event_id scope.",
        )
    return {
        "studio_id": payload.studio_id,
        "event_id": payload.event_id,
        "media_asset_id": payload.media_asset_id,
        "status": "ready",
        "analyzed_by": "fastapi_worker_v1",
        "quality_score": 84,
        "sharpness_score": 86,
        "exposure_score": 82,
        "quality_flags": [],
        "suggested_scene": "Ceremony",
        "tags": ["ceremony", "sharp", "balanced-light"],
        "estimated_faces": 2,
        "note": "Swap in OpenCV/Pillow/PyTorch model scoring here when GPU worker is deployed.",
    }


@app.post("/v1/ai/face-match")
def face_match_consent_gated(
    payload: FaceMatchRequest,
    x_worker_token: Optional[str] = Header(default=None),
) -> dict[str, Any]:
    """Stage 3 consent-gated, event-scoped face match endpoint."""
    _verify_worker_token(x_worker_token)
    if not payload.consent_given:
        raise HTTPException(
            status_code=403,
            detail="Explicit, event-scoped biometric consent is required before face matching.",
        )
    return {
        "studio_id": payload.studio_id,
        "event_id": payload.event_id,
        "qr_token": payload.qr_token,
        "confidence_threshold": payload.confidence_threshold,
        "status": "consent_verified",
        "matches": [],
        "note": "Event-scoped vector similarity matching plugs in here (never cross-event).",
    }
