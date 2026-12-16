# Project status

2026-11-24: OpenMuse/Bleak integrated as default; full native SDK acceptance incomplete.

The frontend, local API/CLI, SQLite results, strict five-release catalog,
preflight, verified SDK preparation and original-sample build orchestration are
present. All five actual Mac archives were prepared twice successfully with
unchanged archive checksums. Original SDK source and share-only PDFs are preserved.

The real Swift SDK adapter and native core/linked-fixture tests are present.
Original-sample XCTest/XCUITest overlays and SDK-specific MS-03 EEG acceptance
remain incomplete. After reboot, independent Bleak connected to Athena and
muse-lsl streamed 166 EEG samples and disconnected. LibMuse 8.0.5 discovered
and connected but failed in StartStreaming with BadStateError. OpenMuse 0.1.8
also connected, decoded 150 EEG samples and disconnected, reporting firmware
3.1.29. muse-js reached the device but requested an absent legacy characteristic;
an Athena protocol-support gap remains a potential blocker to investigate.
See [plain-language method results and next checks](bluetooth/README.md).
The application now owns a pinned OpenMuse/Bleak child process with bounded
events and explicit transport provenance. A real 60-second API/WS session
received 15,252 four-channel EEG samples and cleaned up. The ten-minute synthetic
trial passed. The requested ten-minute hardware trial ended early with Bluetooth
connection loss after 129,546 samples; cause unconfirmed. A subsequent dashboard
reconnect displayed EEG and disconnected cleanly; a later 120-second trial also
lost Bluetooth after 16,748 observed samples. Final results are recorded in
[verification](PLAN-VERIFICATION.md). Contact quality, physical packet loss and
clock accuracy remain unvalidated. [Recommended path and annotated tree](bluetooth/recommendation.md)
and [precise scenario gaps](testing/scenarios/README.md).
The current macOS 12.7.6 controller selects
CommandLineTools rather than full Xcode; the 8.0.9 sample requires macOS 13.5.
No original sample build or launch is claimed. The user reboot interrupted
Xcode 14.2 installation. Its verified installer is now cached locally and
Apple's extraction completed. The apply then stopped at signature verification:
`invalid resource directory (directory or signature have been modified)`.
The missing original resource manifest and resolver were recovered from the
verified installer and restored; full deep verification still fails and scoped
lookup reaches the license gate. First-launch/selection remain pending. See [priority and readiness actions](VALIDATION-GATES.md).
The installer is verified on the public share and the Downloads duplicate has
been removed. Phone Bluetooth must be
off explicitly; Airplane Mode alone does not prove isolation.

[Setup and commands](LABS.md) · [Execution evidence](PLAN-VERIFICATION.md) ·
[Native remaining work](../native/macos/README.md) · [Linux](LINUX-PORT.md).

Product direction now treats historical SDK preparation/builds as developer
tooling. The five-row table is not a product capability matrix; no expandable
rows or build-system expansion is planned. [Decision and showcase write-up](PRODUCT-DIRECTION.md).

Research update: [community register](COMMUNITY.md), [connection/power findings](bluetooth/sustained-connection-research.md)
and [processing examples](EXTERNAL-RESOURCES.md) now separate checked sources,
unmerged proposals and unverified candidates. Latest N10 failed before acquisition
because discovery did not yield exactly one candidate; that is not an observed
in-stream dropout. [Upstream integration review](testing/UPSTREAM-INTEGRATION-REVIEW.md)
records adapted tests, and recent-run UI explanations distinguish decoded samples,
operation duration and capture success from signal-quality validation.

The dashboard now reports one configured acquisition runtime/version row with
lightweight selected-sample build status; Prepare/Build buttons are removed.
The optional upstream reconnect CLI is isolated under
`lab/experiments/openmuse-reconnect/`; its local normal-exit correction has five
synthetic wrapper checks, while full streaming/recovery integration remains
unvalidated. Activity-labeled capture is now implemented under the clarified approval: dashboard
point/range markers, timestamp corrections, local files and indexed CSV extraction.
[Capture usage](ACTIVITY-CAPTURE.md) documents storage, backups and remaining validation.

[Capability run index](../lab/experiments/README.md) now groups each addition by
source, related files, individual commands and remaining checks. The baseline/
reconnect experiment selector verifies pinned source hashes and shares the device
lease; it does not switch the dashboard transport. Live reconnect remains deferred.
[Krigolson review](KRIGOLSON-REVIEW.md) recommends retaining Athena acquisition
and adopting event/condition methodology selectively; LSL interchange and outcome
analysis remain proposals.

Activity Observation Review passed its portable software checks against the approved
[first-pass plan](brain-model-research/FIRST-PASS-IMPLEMENTATION.md): configurable
presets, multiple labels/history, bounded private waveform/PSD/alpha review and
saved report reopening. The live technical check received 3,048 samples from
four channels and created/reopened a report without printing values. This was
technical validation, not a claim that the user's named activity occurred or
that contact/timing/units are validated. [Operator guide](observations/README.md).

The Bedroom BCI study now covers the original five-part series, its workflow,
source-code caveats and the author's later corrections: [study](studies/bedroom-bci/README.md).
No historical classifier or new acquisition dependency was imported. A later
read-only check found no saved `invisible_light_manipulation` marker in this
checkout and no reachable development API; the user's recent dashboard click
therefore remains unconfirmed. Selecting a checkbox alone does not save a marker.

Final current portable results: 205 Python tests passed (four physical-validation
contracts skipped), 65 frontend tests passed and six browser scenarios passed;
quality checks and production build passed. The development servers were restarted
on ports 8000/5173 after the unavailable-API probe. This was service availability,
not an observed SQLite write lock. User activity capture and contact/timing/native
acceptance remain separate open validations. Concurrent access enhancements are
[planned](plans/2026-11-24--observation-workflow/PLAN.md), not silently guaranteed.

Live-preview refinement: centered display and selectable half-range now make
small changes visible, while clipping/missing counts explain display limits.
Original samples and analysis are unchanged. The [design-review table](dashboard/DESIGN-REVIEW.md)
records available versus proposed tools/workflow stages and a 30-minute agenda.
Current frontend scope: 72 tests and six browser scenarios passed, plus frontend
quality/build checks. No contact/timing or native acceptance claim is added.

The [later CNN/EEGNet article review](brain-model-research/EEGNET-CNN-REVIEW.md)
now cross-references the original study and tool table. Primary ARL code is pinned
and inspected; channel/time/rate and session-calibration requirements remain
research gates. No pretrained detector, weights or training runtime was installed.


Bookmark continuity/recovery update: open recordings accept one-click point
observations during EEG gaps, with explicit save acknowledgment and nearby saved
EEG context at save time. Saved range labels, apply-to-open-range, timestamp
explanations and override reset clarify long observations. Restore / Reconnect
checks backend ownership before new discovery/start and never silently restarts
recording. [Operator guide](observations/BOOKMARKS-AND-RANGES.md). A scan during
this work found no Muse advertiser; physical reconnection remains unverified.


Visualization Workspace (Phases 0–4 accepted; Phase 5 has `F26–F32` and `C26-B`
resolved in Cycles 023–028 with `F33` (`partially_resolved` / `C28-C`) and `F34`
(`open` / `C28-A`/`C28-B`) remediated awaiting Cycle 029 verification; Phase 6
`partially_verified` / pending original
`01 + 02 + 04 + 05` live acceptance): implemented under
[IMPLEMENTATION-PLAN.md](visualize-discussion/IMPLEMENTATION-PLAN.md) with
engine-independent typed signal/transform contracts, bounded DSP worker pool,
single-owner leases, logical saved experiments, and all 6 first-pass plugins
(`01 None Raw`, `02 Butterchurn` lazy-split, `03 Waveform`, `04 Spectrogram`
with full-pane Canvas2D fallback scaling, `05 Welch PSD & 5-Band`, `06 Dual
Delta` with `dual_delta@1.0.0`, real selected-range Welch-mean baseline caching,
off-loop `AF7+AF8` blink-sync candidate detection, and the
`ExternalWorkbenchBridge` seam). During the partial `2026-12-01` live MS-03
trial (`openmuse 0.1.8`, run `8fe691b769ca4a0c954d0241911a2daa`), capture
`9a507a1cc7834a7cb080d9f995a3d538` (`49.80 s`, `12,680` samples, labeled
`single-blink` + `triple-blink`) was recorded and saved/reopened in `Loop ON`
mode (`phase 6 live trial`, `e2cf2f6319334ebe9a8baa9d1a3564e4`); off-loop
`sync-candidates` kept returned peaks `confirmed: false` and no candidates were
returned in `15–49.8 s`. Because WebGL2 was unavailable in the user's browser
tab (`02 Butterchurn` isolated via `PaneErrorBoundary`), simultaneous live
4-pane acceptance remains pending (`[ ]`), and run
`8fe691b769ca4a0c954d0241911a2daa` subsequently ended in `status: "failed"` at
`1,005,400` packets (`2026-12-02T02:45:59.646902Z`, cause undetermined).
Hardware validation gates (`N13`, `N14`, `N17`) remain open and disclosed in
every pane's `ⓘ` popover.


## DOE-96 — Cycle 005 accepted, 2026-12-16

Independent Cycle 005 (`2026-12-16T13:04:08-06:00`) accepted the narrowed software inactivity/binding fix; F05–F08 are resolved. F01–F04 remain resolved for prior planning/scope. See the [packet](plans/2026-12-16--doe-96-visualizer-eeg-input/README.md) and reviewer log. Acceptance covers documented synthetic and recorded-browser evidence; the reviewer inspected the 42-row/206-assertion v7 receipt and logic without rerunning real EEG. No additional corrective coding is requested.

Physical N13/N14/N17/N18 gates, unimplemented precision instrumentation and DOE-102 research remain open. See [VALIDATION-GATES.md](VALIDATION-GATES.md) for the unimplemented timing/queue checks. Documentation closeout is complete; no new tests or numbered review cycle were run. Next actor: Josh; wait for the next instruction.

DOE-96 deferred physical inactivity validation is tracked in [DOE-103](https://linear.app/doesitscript/issue/DOE-103/validate-visualizer-inactivity-with-a-physical-muse-headband). Synthetic and recorded-EEG checks do not establish live physical-headband acceptance.
