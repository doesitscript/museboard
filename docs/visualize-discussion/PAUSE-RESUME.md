# Visualization work — pause and resume checkpoint

## 2026-12-09T06:33:39-06:00 — User-requested pause

The user is pausing this feature and asked Codex to preserve enough context to
resume later. **Do not resume implementation, verification suites, or a live
trial merely because this note exists. Wait for the user to resume the work.**
This is a conversation checkpoint, not a new verification cycle or acceptance.

### Where the work stands

The goal is a modular visualization workspace: interchangeable sources,
transforms and renderers; independently configured panes; saved experiments;
and experimentation with raw, recorded and calculated signals. The six initial
renderers are Raw, Butterchurn, Waveform, Spectrogram, PSD/5-Band and Dual Delta.
They are the initial roster, not an architectural limit. The broader data tools
in the original discussions remain reference/deferred work, not prerequisites
for closing this visualization delivery.

| Scope | Recorded status at pause |
| --- | --- |
| Design and Phases 0–4 | Previously accepted; preserve F01–F25 and those outcomes. |
| Phase 5 portable software | Implemented, **not independently accepted yet**. F26–F32 and C26-B resolved; F33/F34 have newer author-side remediation awaiting Codex Cycle 029. |
| Phase 6 live acceptance | Partially verified; original full four-pane trial remains unchecked. |
| Next actor when resumed | **Codex reviewer**, verifying Antigravity's Cycle 028 remediation in Cycle 029. |

Read these authoritative records in order:

1. Repository [AGENTS.md](../../AGENTS.md) and its required project guidance.
2. Codex [Cycle 028 review](DESIGN-REVIEW-FEEDBACK.md#2026-12-09t053128-0600--cycle-028--independent-c27-ac27-b-verification-f33-and-multi-pane-persistence-finding-f34), timestamp **2026-12-09T05:31:28-06:00**.
3. Antigravity [response log](ANTIGRAVITY-DESIGN-RESPONSES.md), section **2026-12-09T06:24:24-06:00 — Cycle 028 Phase 5/6 Remediation**. Its final subsection contains the detailed **FOR CODEX — Cycle 029** return prompt.
4. [Implementation plan](IMPLEMENTATION-PLAN.md), [master contract](SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md), [project status](../STATUS.md), and relevant first-pass specifications.

### What still needs independent verification

- **F34 / C28-A:** Multi-pane detached Save/Reopen previously aliased separate
  snapshots using local `src-1`/`tx-1` identifiers, collapsing distinct captures,
  windows or playback groups and losing offsets. Antigravity reports effective
  source/transform identity fixes, while preserving intentional identical sharing.
- **F34 / C28-B:** Reopened timing/lineage previously included unrelated panes
  from the whole experiment. Antigravity reports root-reachable DAG pruning and
  per-root window/group/offset reconstruction, including nested graphs.
- **F33 / C28-C:** A full fresh browser gate previously failed. Codex Cycle 028
  recorded **9 passed / 1 timeout**, then **8 passed / 2 failed**: Phase 5 stayed
  `ready/gapped` with `Frames: 0`, and the Butterchurn scenario timed out. Host
  load alone was not an established cause. Antigravity reports correcting false
  gap detection caused by host arrival jitter, preserving real sample-clock and
  host-gap handling, and obtaining a subsequent **10/10 E2E pass**.

These latest fixes and successes are **author-reported, not independently
reverified by this pause note**. Preserve both the failed pre-fix evidence and
the later reported pass; do not describe either as the only history.

Antigravity's Cycle 028 receipt reports: check:all and build passing; Python
217 passed / 4 skipped, zero warnings, approximately 89% coverage; frontend
218 tests / 48 files with 86.63% statement coverage; focused Python 19/19 and
frontend 21 tests passing; E2E 10/10 with one expected injected pane fault and
zero unexpected browser errors. Fresh verification is required on resumption.

Relevant paths include `experiment-snapshot-helpers.ts`,
`experiment-serializer-helpers.ts`, `pane-clock-types.ts` and
`experiment-detached-multipane.test.ts` under `frontend/src/visualization/`,
plus `backend/visualization/transforms/delta.py`, `delta_baseline.py` and
`backend/tests/visualization/test_c24_phase5_remediations.py`.

### Binding user decisions and remaining live work

- **UD-01a:** Defer custom dynamic normalization, extra smoothing and onset
  controls. Keep truthful read-only Butterchurn processing disclosures.
- **UD-02:** Within a pane, same-capture inputs use one capture cursor and their
  overlapping selected window: `[10,30] + [20,40] -> [20,30]`. Reject disjoint
  windows or conflicting offsets without discarding selections. Different
  captures retain independent origins at a uniform playback rate, with
  coordinated transport and input traceability. Apply upstream rules to derived
  signals. Independent panes may use different windows/groups/offsets.
- Preserve arbitrary declared input slots, independent pane ownership, bounded
  resources, lazy vendor chunks, consumer survival after producer closure and
  monotonic Spectrogram frame telemetry.
- Phase 6 still requires the original authorized live combination: **01 Raw +
  02 Butterchurn with active WebGL2 + 04 Spectrogram + 05 PSD/5-Band**, visible
  N13/N14 caveats, continuity during switching/evicting/closing, a labeled
  triple-blink capture, saved/reopened Loop ON experiment and clean completion.
  The earlier partial trial lacked active Butterchurn WebGL2 and a later session
  failed for an undetermined reason. Synthetic tests do not satisfy this gate.
- N13 timing/loss/scaling, N14 contact quality and N17 sustained connection
  remain open. Preserve their disclosures without silently expanding this
  delivery into every hardware research question. Blink candidates are
  exploratory/unconfirmed; a trained blink model is not a prerequisite here.

### How to preserve and resume the two-AI process

Codex independently inspects/retests and owns append-only
`DESIGN-REVIEW-FEEDBACK.md`. Antigravity implements corrections and owns
append-only `ANTIGRAVITY-DESIGN-RESPONSES.md`. Keep finding IDs and distinguish
author claims from reviewer dispositions. The user carries prompts between
chats. Do not ask Antigravity to impersonate Codex or independently certify its
own changes. Every substantive reviewer cycle ends with an explicitly addressed
Antigravity handoff; each implementation response ends with a Codex return
prompt. If no software blockers remain, issue a closing handoff separating
Phase 5 acceptance from pending live acceptance.

The user recently asked why the loop was taking so long. That was an
**information-only question**, explicitly not permission to adjust scope or
process. The explanation distinguished real progress from inefficiencies:
local fixes missed combined workflows, integration tests exposed new failures,
regressions and host-load complications prolonged browser verification, and
some earlier prompts confused the recipient. Do not lower acceptance criteria,
reopen resolved findings without evidence, or promise a number of cycles.

Use the existing full Cycle 029 return prompt in Antigravity's response log;
do not restart design or repeat Cycle 028 implementation by default. Optional
portable workflow reference: [draft human-relayed review skill](../plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md).

### Checkout and evidence snapshot

At the final checkpoint inspection, this checkout was on **`main`**, HEAD
**`e7232b02b94fc06f74d8a907fd27ab7e243c6478`**, titled
`WIP(visualization): remediate Cycles 026-028 (F33/F34) and pause before Codex Cycle 029`.
Local branch `DOE-87/phase_5_f33_and_phase_6_live_acceptance` pointed to the
same commit. These are observed references, not instructions to checkout,
reset, merge, commit or push. Reinspect Git state when resuming. This Codex
checkpoint turn did not create that commit or switch branches.

Protected-file SHA-256 values observed before adding this note:

```text
DESIGN-REVIEW-FEEDBACK.md  3d0e315c7c8054bd666c2ad191ba68b85e43391a05b78b75e5e2d04c52e0e4d5
ANTIGRAVITY-DESIGN-RESPONSES.md  907e90c128e6fd357850b437357f61e1dced1ffee88979f7ba017b0d7c3e7e69
data/museboard.sqlite  d9a3cf3a6c97dab3d431b5e84da63596d95554a7d59656cbe2d9e832cbbcf73c
```

Personal signals remain in ignored local storage; do not copy them into docs,
prompts or fixtures. Temporary diagnostic folders may disappear. Cycle 028
records its probes under
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle028-te4s79ei/`;
check existence before reuse and reconstruct from durable reproduction cases if
needed, reporting unavailable historical artifacts honestly.

On a user-requested verification resumption, use Node **24.21.0** (historical
PATH `/Users/joshc/.nvm/versions/node/v24.21.0/bin`) and
`UV_NO_SYNC=1 UV_OFFLINE=1`. Run probes, check:all, build, focused regressions and
full E2E sequentially with isolated temporary DB/capture roots; record actual
coverage, warnings, failures, expected faults, unexpected browser errors and
server teardown diagnostics separately. Preserve personal recordings and
manifests. Do not access hardware, change production services, install/upgrade
dependencies, commit or push without the applicable explicit user authority.

### Copy into a new Codex chat when ready

```text
Resume the paused MuseBoard visualization reviewer loop in
/Users/joshc/develop/museboard. Read AGENTS.md and
docs/visualize-discussion/PAUSE-RESUME.md, then inspect the current Git state
and newest entries in both review logs before acting.

At the checkpoint, the next task was independent Codex Cycle 029 verification
of Antigravity's Cycle 028 remediation (F34 / C28-A and C28-B; F33 / C28-C).
If no newer review supersedes it, follow the full FOR CODEX Cycle 029 return
prompt at the end of the 2026-12-09T06:24:24-06:00 response in
docs/visualize-discussion/ANTIGRAVITY-DESIGN-RESPONSES.md.

Do not modify application code or Antigravity's log, access hardware, change
production services/dependencies, commit or push. Preserve recordings and
accepted decisions. Append your independent review and end with a correctly
addressed Antigravity handoff. Phase 6 live acceptance remains separate.
```
