"""Shared typed synthetic visualization test builders.

TODO N18: Synthetic timing and values do not certify physical capture or contact.
"""

from __future__ import annotations

from backend.visualization.contracts import (
    ChannelMeta,
    ChannelProjectionSpec,
    DerivationProvenance,
    ReplayPositionMeta,
    TimeSeriesFrame,
)
from backend.visualization.transforms.delta import (
    BaselineLoader,
    DualDeltaParams,
    DualDeltaProcessor,
)

FS = 256.0
PROJ_AF7 = ChannelProjectionSpec(channels=("AF7",), aggregationKind="single_channel")
PROJ_AF8 = ChannelProjectionSpec(channels=("AF8",), aggregationKind="single_channel")


def make_ts_frame(  # noqa: PLR0913 -- Test fixture builder with explicit metadata.
    values: list[float],
    *,
    start_seq: int,
    stream_key: str,
    channel: str = "AF7",
    fs: float = FS,
    source_run_id: str | None = None,
    capture_id: str | None = "cap-1",
    playback_group_id: str | None = None,
    playback_instance_id: str = "pb-1",
) -> TimeSeriesFrame:
    """Construct a valid typed TimeSeriesFrame with deterministic timestamps."""
    seqs = tuple(start_seq + i for i in range(len(values)))
    dt_us = round(1_000_000.0 / fs)
    ts_us = tuple(seq * dt_us for seq in seqs)
    elapsed = tuple(seq / fs for seq in seqs)
    replay = (
        ReplayPositionMeta(
            playbackInstanceId=playback_instance_id,
            playbackGroupId=playback_group_id,
            playbackPositionSec=elapsed[-1],
            loopEpoch=0,
            speed=1.0,
            paused=False,
        )
        if capture_id is not None
        else None
    )
    return TimeSeriesFrame(
        streamEpoch=0,
        provenance=DerivationProvenance(
            streamOutputKey=stream_key,
            producerId="test",
            producerVersion="1.0.0",
            sourceRunId=source_run_id,
            captureId=capture_id,
            paramsHash="p",
        ),
        sampleRateHz=fs,
        timestampSource="sample-relative",
        elapsedOrigin="capture_start" if capture_id else "live_session_start",
        replay=replay,
        channels=(
            ChannelMeta(
                channelId=channel,
                label=channel,
                units="uV",
                aggregationKind="single_channel",
            ),
        ),
        sampleSequences=seqs,
        sampleTimestampsUs=ts_us,
        elapsedSecs=elapsed,
        samples=tuple((float(v),) for v in values),
    )


def new_delta_processor(
    params: DualDeltaParams | None = None,
    *,
    proj_a: ChannelProjectionSpec = PROJ_AF7,
    proj_b: ChannelProjectionSpec = PROJ_AF8,
    baseline_loader: BaselineLoader | None = None,
) -> DualDeltaProcessor:
    """Create a configured DualDeltaProcessor for offline unit/regression tests."""
    return DualDeltaProcessor(
        params=params or DualDeltaParams(),
        projection_a=proj_a,
        projection_b=proj_b,
        stream_output_key="tx:delta-test",
        input_output_keys=("replay:a", "replay:b"),
        params_hash="hash-delta",
        baseline_loader=baseline_loader,
    )
