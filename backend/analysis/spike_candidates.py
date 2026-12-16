"""First-party teaching detector: absolute threshold excursions, not verified blinks.

Related: signal_generator.py, spike_demo.py and docs/CAPABILITY-MAP.md.
Fixed threshold is in source amplitude units; physical scaling is unvalidated.
"""

from collections.abc import Iterable

from backend.analysis.algorithms import (
    AlgorithmDescriptor,
    SpikeAnalysisPayload,
    SpikeCandidate,
    register_algorithm,
)
from backend.analysis.source import AnalysisSource
from backend.capture.models import CaptureError

THRESHOLD = 150.0
MAX_GAP_SECONDS = 0.020
MAX_CANDIDATES = 1000


def detect_spikes(
    samples: Iterable[tuple[str, float, float]],
) -> tuple[SpikeCandidate, ...]:
    """Keep one absolute peak per channel excursion, resetting across time gaps.

    Input is (channel, elapsed seconds, amplitude). Missing/rewound clocks break
    excursions; channels are tracked independently even when samples interleave.
    """
    peaks: dict[str, SpikeCandidate] = {}
    previous: dict[str, float] = {}
    found: list[SpikeCandidate] = []

    def finish(channel: str) -> None:
        if channel in peaks:
            found.append(peaks.pop(channel))
            if len(found) > MAX_CANDIDATES:
                raise CaptureError("Too many spike candidates; limit is 1000.")

    for channel, seconds, amplitude in samples:
        last = previous.get(channel)
        if last is not None and not 0 < seconds - last <= MAX_GAP_SECONDS:
            finish(channel)
        previous[channel] = seconds
        if abs(amplitude) < THRESHOLD:
            finish(channel)
        elif channel not in peaks or abs(amplitude) > abs(peaks[channel].amplitude):
            peaks[channel] = SpikeCandidate(
                channel=channel, elapsed_seconds=seconds, amplitude=amplitude
            )
    for channel in list(peaks):
        finish(channel)
    return tuple(sorted(found, key=lambda peak: (peak.elapsed_seconds, peak.channel)))


@register_algorithm
class BlinkSpikeCandidates:
    descriptor = AlgorithmDescriptor(
        id="blink_spike_candidates",
        version="1.1.0",
        name="Blink-test spike candidates",
        result_schema="blink_spike_candidates_v1",
        status="ready",
        description=(
            "Teaching detector: absolute amplitude >= 150 source units; "
            "not confirmed blinks."
        ),
    )

    def run(self, source: AnalysisSource) -> SpikeAnalysisPayload:
        samples = (
            (channel, row.elapsed_seconds, value)
            for row in source.samples()
            for channel, value in zip(row.event.channels, row.event.values, strict=True)
        )
        candidates = detect_spikes(samples)
        return SpikeAnalysisPayload(
            status="complete",
            message=(
                f"Found {len(candidates)} threshold spike candidates "
                "(absolute amplitude >= 150 source units). "
                "These are not confirmed blinks."
            ),
            candidates=candidates,
        )
