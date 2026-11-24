# Krigolson legacy links: maintained alternatives and reversible integration

Reviewed November 24, 2026. **Keep current acquisition/capture. Prefer a separate,
optional offline analysis adapter using MNE-Python first; evaluate MNE-LSL replay
next.** This is a source/contract review, not an installed analysis feature or a
claim of validated signal interpretation. No hardware was accessed.

## What we rechecked

- `https://api.github.com/repos/krigolson/uvicMuse` returned **HTTP 404** again.
- The linked MATLAB-tools name resolves to
  `chadcwilliams/Deprecated_Muse-LSL-Matlab-Tools`; GitHub now explicitly reports
  `archived: true`, with last push in 2018. This establishes maintenance status,
  not that recording signals with event markers is a bad methodology.
- The available `bardiabarabadi/uvicMUSE` follow-up is not archived and was last
  pushed in 2025. Its older-model claims still do not establish MS-03 support.
  A reachable follow-up is not sufficient reason to replace our Athena driver.
- The old 500 Hz example settings are not our nominal 256 Hz acquisition contract.
  Do not copy rates, windows, units, thresholds or sample offsets unchanged.

The prominent caution at `backend/capture/__init__.py` is the package entry point
for activity capture. It explicitly identifies Krigolson as a reference only;
our capture implementation contains no imported Krigolson/MATLAB driver code.

## Better upstreams by role, not one replacement for everything

| Priority / role | Primary upstream and maintenance evidence | Fit with our code / remaining work |
| --- | --- | --- |
| 1 — offline condition analysis | [MNE-Python](https://github.com/mne-tools/mne-python), BSD-3-Clause; not archived, pushed November 23 | A `RawArray` accepts channel × sample data with sampling/channel metadata; annotations/epochs support event-based comparisons. Convert bounded recordings explicitly, validate units/timing and preserve edited-marker provenance. Does not replace Bluetooth acquisition. |
| 2 — repeatable stream/replay | [MNE-LSL](https://github.com/mne-tools/mne-lsl), BSD-3-Clause; not archived, pushed November 23; already cloned beside MuseBoard | `PlayerLSL` accepts an MNE Raw object/readable recording, so it can consume a validated offline conversion. `EpochsStream` has marker datatype constraints; our labels need an adapter. No product replay adapter exists yet. |
| 3 — optional multi-program recording | [LabRecorder](https://github.com/labstreaminglayer/App-LabRecorder), MIT; not archived, pushed November 24 | Source consumes LSL inlets and retains timestamp/clock-offset data in XDF. We must first publish valid EEG/marker outlets. Useful for adding external task events, not required for today's local recordings. Mac package/runtime compatibility remains untested. |
| 3 — read recordings made by LabRecorder | [pyxdf](https://github.com/xdf-modules/pyxdf), BSD-2-Clause; not archived, pushed October 28 | `load_xdf` returns per-stream values, timestamps and metadata; synchronization/dejitter options affect interpretation. It imports XDF, not our NDJSON/CSV, and does not itself supply an XDF recorder/exporter. Review options and gap behavior explicitly. |

These are maintained upstream **candidates** based on checked metadata and source.
Recent commits/licenses do not establish bug-free behavior or compatibility with
this Mac. Reviewed branch heads are research snapshots, not newly chosen release
pins. Installation should select a tested release/lock in an isolated environment
before introducing a product dependency.

## Code contracts checked: what matches and what does not

| Our boundary | Source counterpart inspected | Required adapter decision |
| --- | --- | --- |
| `SampleRow.event.values` is one decoded frame; channel order is explicit | MNE `mne/io/array/_array.py`: two-dimensional channel × time array; channel count must match `Info`; EEG unit is volts | Transpose bounded data and map channels explicitly. `manifest.units_validation` is currently unvalidated; do not assume microvolts then divide by a million. Verify scale or reject a scientific conversion with unknown units. |
| `event.timestamp_us` is reconstructed sample-relative time; file `elapsed_seconds` is host monotonic observation time | MNE RawArray uses one sampling grid; MNE-LSL replay consumes that Raw representation | Do not equate nominal sample count with the capture observation clock. Identify segments/gaps and map times explicitly; reject ambiguous windows rather than silently squeezing out missing time. |
| Markers have editable `at_seconds`, original time, revision history and paired range IDs | MNE annotations supply onset/duration/description; fixed-length epochs use events | Resolve complete ranges to onset/duration, points to zero-duration annotations and preserve original IDs/revisions in a sidecar. Marker click times are browser UTC relative to recording start; explicit edits share the recording timeline. Validate their mapping to sample time; open/reversed ranges must not become complete trials. |
| Plain-text labels plus variable-duration activity ranges | MNE-LSL `stream/epochs.py` rejects irregular string-typed event streams and computes fixed event windows | Offline annotations are the simpler starting point. Live epoching needs a numeric event codebook, clock mapping and a deliberate range policy; no direct substitution of the older string-marker example. |
| Native capture is NDJSON + SQLite metadata, with CSV/manifest exports | LabRecorder `src/recording.cpp` consumes LSL; pyxdf reads XDF streams | These files do not plug straight into those tools. Keep existing storage canonical; use an explicit exporter/outlet only when interoperating with another program. XDF clock correction cannot validate our device clock retrospectively. |

The concrete integration gap is therefore a **small, explicit conversion boundary**,
not a need to import the abandoned driver, launch MATLAB or replace recording.
Precise event/EEG alignment, calibrated units and contact quality remain N13/N14
obligations. Synthetic known-unit/known-clock work can proceed before hardware
validation, while physical claims retain those limitations.

## Proposed reversible boundary — no implementation added

```text
existing immutable recording + manifest + marker revision snapshot
    → optional offline adapter in a separate process/environment
    → derived MNE representation + annotations + provenance/validation report
    → optional replay or condition comparison
```

Invoke that process explicitly; keep it out of acquisition startup and database
migrations. Reuse the current export/reader contracts instead of introducing a
new core plugin framework. Any future environment selector must default to the
existing path and reject unknown values; no new selector was added by this review.

The adapter must read source recordings without modifying them, put derived
files in a separate private output directory, and record source capture ID,
marker revision, conversion/tool versions, units, clock mapping and rejected gaps.
Disabling/removing the adapter should then mean stopping its process and removing
its optional dependency/invocation, while keeping recordings, marker history and
acquisition tests. Comments make the boundary discoverable; isolation and stable
contracts provide the actual reversibility.

Before promotion, write tests for channel orientation/scaling with known units,
known marker-to-sample alignment, edits/ranges, gaps and clock discontinuities,
unknown/stale metadata, repeatable replay and process cleanup. Check bounded
memory: MNE-LSL file playback preloads data. A disabled/failed adapter must leave
live acquisition and existing exports working. Do not count synthetic success as
physical timing/contact validation.

## Reviewed revisions and primary-source evidence

- MNE-Python `119878c219016125bc55ff5a9a2454e7674251d6`:
  [RawArray source](https://github.com/mne-tools/mne-python/blob/119878c219016125bc55ff5a9a2454e7674251d6/mne/io/array/_array.py);
  Context7 `/mne-tools/mne-python` annotation/epoch/unit references.
- MNE-LSL `2f190178cb5556a4fa3fe3f539627df01b00210d`:
  local sibling checkout; `src/mne_lsl/player/_base.py`,
  `src/mne_lsl/stream/epochs.py`, `examples/20_bandpower.py`.
- LabRecorder `ef47a7ecfb7f9fc8a5012d2998e33f559cd7efad`:
  [recording source](https://github.com/labstreaminglayer/App-LabRecorder/blob/ef47a7ecfb7f9fc8a5012d2998e33f559cd7efad/src/recording.cpp), README.
- pyxdf `243bae8db706f8a8898b8facf112e1b197345ad6`:
  [reader source](https://github.com/xdf-modules/pyxdf/blob/243bae8db706f8a8898b8facf112e1b197345ad6/src/pyxdf/pyxdf.py), README.
- Existing capture `models.py`, `samples.py`, `writer.py`, `manager.py` manifest,
  and `labs/openmuse_packets.py` were compared directly to those interfaces.
  Reviewed source/metadata text is ignored under
  `.work/diagnostics/krigolson-replacements/`; no participant data was downloaded.

[Original methodology assessment](KRIGOLSON-REVIEW.md) ·
[Related implementation/removal map](CAPABILITY-MAP.md) ·
[Validation gates](VALIDATION-GATES.md).
