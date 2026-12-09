"""User-owned spike detector entry point; intentionally contains no detector.

Related plan: docs/plans/2026-12-08--mvp-stored-session-analysis/PLAN.md.
"""

from backend.analysis.algorithms import (
    AlgorithmDescriptor,
    SpikeAnalysisPayload,
    register_algorithm,
)
from backend.analysis.source import AnalysisSource


@register_algorithm
class BlinkSpikeCandidates:
    descriptor = AlgorithmDescriptor(
        id="blink_spike_candidates",
        version="1.0.0",
        name="Blink-test spike candidates",
        result_schema="blink_spike_candidates_v1",
        status="implementation_pending",
        description=(
            "User-implemented spike detection on the saved blink-test recording."
        ),
    )

    def run(self, source: AnalysisSource) -> SpikeAnalysisPayload:
        # TODO: Implement the spike-detection algorithm separately.
        _ = source
        return SpikeAnalysisPayload(
            status="implementation_pending",
            message=(
                "Spike detection has not been implemented; no findings were produced."
            ),
        )
