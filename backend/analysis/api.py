"""Local offline activity review endpoints; no acquisition dependencies."""

from fastapi import APIRouter, HTTPException

from backend.analysis import spike_candidates as _spike_candidates  # noqa: F401
from backend.analysis.algorithm_reports import (
    AlgorithmReportIndex,
    get_report,
    list_reports,
    publish_run,
)
from backend.analysis.algorithms import (
    AlgorithmDescriptor,
    AlgorithmRunResult,
    available_algorithms,
    run_algorithm,
)
from backend.analysis.models import Review, ReviewIndex, ReviewRequest
from backend.analysis.review import (
    ReviewNotFound,
    generate_review,
    get_review,
    list_reviews,
)
from backend.analysis.spike_demo import SpikeDemo, generate_spike_demo
from backend.capture.api import Manager

router = APIRouter(prefix="/api/captures/{capture_id}/reviews")
algorithms_router = APIRouter(prefix="/api/analysis")

# Register first-party algorithm implementations without coupling them to routes.


@algorithms_router.get("/spike-demo", operation_id="synthetic_spike_demo")
def synthetic_spike_demo() -> SpikeDemo:
    """Generate an explicit synthetic preview without reading or writing captures."""
    return generate_spike_demo()


@algorithms_router.get("/algorithms", operation_id="list_analysis_algorithms")
def algorithms() -> tuple[AlgorithmDescriptor, ...]:
    """List offline algorithm metadata without reading recordings."""
    return available_algorithms()


@algorithms_router.post(
    "/captures/{capture_id}/algorithms/{algorithm_id}",
    operation_id="run_capture_algorithm",
)
def run_capture_algorithm(
    capture_id: str, algorithm_id: str, captures: Manager
) -> AlgorithmRunResult:
    """Run a registered offline algorithm against one stopped capture."""
    return publish_run(captures, run_algorithm(algorithm_id, captures, capture_id))


@algorithms_router.get(
    "/captures/{capture_id}/algorithms/{algorithm_id}/results",
    operation_id="list_capture_algorithm_results",
)
def algorithm_results(
    capture_id: str, algorithm_id: str, captures: Manager
) -> list[AlgorithmReportIndex]:
    """List saved algorithm result metadata without analysis values."""
    return list_reports(captures, capture_id, algorithm_id)


@algorithms_router.get(
    "/captures/{capture_id}/algorithms/{algorithm_id}/results/{report_id}",
    operation_id="get_capture_algorithm_result",
)
def saved_algorithm_result(
    capture_id: str, algorithm_id: str, report_id: str, captures: Manager
) -> AlgorithmRunResult:
    """Reopen an immutable stored-session algorithm result."""
    return get_report(captures, capture_id, algorithm_id, report_id)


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
