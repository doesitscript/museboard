"""Local offline activity review endpoints; no acquisition dependencies."""

from fastapi import APIRouter, HTTPException

from backend.analysis.models import Review, ReviewIndex, ReviewRequest
from backend.analysis.review import (
    ReviewNotFound,
    generate_review,
    get_review,
    list_reviews,
)
from backend.analysis.telemetry_review import (
    TelemetryReview,
    TelemetryReviewIndex,
    TelemetryReviewRequest,
    generate_telemetry_review,
    get_telemetry_review,
    list_telemetry_reviews,
)
from backend.capture.api import Manager

router = APIRouter(prefix="/api/captures/{capture_id}/reviews")
telemetry_router = APIRouter(prefix="/api/captures/{capture_id}/telemetry-reviews")


@router.post("", status_code=201, operation_id="create_capture_review")
def create(capture_id: str, body: ReviewRequest, captures: Manager) -> Review:
    """Generate and save an offline review after recording has stopped."""
    return generate_review(captures, capture_id, body.range_id)


@router.get("", operation_id="list_capture_reviews")
def listing(capture_id: str, captures: Manager) -> list[ReviewIndex]:
    """List the recording's saved review summaries without chart data."""
    return list_reviews(captures, capture_id)


@router.get("/{report_id}", operation_id="get_capture_review")
def saved(capture_id: str, report_id: str, captures: Manager) -> Review:
    """Open an immutable report by its content identifier."""
    try:
        return get_review(captures, capture_id, report_id)
    except ReviewNotFound as error:
        raise HTTPException(status_code=404, detail=str(error)) from None


@telemetry_router.post("", status_code=201, operation_id="create_telemetry_review")
def create_telemetry(
    capture_id: str, body: TelemetryReviewRequest, captures: Manager
) -> TelemetryReview:
    """Generate an immutable DOE-89 v2 telemetry review after recording stops."""
    return generate_telemetry_review(captures, capture_id, body)


@telemetry_router.get("", operation_id="list_telemetry_reviews")
def listing_telemetry(capture_id: str, captures: Manager) -> list[TelemetryReviewIndex]:
    """List saved v2 telemetry reviews without sending full time-series arrays."""
    return list_telemetry_reviews(captures, capture_id)


@telemetry_router.get("/{report_id}", operation_id="get_telemetry_review")
def saved_telemetry(
    capture_id: str, report_id: str, captures: Manager
) -> TelemetryReview:
    """Open an immutable v2 telemetry review by content identifier."""
    try:
        return get_telemetry_review(captures, capture_id, report_id)
    except ReviewNotFound as error:
        raise HTTPException(status_code=404, detail=str(error)) from None
