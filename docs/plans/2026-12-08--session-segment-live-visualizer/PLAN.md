# Recorded-session segment live visualizer & pinned comparison

Status: **draft / planning only (not yet approved for implementation)**.

## Origin and references

Tracked in [UPCOMING_FIXES.md](../../../UPCOMING_FIXES.md#L39-L40) under
*Proposed features and UX spikes*:

> Recorded-session segment live visualizer: add click-to-visualize playback
> preview when navigating markers or segments in a recorded session (e.g.,
> feeding a ~2-second window into an active visualizer on each click), followed
> by a second pass with dual visualizers—one pinned to a reference segment and a
> second that updates as you jump across other points of interest for side-by-side
> exploratory comparison.

## Goal

Give the reviewer immediate, visual EEG feedback while stepping through a
recorded session—first with a single responsive visualizer tied to the current
navigation point, and then with a pinned-vs-active comparison view for exploring
relationships across markers or candidate points of interest.

## Pass 1 — Single active visualizer on click / navigation

- **Core interaction:** Clicking any point, marker, or segment inside a recorded
  session immediately selects a short EEG slice (default candidate: **2 seconds**
  from/around the clicked timestamp) and feeds it into an active visualizer.
- **Primary use case:** Rapidly stepping from marker to marker or segment to
  segment while getting immediate, meaningful visual signal feedback for each
  section without manually re-exporting or re-running offline scripts.

## Pass 2 — Dual visualizers (pinned reference + dynamic navigation)

- **Core interaction:** Display **two** visualizers side by side:
  1. **Pinned visualizer:** Locked to a chosen reference segment or point of
     interest so it persists while you explore the rest of the recording.
  2. **Active visualizer:** Updates dynamically with the captured EEG window at
     each new point, marker, or segment you click/navigate to.
- **Primary use case:** Exploratory comparison—for example, when an LLM or
  mathematical/signal analysis flags multiple interesting or potentially related
  segments, pinning one anchor segment lets you immediately ground yourself and
  visually compare relationships as you step through the other candidate points.

## Design and technical considerations to evaluate

1. **Window alignment and edge handling**
   - Decide whether the default 2-second window starts at the clicked point
     (`[t, t + 2s]`) or is centered on it (`[t - 1s, t + 1s]`), and whether the
     window length should be user-adjustable.
   - Handle recording boundaries and EEG gaps explicitly (show gap/insufficient-sample
     state honestly rather than interpolating across missing data).
2. **Visualization representation and scale consistency**
   - Define what the visualizer renders (e.g., time-domain waveform, PSD/band-power
     profile, spectrogram, or switchable views).
   - For Pass 2 comparison, keep **axes, scales, and normalization consistent**
     (or clearly toggleable between shared-scale vs. auto-scale) so visual
     differences between the pinned and active segments are not distorted by
     auto-scaling.
3. **Responsiveness**
   - Clicking rapidly across markers should feel immediate; consider bounded
     slice reads from local capture files and lightweight cancellation/debouncing
     so stale renders do not lag behind the latest click.
4. **Exploratory framing**
   - Keep visual comparisons clearly framed as exploratory signal inspection,
     preserving raw capture/marker contracts and distinguishing synthetic
     fixtures from real hardware recordings.

## Next steps

- [ ] Choose the initial visualizer representation(s) and window alignment rule
      for Pass 1.
- [ ] Define the Pass 2 pin/unpin interaction and shared-scale comparison rules.
- [ ] Review and approve the design before implementation.
