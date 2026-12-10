# DOE-89 — full telemetry capture and open derived analytics — reviewer feedback log

## Standing instructions

- Repository / feature packet: `/Users/joshc/develop/museboard` / `/Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents`.
- Goal: review and, only after explicit user approval, independently verify DOE-89 phases 1–4: additive supported telemetry producers, private multi-stream recording and transparent derived analytics.
- Non-goals: DOE-90's bounded admin hub; DOE-91's NiceGUI + Lichtblick surfaces and Phase 5 display/export integration; unrelated visualization remediation; exact proprietary scores, clinical/causal interpretations, training, automatic reconnect, SDK installation or transport replacement.
- Plan/specification sources: this packet's `PLAN.md` and `README.md`; `docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/PLAN.md`; `docs/MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md`; `AGENTS.md` and its required documents; `docs/bluetooth/VALIDATION-TODO.md`, `docs/VALIDATION-GATES.md`, `docs/ACTIVITY-CAPTURE-DESIGN.md`, `docs/visualize-discussion/SIGNAL-COMPATIBILITY-MASTER-PROPERTIES.md` and current code. Linear DOE-88/89/90/91 descriptions, comments and dependencies govern delivery accounting. Do not treat historical prose as current implementation evidence.
- Reviewer / implementer: Codex, independent Reviewer/Coordinator / Antigravity, Implementer. The human carries prompts.
- Reviewer log / implementer log: `/Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/REVIEW-FEEDBACK.md` / `/Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md`.
- Skill reference: `/Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md`; handoffs: `/Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/references/handoffs.md`. Initialized from its two log assets.
- Current phase / authority / provenance: Cycle 001 design review, authorized by the user's 2026-12-09 bootstrap request and follow-up confirming the reviewer role. Codex may write reviewer artifacts; Antigravity's next pass is design/plan refinement only. Source PLAN status requires reviewed design approval before implementation. No DOE-89 implementation approval is recorded. Neither AI grants it.
- Protected resources: unrelated dirty work, personal recordings/derived reports, metadata databases, active sessions, default transport/single hardware owner, original sample/click timestamps, marker revisions/open ranges, four-channel samples/CSV and saved review identities.
- Allowed changes/checks: reviewer-owned logs only for this bootstrap; read-only source/Linear/Git inspection and bounded static documentation checks. Next implementer may amend this packet's design documents and its response log. No application/test code, installs, hardware, model calls, service changes/restarts, production mutations, commit/push or Linear writes now.
- Verification environment: local checkout; no application imports/constructors or test server started. Future implementation checks require isolated disposable database AND recording roots, inspected for side effects first. Hardware requires fresh authorization covering the trial.
- Timezone: America/Chicago; ISO timestamps with offset (December 9 uses -06:00).
- Transport: human-relayed copy-and-paste prompts; no automatic orchestration or agent spawning.
- Delivery sequence: DOE-89 → DOE-90 → DOE-91; this loop covers DOE-89 only. Track 3 is binding UD-01 below.
- Latest cycle: 001; verdict `changes_requested`; next actor Antigravity for design refinement. F01–F08 remain open.
- Later closeout: only after DOE-89 is independently accepted by Codex, update relevant docs and Linear with fresh obligation-to-evidence results and remaining hardware obligations, then give the user the ready-to-paste DOE-90 kickoff carrying the verified producer contract/revision, evidence, relevant docs and awareness that DOE-91 follows. DOE-90 must likewise hand off to DOE-91. Do not start downstream work automatically. Missing required hardware evidence keeps the issue open unless the user explicitly accepts moving that obligation; report the exact blocker.

The reviewer owns this log; the implementer owns its response log and authorized
plan/code changes. Both append timestamped entries and preserve history. Never
substitute an author claim for reviewer acceptance or either AI's acceptance
for user authorization. Recover current authority from actual user decisions,
not an old design-only paragraph after implementation has been approved.
Record later authority changes below and reference them from current entries.

## User decisions and authorization history

- **UD-01 — 2026-12-09 (decision date; exact original selection time not supplied), recorded 2026-12-09T06:48:20-06:00:** the user selected **Track 3: NiceGUI AND Lichtblick**. Source: explicit binding decision in this conversation, corroborated by current DOE-88/91 and both source plans. No superseded decision recorded. Do not re-ask track selection. This is product direction, not DOE-89 implementation/hardware approval.
- **Authorization record — 2026-12-09T06:48:20-06:00:** user authorized initializing the two logs and independent Cycle 001 design review; clarified after an interruption that Codex remains Reviewer/Coordinator. Next design-refinement handoff is allowed; application implementation awaits explicit user approval after design readiness.

## 2026-12-09T06:48:20-06:00 — Cycle 001 — DOE-89 phases 1–4 design review

**Verdict / next actor / current authority:** `changes_requested` / Antigravity /
design refinement only. No application implementation is approved. Design readiness
must later be reported as `ready_for_user_implementation_approval`, followed by the
user's explicit approval. No slice is accepted as implemented in this cycle.

**Reviewed inputs and source state:**

- HEAD `e7232b02b94fc06f74d8a907fd27ab7e243c6478`. At review start the only dirty paths were modified `docs/visualize-discussion/IMPLEMENTATION-PLAN.md` and untracked `docs/visualize-discussion/PAUSE-RESUME.md`; neither belongs to this loop.
- Current packet PLAN/README, dashboard PLAN, full telemetry audit, AGENTS and required SPEC/TECH_STACK/CODE_STANDARDS/PROCESS/BRAND/STATUS/root PLAN/PRODUCT-DIRECTION/VALIDATION-GATES; UPCOMING_FIXES, RESOURCE-INDEX, Bluetooth README/TODO, capability map, capture design and relevant master signal contracts.
- Linear read live: DOE-88 Backlog (parent), DOE-89 Todo (child; blocks DOE-90), DOE-90 Backlog (child; blocked by DOE-89, blocks DOE-91), DOE-91 Backlog (child; blocked by DOE-90). All four comment listings returned empty, `hasNextPage=false`. DOE-85 is related downstream research, not a prerequisite. No Linear mutation.
- Current `backend/acquisition/{protocol,openmuse_packets,openmuse_session,openmuse_worker,worker_io,service,api}.py`; capture writer/manager/models/samples/API; analysis spectral/models/review; visualization event_bus, Welch transform, bridge and blink candidate seam; frontend acquisition API/decoder; relevant existing acquisition/analysis tests; root manifests/scripts, ignore rules and Playwright isolation configuration. Source inspection only.
- Installed pinned OpenMuse parser source inspected as text, not imported/executed: `.venv/lib/python3.12/site-packages/OpenMuse/decode.py` and relevant `muse.py` sections. Root manifests pin `a9be252188321e269537eabf609bc207be293f8c`; this review did not independently hash the installed package against upstream.
- No implementer response exists yet. Prior visualization findings/UD IDs belong to that separate packet and are not closed or superseded here.

| ID | Severity / blocking? | Disposition | Evidence / required outcome |
| --- | --- | --- | --- |
| F01 | High / blocks design readiness | open | PLAN leaves AUX shape undecided; strict worker/legacy frontend and four-channel review boundaries need one versioned compatibility/producer contract. |
| F02 | High / blocks design readiness | open | Timing/counter preservation lacks identity, reset/wrap/reorder/loss semantics and distinction from host/consumer drops. |
| F03 | High / blocks design readiness | open | Additional file names alone do not define capture startup, bounds, failure/flush/recovery, manifest/read/export or rollback behavior. |
| F04 | High / blocks design readiness | open | Raw-debug opt-in/control/privacy lifecycle is undefined; raw/control events would otherwise follow the ordinary retained/WebSocket path. |
| F05 | High / blocks design readiness | open | Live/offline normalization and windows differ; score formula/baseline/report versioning and numerical acceptance are unspecified. |
| F06 | High / blocks design readiness | open | Artifact/contact candidates have no executable mathematical definitions, alignment/gating or reuse contract. |
| F07 | High / blocks design readiness | open | No pinned 0x53 layout/fixture basis; raw parser and CONTROL framing need bounded malformed-input rules before new producers depend on them. |
| F08 | Medium / blocks design readiness | open | Need complete obligation/owner/acceptance matrix and separate proposed physical protocols, evidence status and approval gates. |

### Findings and impact

**F01 — choose additive compatibility and publish the producer contract.**
PLAN lines 97 and 118 leave widening EEG versus auxiliary side data open.
`backend/analysis/models.py:16` and `review.py:96` enforce at most four channels;
simply emitting eight into samples would break review. `protocol.py:30,88`
uses strict schema-v1 models and a closed event union; `frontend/src/api-decode.ts`
rejects unknown event types and `api.ts` reports the error. `acquisition/api.py`
currently streams every retained event. Existing native LibMuse messages must
remain decodable too.

Required outcome: select and document the primary/AUX event and file shape,
version/default strategy, channel order/units/rate provenance, finite-value and
size limits, source run/capture identity, optional metadata and unknown/stale/
unsupported states. Identify each adapter/worker/service/reader/frontend seam
and whether new types are filtered from legacy subscriptions or decoded there.
Define the consumer-neutral raw/derived producer hook and lifecycle for DOE-90,
independent of its future hub and UI packages. Preserve four-channel samples,
CSV, marker semantics and old immutable report reopening/digests.

Proving checks to specify now: old EEG/native messages and old saved report
without added defaults reopen unchanged; new AUX plus interleaved telemetry
cannot cause old UI decoding errors, change primary channel order or inflate
EEG sample counts/readiness. Mixed/non-EEG traffic must not satisfy the existing
first-EEG/event-timeout contract. Implementation/test execution waits for approval.

**F02 — define clocks and discontinuity evidence without equating counters to loss.**
PLAN lines 102 and 108 jump from metadata to exact packet-drop/QUANTIZATION
replacement and N13 satisfaction. The installed parser attaches one packet's
metadata to multiple decoded samples, uses nullable `subpkt_index` for the first
subpacket and wraps 8-bit counters. Its source notes repeated/inverted device
times. Current EEG `timestamp_us` counts decoded samples; host recording elapsed
time and browser click UTC are different clocks. Neither raw ticks nor worker
`sequence` alone prove missing physical EEG samples, compression quantization,
or calibration.

Required outcome: define packet, subpacket and sample identities, counter scope
(including characteristic/sensor), null semantics, width/wrap/reset epochs,
duplicate/reorder handling, ambiguous gaps and tick-to-time provenance; preserve
arrival order/raw coordinates rather than silently repairing signals. State
which discontinuities are observed/inferred/unknown. Keep hardware loss,
worker-output failure, capture incompleteness and visualization/admin drops
separate. Preserve existing marker/capture elapsed clocks; specify how physical
gap evidence invalidates derived windows even when the nominal sample counter
continues. Correct the unsupported claim that counters replace QUANTIZATION.

Proving checks: one packet containing multiple streams/samples is counted once
at the right scope; first-subpacket null, counter wrap/reset, duplicate/reorder,
clock wrap/inversion and an ambiguous long gap produce the declared statuses
without invented measurements. N13 still needs independent reference/tolerances.

**F03 — specify the complete multi-stream capture lifecycle.**
`capture/writer.py:22,48,99` owns one bounded EEG writer and visible overflow;
`manager.py:53,329` recovers/indexes only samples and has one manifest path.
The draft adds file names but no AUX destination, stream schema/version, per-stream
counts/clock identity, error policy or multi-file recovery contract.

Required outcome: specify opt-in start and no writes before start; a common
capture-relative host origin, handshake-snapshot attribution, optional stream
availability, file/manifest versions and per-stream counts/completeness/errors.
Choose numerical queue/byte limits and overflow policy for DOE-89's own worker,
writers and analytics, separating durable recording failure from optional
consumer drops (DOE-90 hub capacities remain its scope). Define partial startup,
disk/queue failure, stop/disconnect/final flush, timeout, crash/partial-tail reopen,
multiple captures per connection and restart behavior without hidden continuation.
Describe bounded readers and what reopen/export DOE-89 proves versus DOE-91's
additional export integration; assign every obligation without dropping it.
Specify atomic manifest updates, compatibility/backup steps if schema changes
are needed and disable/remove behavior that retains data.

Proving checks: mixed-rate capture/reopen with exact per-stream counts; absent
and unsupported streams; second recording in one run; injected open/write/
overflow/flush errors and truncated tails preserve readable valid prefixes and
explicit incomplete states. Old CSV/range exports and marker revisions survive.

**F04 — make debug privacy and command authority concrete.**
PLAN Phase 2 asks for a UI/API toggle, while DOE-91 owns admin UI/control
presentation. The existing worker `Controls` accepts stop/disconnect only.
Service `_observe` retains every native event and its WebSocket publishes them;
adding raw hex/CONTROL to the union could expose it through the normal dashboard
even though file paths are ignored. Ignore rules already cover recordings/data,
but they do not constrain event routing, alternate configured roots or logs.

Required outcome: assign DOE-89 the producer/storage command contract and DOE-91
its selected UI. Define default-off state, allowed transitions (including before
handshake, between recordings, stopping and reconnect), worker propagation,
authoritative acknowledgment, failures and no hidden new recording/owner.
Specify safe allowlisted CONTROL metadata versus full JSON/raw undecoded bytes,
which require explicit debug consent and local ignored storage. Specify routing/
retention/subscription exclusions and sanitized errors so normal UI, logs,
Linear, prompts and fixtures never receive real dumps. Include file permissions,
path/symlink policy, storage-root Git/mirror safeguards and bounded debug-byte
growth without automatic deletion of personal files.

Proving checks: disabled mode produces/retains/writes no raw debug payload;
enabled debug is confined to the chosen recording and permission boundary;
toggle failure does not falsely acknowledge saving; reconnect resets the stated
state; CONTROL identifiers/unknown private fields never leak into ordinary
snapshots/errors. Use synthetic fixtures only.

**F05 — choose reproducible math and preserve old review meaning.**
Offline `analysis/models.py` fixes 1024-sample windows/512 hop, alpha 8–13 Hz
normalized by 1–40 Hz, `activity_summary_v1` and schema-v1 report hashes.
Live `visualization/transforms/welch_psd.py:51,65,67,156` defaults to 256/32
and divides by the sum of five 0.5–100 Hz bands. “Align” does not decide these
differences; modifying v1 defaults can invalidate old reports or silently
change scientific meaning.

Required outcome: name/version the shared spectral definition, band edges/
integration boundary rules, window/hop/detrend/PSD units, denominator and
aggregation. Keep legacy alpha semantics and saved identities readable;
introduce new versioned output deliberately where needed. Specify the exact
session-score formula, input (absolute/relative/log), baseline enrollment and
window/count, causal update/freeze policy, minimum data, constant baseline/
zero-power/flat/gap/stale behavior, reset scope and saved provenance. Define
live/offline comparisons using the same windows, parameters and historical
baseline state (no future-data leakage). Decide whether capture-derived output
is persisted or regenerated, and how it remains removable. State how live
analytics run without any open Visualization Workspace/browser and without DSP
in acquisition callbacks.

Proving checks: pure tones, mixed edge frequencies, scale invariance of relative
power and quadratic absolute-power scaling; gap/flat/zero cases; deterministic
baseline evolution and reset; matching live/offline windows within stated
numerical tolerances; old report reopen and alpha regression.

**F06 — define artifact/contact candidates and their limitations.**
Phase 4 names blink/jaw/head-motion/contact but has no algorithm, thresholds/
units, windowing, temporal join or missing-input policy. Current
`backend/visualization/sync_anchors.py` already implements off-loop AF7+AF8
unconfirmed blink candidates; it is not a general artifact/contact validator.

Required outcome: give each candidate a transparent versioned formula,
parameters/thresholds, required channels and rates, window/hop/refractory rules,
and numerical positive/negative examples. Define EEG/IMU/0x53 alignment using
F02's clocks, staleness limits and behavior when a stream/clock is absent,
unvalidated or unalignable. State reuse versus separation of the existing
blink-sync seam; do not duplicate/alter its accepted contract unintentionally.
Store candidates/quality evidence separately from raw signals and operator labels,
with null/unknown versus false distinguished. No inferred headband-on/good-contact
claim or vendor-equivalence claim before the appropriate physical evidence.

Proving checks: labeled synthetic pulses, sustained muscle-like and motion inputs,
non-events, missing/stale/flat/gapped channels and threshold edges. These establish
algorithm behavior only; N14 needs separately agreed fit/lift/reference/motion
trials and measured acceptance.

**F07 — establish the decoder's trusted bounds and source evidence.**
The draft says “community muse-rs” without a URL/revision/layout/units or
authoritative fixtures. Installed OpenMuse marks 0x53 Unknown and drops it.
Its `_parse_packets` loops with `offset += pkt_len` and does not first reject
a declared zero length (source-inspected potential non-progress loop), while
short declared headers can reach indexed/unpack access. The wrapper validates
decoded results after calling that parser. This review did not execute malformed
payloads. A brace-only CONTROL reassembler also needs rules for quoted braces,
escapes, fragmentation and limits.

Required outcome: research and cite the exact 0x53 source URL + pinned revision,
licensing/adaptation status, bit layout/channel units and known uncertainties;
record a safe unavailable outcome if evidence is insufficient. Specify bounded
prevalidation/traversal before upstream parsing, handling unknown tags, truncated/
variable-length 0x88, mixed notifications and malformed lengths. Do not edit
installed vendor code as a “fix.” Define CONTROL framing (including any transport
prefix), incremental UTF-8/JSON/string handling, byte/depth/message/time limits,
resynchronization and reset on disconnect, plus safe error behavior that cannot
corrupt valid primary EEG or log private bytes.

Proving checks: zero/short/oversized/truncated lengths terminate within a bounded
test timeout; valid EEG following rejected traffic still decodes under the chosen
policy; 0x53 minimum/maximum/signed/endian/layout fixtures have known expected
values and provenance; fragmented/coalesced CONTROL objects, escaped quotes/
braces, malformed UTF-8 and overflow recover or fail explicitly. Sanitized
reference fixtures and TODO N18 synthetic fixtures are labeled separately;
neither proves physical 0x53 meaning or contact.

**F08 — make the implementation and acceptance packet reviewable.**
The roadmap has no complete obligation-to-design/test/evidence matrix, and
some statements overclaim current capability or conflict across phases:
Phase 2 UI toggle versus DOE-91 ownership, pressure classified unavailable yet
Phase 3 promises to settle its presence, exact loss/N13 claims, and “SciPy/MNE
already installed” versus root manifests declaring NumPy/SciPy, not MNE.
Old `backend/tests/labs/` references are stale; current tests are in
`backend/tests/acquisition/`.

Required outcome: reconcile every phases 1–4 and audit-row obligation to current
code, proposed owner, exact schema/algorithm/design section, meaningful acceptance
case, planned command, evidence class and pending/unsupported/gated disposition.
Keep hub/UI/Phase 5 work assigned to DOE-90/91. Correct unsupported claims in
this packet; identify necessary upstream audit corrections for later doc closeout.
Add an implementation sequence/rollback and a checklist with no fabricated passes.
Specify proposed physical N13 timing/loss/scaling and N14 contact protocols with
reference equipment, candidate tolerances, trial duration/labels and pass/fail
criteria to agree before a trial; retain N17/stability limits without a keepalive
rewrite. Design can become ready with future hardware tests still pending;
implementation acceptance and issue closure cannot bypass required evidence.

Proving checks: each original obligation has an accountable destination and
check; source/file/test names match the checkout; numerical acceptance is
measurable. Proposed hardware protocols remain explicitly unexecuted and require
authorization/reference agreement. No live trial is requested by this handoff.

### Verification

- Live Linear `get_issue(includeRelations=true)` and `list_comments(limit=100)`
  succeeded for DOE-88/89/90/91; every comment page was complete and empty.
- `git status --short`, `git rev-parse HEAD`, source/template reads and targeted
  `rg`/line-number inspection established the baseline above. Some exploratory
  grouped searches returned exit 2 for guessed historical file paths; locating
  current paths with `rg --files` and reading those files succeeded. No test
  execution failed, because no tests were run.
- `git check-ignore recordings/review-placeholder/optics.ndjson recordings/review-placeholder/control.ndjson recordings/review-placeholder/debug_raw_ble.ndjson data/review-placeholder.json` returned exit 0 and all four illustrative paths. No files were created there; this checks current default ignore rules only.
- Initial `git ls-files --error-unmatch` for the requested log names returned
  exit 1 because neither existed/tracked; a directory listing confirmed both
  absent before initialization.
- App suites/build/browser/hardware checks were not run: this is design review
  and Markdown-only bootstrap, with no executable feature under review.
  Existing test source was read, not counted as a fresh passing result.
- Session/capture APIs, databases and personal recordings were not read.
  Active-recording state is **unknown**; no runtime edit/reload/import/service
  action was performed. Before future backend-reloading edits, check current
  session and protect any active recording.
- N13/N14/N17 and physical TODO N18 obligations remain open. No discovery,
  connection or newly decoded hardware EEG result is claimed.
- Post-write static verification: `git diff --check` and `git status --short`
  returned exit 0. A read-only `python3` assertion script returned exit 0:
  exactly one Cycle 001, F01–F08 table rows, filled standing decisions/timezone,
  balanced fences, no template standing-field placeholders or trailing whitespace,
  and no fabricated implementer response. SHA-256 comparisons confirmed both
  unrelated dirty files and packet PLAN/README unchanged. Git status showed
  only the original two dirty paths plus the two new requested logs. These are
  artifact/preservation checks, not application or hardware acceptance.

### Preservation / sources checked

Only the two requested packet logs are written by this bootstrap; application,
source plans, manifests/locks, personal storage and unrelated edits are preserved.
The installed parser is inspected text only. No dependencies, transport changes,
hardware ownership, deployment, external messages, commits, pushes or Linear
updates are performed.

Review snapshot SHA-256 (public source documents only):

| Path | SHA-256 |
| --- | --- |
| packet PLAN.md | cfa993412cb605d60d0f336e83fd676ebb021fe8a63c2122a32235b00a67ad07 |
| packet README.md | d8081fdff278dbf29c730369bfbca80c8ecb2d77cf8aea063db7e0ee261edec3 |
| dashboard PLAN.md | 09861b5a620c61d945e1afa3649dcb3445f713c412590cd983d13dd8b0daf5d9 |
| telemetry audit | 3c4625682d3f85bf7fb4c373d62010e2ac544a9cebb9dd76354dc3abd129cce0 |

**Decisions needed:** no new product choice is required from the user now.
Antigravity should propose defensible technical contracts/formulas and report
genuine remaining decisions. The user's explicit implementation approval remains
a later gate; physical reference/tolerance agreement and hardware authorization
remain later prerequisites. UD-01 is settled.

### Copyable implementer handoff

```text
FOR ANTIGRAVITY — IMPLEMENTER

Work in /Users/joshc/develop/museboard on Linear DOE-89, “1/3 — Implement full telemetry capture and open derived analytics.”
Feature packet: /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents
You are Antigravity, the Implementer. Codex is the independent Reviewer/Coordinator.
The user relays prompts between us; do not spawn agents or automate messaging.

Read:
- /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md
- /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/references/handoffs.md
- /Users/joshc/develop/museboard/AGENTS.md and its required project documents
- Linear DOE-88, DOE-89, DOE-90, DOE-91, including current comments and dependencies
- /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/PLAN.md and README.md
- /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/REVIEW-FEEDBACK.md, standing instructions and the exact section:
  “2026-12-09T06:48:20-06:00 — Cycle 001 — DOE-89 phases 1–4 design review”
- /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md
- /Users/joshc/develop/museboard/docs/plans/2026-12-08--all-telemetry-admin-dashboard-research/PLAN.md
- /Users/joshc/develop/museboard/docs/MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md
- /Users/joshc/develop/museboard/docs/bluetooth/VALIDATION-TODO.md and docs/VALIDATION-GATES.md
Inspect the current relevant code read-only; do not assume the draft matches it.

Disposition: changes_requested. Authority is DESIGN REFINEMENT ONLY, from the user's bootstrap request and follow-up confirming Codex's reviewer role. No implementation approval exists for DOE-89.
Binding UD-01: the user selected Track 3, NiceGUI AND Lichtblick, on 2026-12-09. Do not re-ask.
Sequence: DOE-89 -> DOE-90 -> DOE-91. This loop covers only DOE-89 phases 1–4.

Refine PLAN.md/README.md and, if useful, add focused design/contract/acceptance documents inside this packet. Address all open findings using their detailed required outcomes and proving checks:
F01: choose the backward-compatible AUX/event/report strategy and versioned producer contract, including legacy WebSocket consumers.
F02: specify clocks, packet/subpacket identity, counter/discontinuity semantics and uncertain loss states without claiming N13 acceptance.
F03: specify bounded multi-stream capture, manifests, flush/failure/recovery, reopen/export ownership and reversible storage changes.
F04: specify default-off raw-debug command/ack lifecycle, privacy routing, CONTROL allowlisting and local storage safeguards; DOE-91 owns the admin UI.
F05: specify versioned spectral math/session-score baseline and live/offline equivalence while preserving old alpha/report identities.
F06: specify transparent artifact/contact candidates, multi-rate alignment, missing/stale behavior and reuse boundaries.
F07: research/pin the 0x53 reference and define bounded raw/CONTROL parsing, fixtures and malformed-input behavior.
F08: reconcile all phases 1–4/audit obligations to current code, owners, concrete acceptance/evidence and separate hardware protocols.

These are design deliverables, not instructions to implement tests or app code now. Recommend routine technical choices with reasons. Escalate only genuine consequential user decisions; hardware references/tolerances must be agreed before any later trial. Mark unknown research honestly. No evidence may be invented or acceptance silently removed.

Preserve unrelated edits (initially docs/visualize-discussion/IMPLEMENTATION-PLAN.md and PAUSE-RESUME.md), existing four-channel EEG/captures/CSV, marker originals/history/open ranges, saved review digests, default transport/single BLE owner, private recordings and any active session. Reinspect Git before editing.
Do not modify application code, tests, manifests/locks, services, personal data or the reviewer log. No installs, hardware access, production requests/mutations, restarts, model calls, commits, pushes, Linear updates or downstream implementation in this pass.

Verify document consistency, source/file references, the complete per-ID contract/acceptance coverage and Git diff/whitespace. Record actual commands/exits and limits; do not run app suites for prose-only changes or claim hardware validation. TODO N18 synthetic evidence never satisfies N13/N14/N17.

Append your timestamped response TO Cycle 001 in /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md. For F01–F08 report addressed, partially_addressed, disputed_with_evidence or blocked, with changed paths, design evidence, commands/results, skipped checks, remaining gaps and any user decisions needed. Do not close reviewer findings or declare acceptance.

End with one fenced, ready-to-copy Cycle 002 verification prompt for Codex using the skill's implementer-to-reviewer template. Fill your exact response timestamp/heading, changed files, IDs, evidence, unresolved items, UD-01 and design-only authority. Request independent inspection of actual files/diffs, scoped documentation verification, an appended Cycle 002 in REVIEW-FEEDBACK.md and the next implementer handoff. If ready, the outcome is ready_for_user_implementation_approval; neither AI starts coding without the user's explicit approval.

Later closeout: only after independent Codex acceptance of DOE-89, update relevant docs and Linear with fresh evidence and remaining hardware obligations, then produce the DOE-90 kickoff prompt carrying the verified producer contract/evidence and DOE-91 awareness. Missing required hardware acceptance keeps DOE-89 open unless the user explicitly accepts moving the obligation. DOE-90 must similarly hand off to DOE-91; do not start either automatically.
```


## 2026-12-09T07:14:19-06:00 — Cycle 002 — DOE-89 phases 1–4 design refinement verification

**Verdict / next actor / current authority:** `changes_requested` / Antigravity /
**design refinement only**. This entry supersedes the latest-cycle status in the
original standing instructions: latest cycle is now **002**. No implementation
or hardware approval is recorded. UD-01 (NiceGUI AND Lichtblick) and DOE-89 →
DOE-90 → DOE-91 remain binding. No product choice needs to be re-asked.

**Exact response reviewed:** `IMPLEMENTER-RESPONSES.md`, section
`2026-12-09T07:03:57-06:00 — Response to Cycle 001 — DOE-89 phases 1–4 design refinement (F01–F08)`.
“Addressed” in that response is an author claim; dispositions below are the
independent reviewer result.

### Reviewed inputs / current evidence

- Read the three new contracts in full, current packet PLAN/README, response
  and Cycle 001. Read skill/handoffs and AGENTS; reused the required project
  document reads from Cycle 001 after confirming the same HEAD and no diffs in
  AGENTS, SPEC, TECH_STACK, CODE_STANDARDS, PROCESS, BRAND, STATUS, root PLAN,
  PRODUCT-DIRECTION or VALIDATION-GATES. Rechecked relevant process/product/
  validation sections, dashboard plan and current production seams.
- HEAD remains `e7232b02b94fc06f74d8a907fd27ab7e243c6478`. Read-only Git checks
  show no tracked application, frontend, native or root manifest changes.
  New design contracts are untracked; they were read directly, not inferred
  from tracked diff statistics. Reviewed PLAN/README diff and source definitions
  for acquisition protocol/service/worker/adapter, capture store/manager/writer,
  v1 analysis and current Welch transform/frontend decoder boundaries.
- Live Linear DOE-88/89/90/91 still reports Backlog/Todo/Backlog/Backlog,
  unchanged dependency chain and empty complete comment pages
  (`hasNextPage=false`). No Linear writes.
- Scoped checks cover all **7** current packet Markdown files, including both
  logs. Static links/fences/trailing-whitespace check: exit 0, zero errors.
  `git diff --check`: exit 0. These do not prove semantic design correctness.
- Read external sources via Firecrawl. The previously unfetched Rust source is
  now available at an immutable revision; no package installed or source copied
  into the application:
  [parse.rs at 0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a](https://github.com/eugenehp/muse-rs/blob/0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a/src/parse.rs),
  [types.rs at the same revision](https://github.com/eugenehp/muse-rs/blob/0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a/src/types.rs)
  and [Cargo.toml](https://github.com/eugenehp/muse-rs/blob/0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a/Cargo.toml).
  Raw pinned files returned HTTP 200. Cargo declares Apache-2.0. The fetched
  Amused repository README was supplementary and did not establish a pinned
  0x53 implementation.
- The reviewer took SHA-256 baselines of all 12 dirty/untracked files before
  writing. Only this reviewer log is authorized to change in this pass;
  original 32,272 bytes / Cycle 001 are retained as an exact prefix.

### Per-ID dispositions

| ID | Severity / blocking now? | Disposition | Accepted design progress / remaining outcome |
| --- | --- | --- | --- |
| F01 | High / yes | partially_resolved | Accept separate AUX, legacy WS filtering and v1 preservation. Producer schemas, privacy registration option and state/lifecycle contract remain incomplete. |
| F02 | High / yes | partially_resolved | Accept four clocks and separate loss domains. Header/counter evidence, state precedence and observation-time persistence still conflict or are unspecified. |
| F03 | No independent remaining design blocker | resolved | Accept additive multi-stream lifecycle, manifests/SQLite defaults, numerical writer limits, recovery and export ownership as a design. Cross-cutting producer/time/debug issues remain under F01/F02/F04. No implementation/hardware pass. |
| F04 | High / yes | partially_resolved | Accept default-off intent, allowlist and legacy routing exclusions. ACK/write ordering, late commands, capture identity, upstream debug overflow and all-private-output path safeguards need correction. |
| F05 | High / yes | partially_resolved | Accept versioned 512/64 band math, causal prior-window formula and v1 separation. Mid-run/range baseline equivalence, recoverable drop invalidation and new report lifecycle are not yet specified consistently. |
| F06 | High / yes | partially_resolved | Accept explicit candidate formulas, tri-state limitations and preserved blink-sync seam. Live IMU/0x53 ingress and causal bounded alignment/replay behavior remain inconsistent. |
| F07 | High / yes | partially_resolved | Accept bounded framing intent and fail-closed numeric decoding. Current framing rules/tests conflict; pinned research is now accessible and contradicts assumed channel identity/first-counter semantics. |
| F08 | No independent remaining design blocker | resolved | Accept obligation matrix, issue ownership, proposed-only physical protocols, deferred closeout list and unchecked implementation gates. Related technical corrections stay with their owning IDs. |

**Accepted slices are design decisions only.** In particular F03/F08 resolution
does not accept any implementation, approve a live protocol/tolerance, move a
hardware obligation or permit issue closure. Keep all unexecuted implementation,
0x53 physical checks and N13/N14/N17 obligations open. A proposed effective-rate
check against host time alone does not establish N13 event alignment/scaling;
the agreed independent reference protocol is still required before a trial.

### Required corrections / proving cases

**F01 — finish the producer boundary rather than leaving dangling types.**
`PRODUCER-CONTRACT.md` §1.5 declares
`register_telemetry_observer(observer_id, observer)` but requires
`include_raw_debug=True` without that argument in the registration API.
`DerivedAnalyticsSnapshot` and `ControlAllowlistSnapshot` are named but have no
complete versioned field shapes. The new event table is a useful inventory,
but most sampled events lack an explicit shared sample/time/identity envelope;
`host_monotonic_sec` used by analytics is absent from the worker shapes and
capture row definitions. Optical 8/16-channel order is abbreviated rather than
enumerated. State enums do not express an expected stream that has never
produced data: zero events must not automatically mean absent-in-preset or
unsupported, as capture §1.2 currently suggests.

Required: define a compact shared envelope and the concrete derived/state
snapshot fields with clock/window/baseline identity, values/statuses, units/
validation/freshness and limits; resolve exact channels and observer API,
including raw opt-in default, registration replacement/unregister, startup/
end/reset and thread-to-service publication ownership. Preserve the existing
connection-transition timeout reset in `service._consume()`; the seam table's
“only EEG” wording must not accidentally remove it. Use monotonic freshness;
battery “freshness tracked by host_utc” conflicts with the four-clock table's
wall-clock-for-display-only rule.

Proving cases to specify: typed observer registration with raw disabled/enabled;
expected-but-never-observed vs transport-unsupported vs observed/stale; battery
UTC step without false freshness; all declared payload shapes and exact channel
mapping. Do not redesign the DOE-90 hub here.

**F02 — reconcile conflicting raw counter evidence and complete the state machine.**
Producer §2.2 treats the first-subpacket index as necessarily nonexistent because
pinned OpenMuse returns `None`. The newly inspected Rust parser instead reads
a sensor header at packet bytes 9–13, including its counter at byte 10, and
tracks sensor counters by tag. Its types documentation reports an example where
sensor counts skip while enclosing packet counts do not. This is
research evidence, not validation of the user's firmware: preserve the header
bytes and document the disagreement instead of treating a parser omission as a
proved wire-format absence. Counter scopes/thresholds need evidence or explicit
unvalidated-hypothesis status.

Producer §2.3 also omits precedence and state updates. A 1.5 s host gap with
`delta==1` matches both normal and ambiguous branches; a >1 s sparse sensor
cadence is not necessarily data loss. For `7→10→9→11`, updating the reference
to late 9 makes 11 appear to skip 10 again. Backward clock changes between 1 s
and 5 s have no disposition. Repeated small counter resets can look like
forward skips and cannot establish a physical missing-sample lower bound.

Required: document raw vs interpreted header metadata, supported/unknown scope,
ordered precedence, last-seen versus high-water update rules, duplicate/reorder
accounting, reset/wrap ambiguity, per-stream cadence and every clock-delta branch.
Keep loss claims conditional on validated semantics. Choose the canonical
notification/sample observation timestamp once, explain batch sample offsets
and carry its mapping through capture/offline analysis; a common capture start
alone cannot make separately sampled host arrival times identical.

Proving cases: the transitions above; sparse normal battery updates; two
characteristics sharing or not sharing counters; primary/secondary subpacket
headers; raw-header retention when meaning is uncertain. These remain portable
contract cases, not N13 acceptance.

**F04 — make debug acknowledgment and privacy true across the entire path.**
Capture §2.3 queues a command for the session and “immediately” emits applied
ACK; §1.2 opens the debug file only after ACK. A worker can therefore produce
raw frames before the sink is ready, or ACK before the setting is applied.
On a 2 s timeout the parent stays false, but the worker might apply late and
continue emitting raw bytes. Concurrent arm/stop/new-capture or late ACK races
have no reconciliation, and RawDebugEvent carries no capture identity while
epoch-reset wording differs across stop/session rules. The new
`query_control_status` command is required in §2.2 but absent from the accepted
stdin command list.

The shared worker Output queue still fails the session on any overflow. Raw
debug can exhaust that queue before the separate parent writer cap acts,
contradicting the promise that debug overload never aborts EEG/sensor capture.
Raw-debug-only root refusal also leaves added decoded telemetry and derived
private reports eligible for unsafe configured roots.

Required: define sink preparation/rollback, actual worker application before
ACK, serialized/correlated arm/disarm requests, per-capture ownership/generation,
late/duplicate ACK/event rejection, stop/timeout/cap/error reconciliation and an
honest unknown/error state if worker state cannot be confirmed. Include a
bounded parent command path/ACK or rejection for query_control_status without
inventing new hardware commands. Isolate optional raw traffic from essential
events/ACKs at worker, pipe/adapter and writer boundaries; specify drop/error
evidence and limits. Apply storage safeguards to every newly added private
output, retaining the no-public-source-mirror rule and no personal file deletion.

Proving cases: delayed arm ACK after timeout or capture stop; overlapping
enable/disable; old capture's raw events arriving during a new capture; sink-open
failure after worker arm; debug-only overload before stdout drain while primary
EEG continues; unsafe decoded/derived output roots. Existing raw allowlisting
and WS exclusions remain accepted.

**F05 — specify reproducibility for real capture/range origins and recovery.**
Derived §1.3 resets live baseline on run_id, offline on capture_id/range_id;
§1.4 stores only raw capture data and ephemeral live snapshots, yet promises
live/offline session-score equality. Concrete case: connect at t=0, begin
recording at t=30 s. Live already has baseline history and a window grid;
offline starts with no pre-capture samples/history and reports warming_up.
A retrospective range or a second recording in the same run has the same
problem. Testing both engines from t=0 does not exercise it.

The cumulative `analytics_drop_count > 0` gap predicate in §1.3 remains true
forever after one overflow, so every later window would be invalidated.
The new telemetry-review endpoint also lacks the existing v1 review's explicit
bounded source selection, immutable input identity, stopped/active handling,
safe reopen/list contract and source/marker/baseline provenance.

Required: choose an explicit comparable baseline/window origin (for example
capture-relative analysis plus separately scoped live-session analysis, or
bounded saved baseline context) and document exactly which outputs can match,
including range policy and unavailable history. Do not silently narrow the
live/offline requirement. Use a consumed gap/drop boundary or generation delta
while retaining cumulative diagnostics. Define bounded new report schemas/
source checksums/reopen behavior consistent with the existing review family.
Keep the accepted math/version/v1 behavior.

Proving cases: capture beginning mid-window at 30 s; capture #2; retrospective
range with baseline policy; frozen/rolling mode parity; one analytics overflow
followed by sufficient valid input recovers to valid output; interrupted source
and marker revision provenance. No application test code is authorized yet.

**F06 — supply all inputs and make alignment causally reproducible.**
Derived §1.4 queues only `(eeg_event, host_monotonic_sec)`, while §2 requires IMU
and optional numeric 0x53, and equivalence claims input sequences containing
both. §2.2 permits samples up to `t_end + 0.10` without a live watermark or
bounded wait: offline can see samples that live did not have at emission.
Counting 52 samples is not proof of 1 s coverage if batch arrivals share a host
timestamp. Current metadata does not yet define those per-sample offsets.

Required: specify typed multi-stream ingress, bounded per-stream state,
notification/sample observation-time mapping (F02), deterministic tie ordering,
and either a strictly causal selection rule or a bounded live watermark/delay
with explicit missing/stale behavior. Offline must replay the same availability
policy, rather than use later data opportunistically. Specify lifecycle/cleanup
and service-loop handoff for the worker thread. Maintain unknown/None whenever
clock/alignment or required coverage cannot be established.

Proving cases: EEG-only, normal mixed-rate input, delayed IMU straddling the
+0.10 s boundary, shared-timestamp batch, missing 0x53, out-of-order arrival,
disconnect/reset and no open browser. Retain candidate formulas as exploratory;
no N14 contact or physiological detector accuracy is accepted.

**F07 — fix deterministic framing contradictions and use pinned research.**
A static counterexample to producer §3.3: unprefixed JSON
`b'{"fw":"' + b'x'*130 + b'"}'` is 139 bytes, so its first byte 123
satisfies `1 <= payload[0] <= len(payload)-1`. The prefix rule removes its
opening brace instead of taking the stated unprefixed fallback. Coalesced or
fragmented payloads can be mishandled similarly. Outgoing command encoding
does not by itself establish incoming response framing. JSON nesting limits
must account for arrays as well as braces; UTF-8 replacement must not turn
malformed control data into trusted allowlisted values.

Producer §3.2 aborts a notification tail at invalid packet length; §3.4 expects
a valid packet *following* that malformed packet to decode without specifying
whether it is in a later notification. Choose a consistent safe policy instead
of scanning arbitrary private bytes for a guessed next header. Stage 3A emission
must explain how primary AND secondary 0x53 are surfaced despite upstream
dropping Unknown; likewise first-party variable-0x88 handling currently only
names primary pkt_id, leaving secondary placement ambiguous.

**Reviewer correction to Cycle 001:** I described a potential zero-length
non-progress loop. In the inspected parser, a zero-length slice is indexed at
`pkt_bytes[1]` first and raises IndexError before reaching `offset += pkt_len`.
The unchecked-length/malformed-input hazard remains, but the stated infinite
loop on that path is incorrect. Correct current design wording; preserve this
correction and prior history.

Pinned Rust research now supplies a candidate 24-byte layout (six interleaved
pairs of unsigned little-endian 16-bit raw values). Crucially, its
[types documentation](https://github.com/eugenehp/muse-rs/blob/0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a/src/types.rs)
does **not** establish which raw channel is DRL versus REF or conversion to
volts. Do not adopt the design's fixed named `["DRL","REF"]` ordering as known.
The [parser's header traversal](https://github.com/eugenehp/muse-rs/blob/0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a/src/parse.rs)
is also an input to F02's discrepancy review, not authority to replace the
default transport. Source inspection does not validate fw 3.1.29 or N14.

Required: pin/cite exact source and adaptation/license status; record unknown
raw channel identity/scale honestly; preserve safe gated Stage 3B and issue-open
obligations. Define deterministic bounded incoming CONTROL framing, recovery/
UTF-8/nesting/rate-limit behavior and first-party packet/subpacket traversal,
including variable unknown tails and diagnostics without private payloads.

Proving cases: the 139-byte unprefixed object, prefixed/coalesced/fragmented
objects, invalid UTF-8 and nested arrays, zero/short lengths, valid *next*
notification after malformed tail, 0x53 and 0x88 in primary/secondary positions.
Numeric layout fixtures remain reference/synthetic evidence; actual MS-03
meaning, clock/scaling and contact acceptance remain unexecuted.

### Verification / limits / preservation

- Read-only Python standard-library document checker returned exit 0:
  7 packet files, zero broken local link targets, unbalanced fences or trailing
  whitespace. Anchor fragments/external links were not comprehensively validated.
- Standard-library literal-rule walkthrough returned exit 0 and demonstrated
  the 139-byte CONTROL prefix ambiguity, zero-length indexing correction and
  cumulative-drop predicate. Baseline/ACK/late-input examples above are design
  traces, not executed application or protocol integration tests.
- Application suites, numerical DSP tests, build/e2e, service/session probes,
  application imports/constructors and hardware trials were intentionally not
  run for a prose-only design review. Private recordings/database untouched;
  active-session state remains unknown and no reload/runtime action occurred.
- Physical discovery/connection/EEG, N13/N14/N17 and Stage 3B remain unverified.
  No issue is marked complete, no obligation is moved, and no downstream kickoff
  is issued as if DOE-89 were accepted.
- Pre-write hashes: producer `af98a09653ccc76025dbf909d1dc629ab1e20ad869dc2d066054819dc1897333`;
  capture/privacy `62e7f0ff3e29d8d5bb3d9e8105c7557fb4420f854fd0a8ec118254be149b224b`;
  derived `cbaafeecbed30bed14f958257937579878dc447834b960f0797a2b1c656039c6`;
  response `a4c760f7ffb7728ad328557d732f45f8a0f725af2c9b753c0771eb7af4298c94`.
  All packet design/response files and the five unrelated visualization/research
  files are protected from reviewer edits. Only this append is written.
- No commits, pushes, installs, service changes, hardware access, Linear updates
  or automatic agent orchestration. Later closeout rule remains unchanged.
- Post-append verification returned exit 0: all 11 other baselined files were
  byte-for-byte unchanged; the original 32,272-byte reviewer log prefix retained
  its SHA-256; exactly one Cycle 002 and all eight dispositions were present;
  all seven Markdown files passed local-link/fence/whitespace checks. Final
  `git diff --check` returned exit 0 and Git's dirty path set was unchanged.

**Decisions needed:** none from the user for this correction pass. Antigravity
should resolve the bounded technical contradictions and report genuine remaining
choices. Explicit user implementation approval still follows design readiness;
hardware/reference/tolerance agreement is a separate later gate.

### Copyable implementer handoff

```text
FOR ANTIGRAVITY — IMPLEMENTER

Continue DOE-89 phases 1–4 in /Users/joshc/develop/museboard.
Packet: /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents
You are the Implementer; Codex is the independent Reviewer/Coordinator. The user relays prompts.

Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md, repo AGENTS.md and required docs, UD-01/current authority, the five current design docs in this packet, your response at “2026-12-09T07:03:57-06:00 — Response to Cycle 001 — DOE-89 phases 1–4 design refinement (F01–F08)”, and reviewer section:
“2026-12-09T07:14:19-06:00 — Cycle 002 — DOE-89 phases 1–4 design refinement verification”
in /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/REVIEW-FEEDBACK.md.

Verdict: changes_requested. DESIGN REFINEMENT ONLY, authorized by the user's current review request and prior design-only handoff. No application implementation or hardware approval exists.
UD-01 remains binding: Track 3 means NiceGUI AND Lichtblick; do not re-ask.
Sequence: DOE-89 -> DOE-90 -> DOE-91. Do not implement either downstream issue.

Reviewer dispositions: F03 and F08 resolved for design only; preserve their accepted capture/accounting decisions. F01, F02, F04, F05, F06 and F07 partially_resolved and blocking design readiness.

Correct the concrete counterexamples and required outcomes in Cycle 002:
- F01: finish the actual raw/derived producer shapes, observer registration/privacy option and lifecycle/thread contract; include honest never-observed/freshness states and exact channels.
- F02: reconcile the pinned parser with muse-rs header/counter evidence; preserve raw header metadata, qualify unknown counter scope, and specify deterministic long-gap/reset/reorder precedence and consumer timestamp origins.
- F04: define writer-ready/applied-ACK ordering, capture/epoch identity, late/reordered ACK and stop/reconnect races, failure reconciliation, query_control_status handling, and debug isolation across worker/adapter/writer queues; protect every newly added private output from unsafe roots.
- F05: make live/offline baseline and window origin reproducible for mid-run capture and retrospective ranges; define saved baseline context or explicitly separate reset scope. Make analytics-drop invalidation consumable so one drop does not poison every later window; finish bounded offline report/reopen/provenance rules.
- F06: supply IMU/0x53 to the live runner and choose a bounded causal alignment/watermark policy matching offline behavior; no undeclared future-sample lookahead.
- F07: correct CONTROL prefix ambiguity and conflicting malformed-notification recovery checks; define first-party 0x53/variable-0x88 traversal in primary and secondary positions. Pin and reconcile the now-accessible sources below, retaining unknown channel identities/units and all physical gates.

Reviewer-provided primary sources for inspection:
https://github.com/eugenehp/muse-rs/blob/0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a/src/parse.rs
https://github.com/eugenehp/muse-rs/blob/0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a/src/types.rs
https://github.com/eugenehp/muse-rs/blob/0293bc791c2c53a1c5a2c4e1047bbcc4f5836d2a/Cargo.toml
Inspect them directly. Their raw-channel layout research is not physical validation of this user's MS-03; do not guess DRL/REF channel order or voltage conversion. Stage 3B and N13/N14/N17 remain gated.

Amend only this packet's design docs and IMPLEMENTER-RESPONSES.md. Do not edit REVIEW-FEEDBACK.md history, app/test code, manifests/locks, unrelated visualization/research-plan files, personal data or runtime state. No installs, service probes/restarts, hardware/model calls, commits/pushes, Linear updates or agent spawning.

Verify with scoped static link/fence/whitespace checks, git diff --check, preservation hashes and explicit contract walkthroughs for Cycle 002's examples. Do not run app suites for prose-only work or present synthetic/source inspection as hardware evidence. Keep actual failed attempts/limits visible.

Append a timestamped response TO Cycle 002 in /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md with per-ID addressed/partially_addressed/disputed_with_evidence/blocked claims, changed paths, actual checks/results, unresolved gaps and any genuine user decisions. Do not close reviewer findings or invent approval. Do not redo F03/F08 except for necessary cross-reference consistency.

End with one fenced, ready-to-copy prompt for Codex requesting independent Cycle 003 verification. Include your exact new response heading/timestamp, files, IDs, evidence, outstanding gates, UD-01, design-only authority, protected state, feedback append and next handoff requirement. If ready, the next verdict is ready_for_user_implementation_approval, followed by explicit user approval before coding.

Preserve the later closeout rule: independent Codex acceptance of DOE-89 precedes doc/Linear closeout and the DOE-90 kickoff carrying verified contracts/evidence, remaining hardware obligations and DOE-91 awareness. Required missing hardware evidence keeps DOE-89 open unless the user explicitly accepts moving that obligation.
```


## 2026-12-09T07:34:31-06:00 — Cycle 003 — DOE-89 Cycle 002 design-correction verification

**Verdict / next actor / authority:** `changes_requested` / Antigravity /
**design refinement only**. Latest-cycle standing status is now **003**.
No application implementation, hardware work or downstream issue is authorized
by this review. UD-01 and DOE-89 → DOE-90 → DOE-91 remain unchanged.

**Exact response reviewed:** `IMPLEMENTER-RESPONSES.md`,
`2026-12-09T07:29:17-06:00 — Response to Cycle 002 — DOE-89 phases 1–4 design corrections (F01, F02, F04, F05, F06, F07)`.

### Inputs, source state and scope

Read current PRODUCER-CONTRACT (461 lines), CAPTURE-AND-PRIVACY-CONTRACT
(151 lines), DERIVED-ANALYTICS-CONTRACT (121 lines), PLAN/README, exact response
and Cycle 002. Read AGENTS and the review skill/handoffs. Required root documents
were already read in this loop; unchanged HEAD and a scoped Git diff confirm
no changes to AGENTS, SPEC, TECH_STACK, CODE_STANDARDS, PROCESS, BRAND, STATUS,
root PLAN, PRODUCT-DIRECTION and VALIDATION-GATES. Their existing approvals
and physical gates remain in force.

HEAD remains `e7232b02b94fc06f74d8a907fd27ab7e243c6478`. Rechecked current
protocol/worker-output/adapter/capture-writer code, including both strict
ordering checks and the existing parent monotonic capture clock. No tracked
application, frontend, native or root manifest changes are present. Untracked
contracts were read directly. No application import or runtime probe was used.

Live Linear DOE-88/89/90/91 still reports Backlog/Todo/Backlog/Backlog with the
same dependency chain; all four comment pages are empty and complete
(`hasNextPage=false`). No Linear writes. The immutable Rust revision inspected
in Cycle 002 remains the research basis; its now-correct neutral raw-channel/
unknown-unit handling is accepted. No new physical evidence or dependency
installation is inferred from the implementer's fetch.

### Per-ID dispositions

| ID | Severity / blocking now? | Disposition | Result / remaining outcome |
| --- | --- | --- | --- |
| F01 | Medium / yes | partially_resolved | Snapshot/state/observer/freshness corrections accepted; the three raw sampled payload definitions and score-status/fallback semantics remain incomplete. |
| F02 | No remaining design blocker | resolved | Accept raw-versus-candidate header preservation, unvalidated counter semantics, cadence thresholds, ordered high-water rules, complete clock partition and canonical observation clock as a design. Physical N13 remains open. |
| F03 | No remaining design blocker | resolved | Carry forward accepted additive capture/recovery/export design; no implementation acceptance. |
| F04 | High / yes | partially_resolved | Sink/apply/ACK ordering, generation correlation, timeout reconciliation and broader private-root guard accepted. Priority queues need a sequencing/dispatch contract compatible with existing strict validators. |
| F05 | Medium / yes | partially_resolved | Capture-aligned baseline scopes, range baseline choices, consumable drops and bounded report lifecycle accepted. Range support/parity and consumer-drop equality claims require bounded clarification. |
| F06 | High / yes | partially_resolved | Typed queues, loop handoff, causal selection and span/coverage guard accepted. Shortening the current algorithm section removed normative detector definitions/status mapping. |
| F07 | High / yes | partially_resolved | Pinned research, neutral 0x53 fields, unified traversal and parser-risk correction accepted. Incoming prefix detection still silently alters valid fragmented CONTROL JSON. |
| F08 | No remaining design blocker | resolved | Carry forward accepted obligation accounting and future-only validation/closeout gates. |

No resolved ID is reopened. F06 remains open; the formula regression concerns
an accepted slice within that still-unresolved finding. Accepted design slices
must survive subsequent refinements. This review requests five bounded
corrections, not a new architecture or another track decision.

### Remaining findings / required outcomes / proving cases

**F01 — finish the raw payload contract and remove status/fallback ambiguity.**

Producer §1.2 now defines the shared sampled clock envelope and complete
control/debug/state/derived snapshot classes. Exact channel orders, normal
observer raw exclusion, duplicate registration rejection and monotonic
freshness answer most of Cycle 002.

However, the current document provides no actual payload schema/table for
`AuxEegEvent`, `OpticsEvent` and `ImuEvent`: sampled base has timestamps and
metadata but no channels/values, type literals, finite array bounds or units.
The earlier raw inventory table was removed rather than completed. Exact
channel lists alone do not specify a typed producer contract for DOE-90.
A compact shared vector schema plus per-type table is sufficient; do not
paste application implementation into the plan.

Also, `ChannelBandsSnapshot.session_score` permits independent per-band nulls
but `score_status` is one scalar; one band's constant history and another's
varying history can need different explanations. Define per-band statuses or
a precise aggregate/status rule. For legacy events whose
`observed_monotonic_sec=None`, producer §1.2 supplies a fallback to internal
observers while capture §1.1 directly subtracts the optional field from origin.
Document how the parent capture path receives the same fallback safely,
without rewriting historical files.

**Required:** bounded field-level payloads/union membership; cardinality,
channel/value matching and units; legal Stage 3A/3B combinations; unambiguous
per-band score/null meaning and optional-clock fallback. Preserve the now
accepted state/observer design.

**Proving cases:** strict AUX/4-8-16 optical/6-axis payload round-trip and invalid
shape/nonfinite rejection; one band constant while another scores valid;
legacy/libmuse/scripted event with null observation time reaches both capture
and observers without subtraction from None or changing old report IDs.

**F04 — priority lanes must preserve the actual ordering contract.**

Capture §2.5 now drains essential events before debug. Current
`worker_io.Output.offer()` assigns `sequence` before enqueue and serializes
the message then. `EventDecoder.decode()` in protocol.py rejects any
`sequence <= last_sequence`; `AcquisitionService._observe()` independently
does the same. Trace: essential EEG seq 0, raw seq 1, essential ACK seq 2.
Essential-priority draining can emit **0, 2, 1** unless the new design explicitly
changes where numbering/serialization happens. A raw-queue drop adds another
reason not to conflate sample identity with transport ordering.

Even with correct wire order, a separate adapter raw queue can deliver an old
raw event after newer essential events to service-level validation. Simply
adding two queues does not define that dispatch/validation boundary. A single
stdout write already in progress also cannot promise literally zero delay to
a later ACK.

**Required:** define one coherent wire-sequence allocation/serialization
point and validation-before/after-lane behavior, separate source/sample
identity, debug drop accounting and terminal ordering/drain/discard policy.
Keep strict decoder/service invariants or explicitly adapt the owning
boundary with regression checks. Bound optional debug work and shared-pipe
delay; do not claim preemption of an in-progress NDJSON frame or zero latency.
Sink/ACK/generation/root corrections remain accepted.

**Proving cases:** alternating raw/essential traffic passes both validators;
raw overflow/drops do not break sequence attribution; delayed adapter raw
delivery cannot fail the essential stream; final disconnect has no invalid
post-terminal output; stalled/slow pipe and debug-only saturation respect
declared ACK/EEG bounds. These are future integration tests; none ran now.

**F05 — state the window support and equality preconditions precisely.**

The new capture-aligned runner correctly fixes mid-session baseline history,
and scoped reports/checksums/reopen are now concrete. Keep those decisions.

Derived §1.3's default range policy replays only through range_end but promises
equality with all full-capture windows whose centers lie inside the range.
On the declared 512/64 grid with nominal observation times, a window centered
at **24.5 s** ends at **25.49609375 s**. It is selected by center in [10,25]
but cannot be generated by a replay stopped at 25. The proving case currently
does not choose which window set is meant.

The new “guaranteed equality” wording also omits the earlier same-input/
zero-consumer-drop condition. An overloaded live analytics consumer may omit
EEG frames that the raw recording successfully retained; the offline analyzer
cannot recreate the live omission merely from the complete raw recording.
A lifetime count in a final summary is not a per-window drop history.

**Required:** choose exact range window selection/support, boundary inclusion,
context outside the range and bounded replay extent, then use that same
selection in both comparisons. Completed-window end cutoffs are one defensible
choice; explicitly reading extra context is another if disclosed. State
equality only for matching input windows/state and declare the zero-drop
precondition, or persist enough drop history to reproduce omissions. Keep
consumer gaps separate from hardware loss. Do not change legacy range CSV.

**Proving cases:** a window centered before range_end whose support crosses it;
range end at a hop boundary; full capture versus range under each baseline
policy; complete raw capture with one live consumer drop. The check is
expected behavior and provenance, not a demand for hardware evidence now.

**F06 — restore the normative detector definitions lost in shortening.**

Typed multi-stream queues, bounded lifespan/loop handoff, the causal
`t_aux <= t_end` predicate and span guard address the previous alignment
corrections. Keep these.

Current derived §2.3 says the accepted math is preserved, but several definitions
read for Cycle 002 are absent. Contact now names `mains_ratio` and
`broadband_std_uv` without their formulas or the thresholds/status precedence
that select poor, artifact-confounded or nominal output. The producer schema
lists those statuses, not the algorithm to choose them. Blink now names FWHM/
bilateral check without defining how the width and check are computed.

For example, the previous contact specification defined
`(P48..52 + P58..62)/P0.5..100`, `sqrt(P0.5..45)`, railing fraction >=0.05,
mains ratio >=0.60 and broadband standard deviation >=150, with explicit
flat/poor/artifact-confounded/nominal precedence. Removing this while keeping
`detectors_v1@1.0.0` leaves implementers free to select different behavior.

**Required:** keep one current authoritative versioned algorithm section
(or a focused linked spec), restoring all mathematical definitions, thresholds,
required-input/unknown behavior, precedence, window/refractory conventions and
positive/negative proving examples. Fix stale PLAN references to missing §2.3.D
as part of that consistency work. No new detector research or physiological
accuracy claim is requested.

**Proving cases:** the same accepted synthetic flat/railing/mains/artifact
examples map to the same statuses; exact blink width/bilateral decisions are
reproducible; missing/stale/gapped inputs remain unknown; prior blink-sync and
operator labels/raw samples remain untouched. N14 still requires hardware.

**F07 — prefix “autodetection” is still ambiguous inside an object.**

The revised guard preserves the previously supplied top-level 124/139-byte
opening objects. It does not solve fragmentation. Literal-rule reproduction:

- Active buffer: `b'{"fw":"'` (`container_depth=1`).
- Next **unprefixed** continuation:
  `b'2' + b'x'*48 + b'"}'` (51 bytes; synthetic metadata).
- First byte is 50 and there are exactly 50 bytes after it, with no nonzero
  tail. The declared predicate therefore decides “length prefix”.
- It drops the leading `2`. Both original and modified full buffers are valid
  JSON, and both firmware strings fit max_length=64: the allowlisted value
  silently changes from 49 characters to 48.

The identical bytes can represent a length-prefixed chunk or an unprefixed
continuation. Further first-character exceptions cannot prove which framing
the source used. Strict UTF-8/JSON parsing will not catch this example.

**Required:** choose an explicit incoming framing contract/mode (or a bounded
verified source rule) that cannot silently reinterpret a valid continuation.
Treat unsupported/ambiguous framing as unverified/error and preserve unknown
raw data only under opt-in debug. Do not claim outgoing command encoding
establishes incoming framing. Keep the now-accepted packet traversal,
strict UTF-8/container bounds, pinned research, neutral 0x53 channel names and
physical gates. No hardware trial is needed to fix the design ambiguity.

**Proving cases:** the active-string continuation above, top-level prefixed/
unprefixed modes, coalesced and fragmented objects, padding, escapes and split
UTF-8, with no silent character deletion or false allowlist success.

### Verification, limits and preservation

- Read-only standard-library Markdown checker: **exit 0**, all 7 packet files
  passed local link target existence, balanced fences and trailing whitespace.
  Section/line anchors and every external link were not comprehensively checked.
- Literal-rule Python walkthrough: **exit 0**. It reproduced the fragmented
  CONTROL mutation (49→48 characters), retained success of the prior top-level
  124/139-byte examples, printed the incompatible 0/2/1 sequence trace and
  enumerated the missing raw payload declarations. These are documentation/
  source-rule checks, not application implementation or native decoder tests.
- A second standard-library walkthrough: **exit 0**. The 7→10→9→11 high-water
  example yielded inferred skip / out-of-order / none as specified; cadence
  comparisons matched the 1 s/15 s rules; range support arithmetic produced
  the 25.49609375 s end above. No DSP/library suite was run.
- `git diff --check`: **exit 0**. No tracked app/test/native/manifest changes.
  Preservation baseline includes all 12 dirty paths, comprising 6 design/
  response files, this log and the 5 unrelated visualization/research files.
  Before append the reviewer log was **58,092 bytes**, SHA-256
  `aba8698980b3597b67b3f7ec526cded11d403630086c356c0d09ec471a3d9068`.
- Application tests/build/e2e, application imports/constructors, service probes,
  installs and hardware trials intentionally not run for this design-only pass.
  Personal recordings/database not read. Active session state is unknown;
  no runtime change or reload occurred. N13/N14/N17 and Stage 3B stay open.
- Only this reviewer log is appended. No commit/push, model/hardware call,
  Linear mutation, automatic agent or downstream kickoff.
- Post-append verification: **exit 0**. All 11 other baselined files retained
  their SHA-256, the original 58,092-byte reviewer prefix was unchanged, the
  dirty path set was unchanged, all seven Markdown files passed scoped checks,
  and exactly one Cycle 003 with the eight stated dispositions was present.
  Final `git diff --check` also returned **exit 0**.

**Decisions needed:** none from the user for these technical corrections.
The later explicit implementation-approval gate is unchanged. Physical
reference/tolerance agreement and trial authorization remain separate.

### Copyable implementer handoff

```text
FOR ANTIGRAVITY — IMPLEMENTER

Continue DOE-89 phases 1–4 in /Users/joshc/develop/museboard.
Packet: /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents
You are Antigravity, the Implementer; Codex is the independent Reviewer/Coordinator. The user relays prompts.

Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md, repo AGENTS.md and required docs, all five current packet design documents, standing instructions/UD-01, and these exact entries:
- IMPLEMENTER-RESPONSES.md: “2026-12-09T07:29:17-06:00 — Response to Cycle 002 — DOE-89 phases 1–4 design corrections (F01, F02, F04, F05, F06, F07)”.
- REVIEW-FEEDBACK.md: “2026-12-09T07:34:31-06:00 — Cycle 003 — DOE-89 Cycle 002 design-correction verification”.

Verdict: changes_requested. DESIGN REFINEMENT ONLY. No user implementation approval exists.
UD-01 remains binding: Track 3 is NiceGUI AND Lichtblick; do not re-ask.
Sequence DOE-89 -> DOE-90 -> DOE-91; this pass covers DOE-89 design only.

Reviewer dispositions: F02 is now resolved for design; F03/F08 remain resolved. Preserve these accepted decisions. F01/F04/F05/F06/F07 remain partially_resolved; address only the concrete remaining outcomes in Cycle 003:

F01: Complete the compact raw-event contract for AuxEegEvent, OpticsEvent and ImuEvent (type literals, payload fields/shapes/limits/units and union membership); define per-band score-status semantics and missing observation-time fallback consistently across capture and observers. Do not rewrite the accepted observer/state architecture.

F04: Specify global wire sequencing and validation across priority lanes. Existing Output allocates sequence at offer time, while EventDecoder and AcquisitionService reject non-increasing sequence. Explain serialization/drop/dispatch order so essential-priority drain cannot emit or redispatch 0,2,1; include raw queue drops and terminal shutdown. Preserve the sink/apply/ACK/generation corrections and use bounded shared-pipe latency claims.

F05: Preserve capture_aligned/live_session baseline scopes and consumable drop recovery. Define precise range window support/selection and replay bounds; a window centered at 24.5 s ends at 25.49609375 s and cannot be produced by a replay stopped at 25 s. Qualify live/offline equality by matching consumed windows/state (including zero-drop preconditions or persisted drop history); complete raw recording data cannot reproduce omitted live-consumer frames automatically.

F06: Preserve the corrected causal ingress/alignment. Restore the full normative detector math/status mapping that was shortened away, especially mains_ratio, broadband_std_uv, poor/artifact-confounded/nominal precedence and thresholds, plus blink FWHM/bilateral definitions. Keep one current authoritative algorithm specification; do not silently change detectors_v1@1.0.0.

F07: Replace the still-ambiguous incoming CONTROL prefix heuristic with an explicit deterministic framing contract/mode. Reproduce Cycle 003's valid continuation: active buffer b'{"fw":"', continuation b'2' + b'x'*48 + b'"}' (51 bytes, depth 1). Current heuristic strips the leading '2' and silently changes valid allowlisted JSON. Do not add another first-character special case. Preserve strict UTF-8, bounds, pinned sources, neutral 0x53 channels and next-notification recovery.

These are documentation corrections, not application implementation. No additional user product decision is needed now. Missing hardware validation remains open, not a reason to fabricate values or silently defer DOE-89 acceptance.

Change only this packet's design docs and IMPLEMENTER-RESPONSES.md. Preserve REVIEW-FEEDBACK.md history, unrelated visualization/research-plan files, existing four-channel capture/CSV/marker/v1-review behavior, private storage and any active session. No app/test code, manifests/locks, installs, service probes/restarts, hardware/model calls, commits/pushes, Linear updates, downstream implementation or automatic agents.

Verify scoped Markdown links/fences/whitespace, git diff --check, preservation hashes and literal contract walkthroughs. Retain failed attempts and evidence limits; no app suite is needed for prose-only edits, and no synthetic/source check satisfies N13/N14/N17.

Append a timestamped response TO Cycle 003 in /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md with per-ID addressed/partially_addressed/disputed_with_evidence/blocked claims, exact changed files, checks/results and remaining gaps. Do not edit reviewer history or claim closure.

End with one fenced, ready-to-copy prompt for Codex Cycle 004 verification. Include the exact new response section, changed files, IDs/evidence, remaining gates, UD-01/design-only authority, preservation requirements, independent inspection/scoped checks, feedback append and next handoff. If ready, the outcome is ready_for_user_implementation_approval; explicit user approval must precede coding.

Keep the later closeout rule: only after independent Codex acceptance of DOE-89, update relevant docs/Linear with fresh evidence and remaining hardware obligations and provide the DOE-90 kickoff carrying verified contracts/evidence and DOE-91 awareness. Required missing hardware evidence keeps the issue open unless the user explicitly accepts moving that obligation.
```


## 2026-12-09T08:52:44-06:00 — Cycle 004 — DOE-89 design readiness and user implementation approval gate

**Verdict:** `ready_for_user_implementation_approval`.
**Next actor:** **user**.
**Current authority:** design review/refinement only; **no DOE-89 implementation
approval has been recorded**. This is design readiness, not feature acceptance.
Latest standing-cycle status is now **004**; it supersedes earlier unresolved
finding counts without changing any historical entry.

**Exact implementer response reviewed:** `IMPLEMENTER-RESPONSES.md`,
`2026-12-09T07:47:28-06:00 — Response to Cycle 003 — DOE-89 phases 1–4 design corrections (F01, F04, F05, F06, F07)`.

### Reviewed inputs / source state

Read all five current packet design documents, the exact response, Cycle 003
and standing authority, AGENTS and the skill/handoffs. Required root project
documents were read earlier in this continuing review loop; same HEAD and a
scoped Git diff confirmed no changes to AGENTS, SPEC, TECH_STACK, CODE_STANDARDS,
PROCESS, BRAND, STATUS, root PLAN, PRODUCT-DIRECTION or VALIDATION-GATES.
Their original product/approval/privacy/physical boundaries remain binding.

HEAD remains `e7232b02b94fc06f74d8a907fd27ab7e243c6478`. Rechecked current
worker sequence allocation, strict decoder/service ordering, adapter dispatch,
capture elapsed clock and v1 channel/report identity boundaries. No tracked
application, test, frontend, native or root manifest changes are present.
Untracked contract documents were read directly.

Live Linear DOE-88/89/90/91 still reports Backlog/Todo/Backlog/Backlog, unchanged
DOE-89 → DOE-90 → DOE-91 dependencies and empty complete comment pages
(`hasNextPage=false`). No Linear mutation. Immutable source research and its
fw 3.1.29 limitations remain as recorded in prior cycles; no new upstream
runtime, physical evidence or dependency installation is inferred.

UD-01 remains the user's selected **NiceGUI AND Lichtblick** Track 3.
This loop still covers only DOE-89 phases 1–4, preserving downstream ownership.

### Per-ID dispositions — design scope only

| ID | Severity / blocking now? | Disposition | Independent resolution evidence |
| --- | --- | --- | --- |
| F01 | None / no | resolved | Producer §1.2 defines shared vector and concrete AUX/optics/IMU payloads, exact layouts, bounds/validators and 14-variant union; per-band score/status rules and one parent fallback shared by capture/observers address the remaining ambiguity. |
| F02 | None / no | resolved | Carry forward accepted raw/candidate header distinction, clock provenance, cadence, high-water and continuity rules; N13 still unvalidated physically. |
| F03 | None / no | resolved | Carry forward additive capture, metadata/recovery/export/rollback design; storage behavior remains to be implemented and tested. |
| F04 | None / no | resolved | Capture/privacy §2.5 assigns wire sequence at dequeue, validates before adapter lane split and bypasses essential service ordering for raw side-channel dispatch; pre-numbering drops and terminal raw discard address the 0/2/1 trace. Prior ACK/generation/privacy corrections remain. |
| F05 | None / no | resolved | Derived §1.3–1.5 defines full-support range selection and bounded replay, explicit zero-drop/matching-input equality preconditions, divergent-live-consumer status, capture-aligned baseline scopes and recoverable consumer gaps. |
| F06 | None / no | resolved | Derived §2.3.A–D restores the normative blink/jaw/motion/contact formulas, thresholds, six-step contact precedence and examples while retaining causal ingress/alignment, coverage guards and unknown/N14 limitations. |
| F07 | None / no | resolved | Producer §3.3–3.4 replaces byte-value autodetection with one configured framing mode per session; valid raw/prefixed continuations retain their bytes under that declared mode. Strict framing/UTF-8/container bounds, unified traversal, neutral raw 0x53 identity and live gates remain. |
| F08 | None / no | resolved | Carry forward obligation accounting, source/owner separation, unchecked implementation/hardware checklist and gated closeout/handoff sequence. |

**No blocking design finding remains.** Resolution applies to the reviewed
design and its acceptance criteria. No application implementation, DSP
numerical accuracy, browser delivery, hardware stream or physical validation
has been independently accepted. No obligation is silently removed or moved.

### Independent checks and what they establish

A read-only `python3` standard-library checker returned **exit 0**:

- All **7** current packet Markdown files passed local link target existence,
  balanced fences and trailing-whitespace checks. Five Python fences parsed
  with `ast.parse`; this is syntax checking, not Pydantic execution/type checks.
- F01: checked presence of concrete raw classes and all 14 union variants;
  a literal per-band status example accepted constant-alpha/null alongside
  valid-beta/0.65, and one non-null fallback yielded capture elapsed 1.25 s.
- F04: literal essential-first dequeue numbering produced wire 0/1/2,
  essential service subsequence 0/1 and raw terminal discard, rather than
  validating delayed raw events through the essential sequence check.
- F05: literal 512/64 range filtering excluded support [23.5,25.49609375]
  from [10,25]; the last included support ended at 24.99609375, with equality
  at an explicitly matching endpoint included. Checked the declared matching
  input/drop-state parity precondition.
- F06: literal status walkthrough produced poor for high mains even with an
  artifact, artifact-confounded for otherwise acceptable signal with an
  artifact, and nominal for the clean case; unknown/stale/gapped precedence
  was retained. This does not test numerical DSP or physiological detection.
- F07: literal explicit-mode framing preserved the 49-character synthetic
  active-string continuation in raw mode and in genuinely prefixed chunks.
  The invalid unprefixed opening chunk was rejected in prefixed mode. This
  checks declared modes, not automatic recognition of the real device format.

`git diff --check` returned **exit 0**. Source searches reconfirmed current
strict sequence checks, four-channel v1 limits, legacy alpha normalization and
saved-report digest behavior. Actual application/typed model implementations,
test suites, build, e2e and hardware were not executed for this prose-only review.

### Design assumptions / remaining implementation and physical gates

- Framing is accepted **under the explicitly selected source framing contract**.
  Invalid length/UTF-8/JSON fails closed; a syntactically valid chunk cannot
  independently prove the configured mode matches the headband. Read broad
  “mismatched mode fails closed”/“never silently” wording with this source-mode
  precondition. Do not label the source framing verified from parse success.
  Incoming fw 3.1.29 mode confirmation remains an authorized live-trial
  obligation, separate from software design readiness.
- Numeric 0x53 Stage 3B remains disabled/gated until authorized live verification;
  even then raw channel identities and voltage conversion remain unknown until
  supported independently. No guessed DRL/REF assignment is approved.
- Implemented Pydantic/TypeScript boundaries, strict validation, stable numeric
  evaluation, worker/adapter concurrency, error/timeout/resource behavior,
  exact exports/recovery and immutable report identities must pass the
  declared meaningful behavior tests after user implementation approval.
  Literal rule walkthroughs are not substitutes for those results.
- The documented application check/build/e2e commands remain future work;
  inspect current scripts and isolate BOTH database and recording roots before
  running tests. Before backend changes that can reload the API, check current
  session state and protect active recording. This cycle did not probe it.
- Physical N13 timing/loss/scaling, N14 contact and N17/stability obligations
  remain open. Reference equipment/tolerances must be agreed and hardware work
  separately authorized before trials. TODO N18 synthetic evidence cannot
  satisfy them. No discovery/connection/physical EEG result is claimed here.
- DOE-89 is **not Done** and no DOE-90 implementation is authorized. Only after
  independent implementation acceptance may the previously authorized doc/
  Linear closeout and DOE-90 kickoff occur, carrying the verified producer
  contract, fresh evidence, relevant docs, hardware obligations and DOE-91
  awareness. Missing required hardware evidence keeps the issue open unless
  the user explicitly accepts moving that obligation.

### Reviewed document identities / preservation

The following SHA-256 identities freeze the design submitted for user approval:

| Packet file | SHA-256 |
| --- | --- |
| README.md | c690a7347b88e90550e841239cc64f7f017cbd51fba531e1a4da4757b953a2d3 |
| PLAN.md | bc7eddb3793e6e71808b3bbb52e330bc9daabee88119441b82be9be8fc7ad8b1 |
| PRODUCER-CONTRACT.md | d16dbfcc39b0627b4505102b8272d8fffdde7ad455bb6501afa76305b6c6db18 |
| CAPTURE-AND-PRIVACY-CONTRACT.md | f2fcf2f77ca22daa96bd7bfaa824c5070152dc0f0e0dda04870dca1318ea5479 |
| DERIVED-ANALYTICS-CONTRACT.md | d588f4e5c987c8be65c4427825fca8b2ecb5a3584e39650476dae6385a36c7ca |

Reviewer pre-write baseline covers all 12 dirty files. Existing review history
was **79,297 bytes**, SHA-256
`3302153a15ae7641e7e4ba67b5280695215828d5d4f3f36c14e594dba3c2f714`.
Only this log is appended; all 6 packet design/response files and 5 unrelated
visualization/research-plan files are protected. Personal recordings/database
were neither read nor written. Active session state remains **unknown** and no
runtime action occurred. No installs, commits, pushes, Linear updates, hardware/
model calls, service mutations or automatic agents.

Post-append verification returned **exit 0**: all 11 other protected files
retained their SHA-256, the exact original 79,297-byte reviewer prefix was
unchanged, all 7 Markdown files passed scoped link/fence/whitespace checks,
and exactly one Cycle 004 with F01–F08 resolved for design and the explicit
user approval gate was present. The dirty path set was unchanged;
`git diff --check` returned **exit 0**.

**Decisions needed / next actor:** the user's **explicit implementation approval**
for a named DOE-89 scope. No new track/product choice is needed. Approval is
not inferred from the reviewer verdict or a copied handoff. No further design
correction pass is requested; wait for the user.

### Copyable implementer handoff — approval gate

```text
FOR ANTIGRAVITY — IMPLEMENTER

Work context: DOE-89 phases 1–4 in /Users/joshc/develop/museboard.
Feature packet: /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents
You are Antigravity, the Implementer; Codex is the independent Reviewer/Coordinator. The user relays prompts.

Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md, repo AGENTS.md/required docs, current packet README.md, PLAN.md and all three contract documents, and:
- IMPLEMENTER-RESPONSES.md: “2026-12-09T07:47:28-06:00 — Response to Cycle 003 — DOE-89 phases 1–4 design corrections (F01, F04, F05, F06, F07)”.
- REVIEW-FEEDBACK.md: “2026-12-09T08:52:44-06:00 — Cycle 004 — DOE-89 design readiness and user implementation approval gate”.

Disposition: ready_for_user_implementation_approval.
F01–F08 are resolved FOR DESIGN ONLY. No implementation or hardware acceptance is claimed.
Next actor: USER. WAIT for explicit user implementation approval. Pasting this handoff or Codex's design readiness does not grant approval. Do not edit application code, tests or manifests, install anything, probe/restart services, access hardware, update Linear, commit/push or start DOE-90/91 now. No further design-correction pass is requested.

Binding UD-01: Track 3 is NiceGUI AND Lichtblick; do not re-ask.
Sequence remains DOE-89 -> DOE-90 -> DOE-91.

If the user later explicitly approves a DOE-89 implementation slice, record the actual approval/source/scope in IMPLEMENTER-RESPONSES.md before dependent work. Follow only that approved scope and this reviewed design, using meaningful failing behavior tests first and independent Codex verification afterward. Code approval alone does not authorize hardware trials, installations or production service changes.
Before backend edits that can reload the API, check current session/recording state and protect any active recording.

Preserve four-channel EEG/CSV, markers/original timestamps/history/open ranges, v1 reviews and digests, default transport/single BLE owner, private storage and unrelated visualization/research-plan edits.

Remaining future acceptance obligations:
- Implement and verify the declared compatibility, framing, sequencing, debug race/privacy/storage, bounded lifecycle, numerical analytics, range/parity and detector behavior with isolated database AND recording roots.
- Run applicable focused checks and full check/build/e2e evidence after authorized implementation.
- Confirm the configured incoming CONTROL mode on fw 3.1.29 during a separately authorized trial; valid JSON alone does not verify the hardware wire format.
- Keep Stage 3B numeric 0x53 disabled until its authorized live verification. Retain neutral raw channel identities/units.
- N13 timing/loss/scaling, N14 contact and N17/stability obligations remain open; references/tolerances require agreement before trials. TODO N18 synthetic success never completes them.

Only after DOE-89 is independently accepted by Codex, perform the authorized documentation/Linear closeout with fresh evidence and remaining hardware obligations and provide the DOE-90 kickoff carrying verified producer contracts/revisions, evidence, relevant docs and DOE-91 awareness. Missing required hardware acceptance keeps DOE-89 open unless the user explicitly accepts moving that obligation. Do not start downstream work automatically.

No work is required from you until the user's explicit approval or next instruction.
```

## 2026-12-09T13:30:27-06:00 — Cycle 005 — DOE-89 phases 1–4 software-only implementation verification

**Verdict:** `changes_requested` for DOE-89 phases 1–4 software-only implementation.
**Next actor:** **Antigravity (implementer)** within the existing software-only approval.
**Acceptance:** useful slices are independently verified, but this implementation is not accepted and DOE-89 must remain open. No DOE-90 kickoff/implementation or upstream closeout is authorized by this verdict.

### Standing authority update and exact submission reviewed

This entry supersedes the original standing phase/authority and latest-cycle fields **prospectively**, without rewriting their history. Latest cycle: **005**, implementation verification. Cycle 004 resolved F01–F08 for **design only**; that historical disposition remains intact. Software implementation is now authorized by the user's **"Yes, proceed." at 2026-12-09T09:28:27-06:00**, recorded in `IMPLEMENTER-RESPONSES.md` under **2026-12-09T09:31:56-06:00 — Explicit User Implementation Approval Recorded (DOE-89 Phases 1–4 Software-Only)** and expressly confirmed in the current user request.

Reviewed author submission: **2026-12-09T11:46:24-06:00 — Implementation Report — DOE-89 Phases 1–4 Software-Only (Cycle 005 Review Request)** in that same response log. Claims of addressing F01–F08 were verified against actual source and runtime cases, not adopted as acceptance.

UD-01 remains **Track 3: NiceGUI AND Lichtblick**, selected 2026-12-09. Delivery remains **DOE-89 → DOE-90 → DOE-91**. Authority excludes hardware, Stage 3B enablement, production service changes, installs, commits/pushes, model calls and downstream implementation. Firmware 3.1.29 incoming CONTROL mode confirmation and physical N13/N14/N17 evidence remain open. Hardware trials require separate authorization and agreed N13/N14 reference/tolerances.

### Inputs, inspected state and independent verification

Read the invoked human-relayed review skill and handoffs, AGENTS and required project documents, standing history/Cycle 004, both exact response sections, and current packet documents. The three normative contracts retain their exact Cycle 004 SHA-256 identities. Reviewed actual acquisition protocol/framing/CONTROL/session/worker/adapter/service, capture manager/writers/readers/guard/API, shared spectral/detector/live/offline analytics and their tests. Required legacy spectral/review/visualization boundaries remain unchanged in Git. Root HEAD remains `e7232b02b94fc06f74d8a907fd27ab7e243c6478`; implementation is an uncommitted tracked/untracked working-tree delta.

Refreshed Linear DOE-88/89/90/91 descriptions, dependencies and comments read-only. Statuses remain Backlog/Todo/Backlog/Backlog; DOE-89 blocks DOE-90, which blocks DOE-91, and all four comment pages are empty with `hasNextPage=false`. No Linear update.

Inspected package scripts, Playwright's fixture server, app lifespan/storage selection and test constructors before executing. The normal `127.0.0.1:8000/api/sessions/current` read-only probe returned `URLError`; active-session state is **unknown**, not proven idle. Did not start/reload the normal app, scan, connect or access hardware. Tests use disposable DB/recordings and scripted adapters; fallback test environment explicitly set both `MUSEBOARD_DB` and `MUSEBOARD_RECORDINGS_ROOT` under a fresh temporary directory. Ports 8001/5174 were unoccupied before Playwright.

Independent commands used Node **24.21.0** via `PATH="/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH"`:

| Check | Actual result and meaning |
| --- | --- |
| `npm run check:all` | **exit 0**. Ruff format/check, Pyright (0 errors/warnings), Prettier/ESLint/tsc passed. Python **254 passed, 4 skipped in 56.51 s**, **89.06%** coverage ≥80%. Frontend **48 files / 218 tests passed**; coverage statements 86.63%, branches 76.11%, functions 87.87%, lines 89.16%; configured command passed. |
| Four Python skips | Unchanged physical N14 contact, N13 reference timing, N13 loss/order, N17 keepalive contracts in `test_openmuse_pending.py`. They are not acceptance passes. |
| `npm run build` | **exit 0**, built in **1.89 s**; existing large-chunk advisory remains. |
| `npm run e2e` | **exit 1: 8 passed, 2 failed (2.3 min)**. Phase 5 failed at `e2e/visualization-phase5.spec.ts:234` (Spectrogram Frames expected >0, received 0). Phase 4 failed at `e2e/visualization.spec.ts:485` (60 s timeout clicking "Switch to None (Raw)" after deliberate fault injection). |
| Scoped rerun: `npm run e2e -- --grep 'Phase 5 Dual Delta\|Phase 4 Butterchurn' --output=/tmp/museboard-cycle005.KKJNz4/e2e-rerun-results` | **exit 1: 1 passed, 1 failed (1.6 min)**. Phase 5 passed; Phase 4 again timed out at the same recovery click. No source changes between runs. |
| Rollback isolation of Phase 4 | With `MUSEBOARD_ENABLE_EXTENDED_TELEMETRY=0`, `npm run e2e -- --grep 'Phase 4 Butterchurn' --output=/tmp/museboard-cycle005.KKJNz4/e2e-rollback-results` also **exited 1**: one test timed out at 60 s, this time at `visualization.spec.ts:440` while requesting run status before fault injection. This does not establish a DOE-89 cause or a clean HEAD baseline. |
| Scoped packet Markdown validation | All 7 files have balanced fences and no trailing whitespace. **22 broken local links** in the new implementation-report section of `IMPLEMENTER-RESPONSES.md` (e.g. `backend/acquisition/protocol.py` resolves relative to the packet, not repo root). Other six packet files' local targets pass. This check therefore **does not pass overall**. |
| `git diff --check` | **exit 0**. |
| Reviewer synthetic probes | Two temporary Python scripts plus focused disposable fault/manifest/ignore/stop probes reproduced F09–F18 below. Probe programs exited 0 after reporting the unexpected behaviors; this is **defect reproduction**, not acceptance. |

Raw command outputs are local ephemeral evidence in `/tmp/museboard-cycle005.KKJNz4/`: `check-all.log`, `build.log`, `e2e.log`, `e2e-rerun.log`, `e2e-rollback.log`, `reviewer-probes.log`, `reviewer-probes-extra.log`, `reviewer-causal-valid-order.log`. Inputs/outcomes necessary to reproduce the findings are recorded below so review does not depend on temporary files surviving.

The injected `PaneFaultProbe` React exception is expected fixture behavior; the failed recovery click is not. Vitest Canvas/jsdom messages do not establish real Canvas/WebGL rendering. Vite proxy EPIPE messages occurred in failed browser teardown. No observed browser failure is attributed to the new telemetry code without causal evidence; unrelated visualization work must stay protected. Passing unit suites/build do not override these browser results or the independent telemetry counterexamples.

### Original per-ID dispositions — implementation scope

F01–F08 remain resolved **as design decisions**. The implementation obligations now have these separate dispositions; new concrete defects get stable F09–F18 IDs.

| ID | Software disposition | Blocking now? | Evidence / remaining requirement |
| --- | --- | --- | --- |
| F01 | partially_verified | Yes | Additive event families, strict wire decoding, legacy event filtering, observer API and single timestamp fallback exist and their tests pass. Primary-vector bound and producer freshness/terminal lifecycle remain incorrect (F13/F17; cleanup F09). |
| F02 | partially_verified | Yes | Counter/high-water/clock metadata tests pass; discontinuity diagnostics can be lost before reaching capture (F18), and durable manifest accounting loses information (F15). N13 stays physically unvalidated. |
| F03 | partially_verified | Yes | Opt-in separate files, CSV/recovery/rollback and private permissions have portable coverage. Failed telemetry writer remains reported as recording (F14); finalized manifest loses stream/error/cap evidence (F15). |
| F04 | partially_verified | Yes | Default-off sink preparation, lane splitting and dequeue sequencing have passing cases. Shutdown cancellation, ACK identity/state reconciliation and privacy-root enforcement have reproduced defects (F09/F10/F16). |
| F05 | partially_verified | Yes | Shared 512/64 spectral math, causal history, range support and immutable sibling reviews have passing numerical tests. Saturated valid scores raise validation errors (F11); capture stop loses queued aligned results (F13). |
| F06 | partially_verified | Yes | Versioned detector formulas, causal sample predicate and N14-unverified contact rules have passing tests. Future IMU state leaks into earlier live windows despite zero drops (F12). |
| F07 | partially_verified; software slice has no new blocking finding | No new F07 blocker | Bounded traversal, explicit CONTROL modes and Stage 3A framing exercised by portable tests. Production worker hardcodes Stage 3B disabled. No live firmware-mode or physical numeric 0x53 acceptance claimed. |
| F08 | changes_requested | Yes — Medium | Reconcile the packet's stale "no approval/all unexecuted" status with recorded software approval, implementation and this verification receipt; repair 22 report links; retain original failed browser attempts and investigate the repeatable Phase 4 failure without silently editing unrelated visualization. Existing upstream closeout/Linear and hardware gates remain deferred. |

### New implementation findings and required outcomes

#### F09 — High / blocking — Cancelled raw side-channel aborts essential session cleanup

**Evidence:** `backend/acquisition/service.py:907` cancels `raw_task`, then awaits it under `suppress(Exception)`. `asyncio.CancelledError` escapes that handler. A synthetic adapter with the ordinary connected/EEG stream and a pending `raw_debug_events()` iterator, with `event_timeout=.15`, reproduced: `wait_session → CancelledError`, **adapter.stop calls=0**, **run ended=false**, **capture status=recording**. Raw debug was never armed. NativeAdapter exposes this iterator for both transports, so the risk is not confined to opt-in debug.

**Required outcome / proving checks:** cancellation-safe finalization must always close/join the transport, retain hardware ownership on actual cleanup failure, stop/flush recording and persist terminal run/session state. Handle expected raw-reader cancellation explicitly without swallowing caller cancellation or skipping cleanup. Add service-through-scripted-worker cases for pre-connect cancellation, timeout, error/EOF and explicit stop with a pending raw reader, debug both off/on. Verify no lease/process/task/writer remains and recording history is truthful.

#### F10 — High / blocking — Debug ACK correlation and failed-disarm state are incomplete

**Evidence:** `service.py:1058` matches debug ACKs only by request ID; `_arm_raw_debug` accepts `applied/enabled` without checking capture ID/generation. A matching-request ACK for **other-capture / generation 999** acknowledged a generation-1 arm as **armed_recording / true**. Separately, stopping an armed capture when disarm ACK never arrives leaves **raw_debug_state=armed_recording, raw_debug_enabled=false**; `stop_capture:480` ignores `_send_disarm`'s false result. The pre-lock unconfirmed-state check is not revalidated after acquiring the lock, so queued arm requests also need protection.

**Required outcome / proving checks:** correlate the complete request/capture/generation/expected-state tuple; ignore mismatches without claiming saved state. On failed disarm, expose `unconfirmed_worker_state` and block subsequent arms until reconnect, including already queued requests. Bound the whole send/ACK/reconciliation operation and make cancellation roll back/reconcile the prepared sink. Test wrong capture/generation, late ACK, failed stop-disarm followed by a second capture/re-arm, overlapping transitions and cancelled requests. Apply session/capture/generation filtering before opt-in observer delivery as well as disk delivery.

#### F11 — High / blocking — Finite logistic scores can terminate analytics

**Evidence:** `bands_v2.py:237` clamps the exponent to ±60, but `1/(1+exp(-60))` rounds to **1.0** in binary64. `ChannelBandsSnapshot` correctly requires valid scores strictly inside (0,1), so construction raises `ValidationError`. Reproduced with 20 valid prior log-power values `i*1e-6 (i=0..19)`, then current log-power **1.0**. Values are finite and baseline scale exceeds the constant threshold. The live worker loop has no enclosing recovery path for such an exception; the same scorer is used offline.

**Required outcome / proving checks:** implement numerically stable saturation consistent with the reviewed open-interval contract, without weakening validation or silently killing the DSP thread. Test both extreme score directions, low-but-nonconstant baselines and realistic power changes, through the shared scorer, live producer and offline endpoint. Subsequent windows must continue to publish, with finite validated scores or an explicit honest failure state.

#### F12 — High / blocking — Future IMU state contaminates earlier live windows

**Evidence:** `live_runner.py:440` drains **all** queued IMU into scope state before processing the oldest queued EEG sample. Although sample selection later filters by window end, `add_imu` has already updated `imu_gapped`, `last_imu_elapsed` and `imu_ever_seen` using future samples. Valid monotonically ordered, interleaved ingress of **512 EEG samples at 256 Hz**, **104 clean IMU samples at 52 Hz**, then a future IMU gap at **2.5 s**, with queues held until the batch is ready, produced **unknown_gapped** for the EEG window ending **1.99609375 s**, with **zero EEG/IMU drops**. The future gap is outside its causal support. The final probe used valid increasing global sequence/observation ordering and observation stamps in the past; earlier exploratory probes grouped inputs by stream or used accelerated future timestamps and were replaced by this corrected reproduction. Freshness conclusions use only the measured-age rerun.

**Required outcome / proving checks:** advance auxiliary samples **and all associated gap/seen/freshness state** only through each EEG window's causal end key, using bounded history. Future data must neither invalidate an earlier window nor evict its required history. Compare live/offline artifacts/contact across delayed DSP batches, future clean/gapped IMU, same-time sequence ties and IMU overflow/recovery, with parity labels reflecting actual comparability.

#### F13 — High / blocking — Freshness and capture/session analytics shutdown are not implemented

**Evidence:** after a completed live window, a **2.15 s** idle wait and a measured **3.20 s age of the last EEG observation**, the live runner emitted **zero updates** and its latest snapshot still said **fresh**. `_SnapshotParams` defaults to fresh; no idle stale publisher exists. `on_session_state` only stores ended run IDs, which the worker never consumes. `on_capture_stopped` immediately discards the capture scope. Holding its queue lock, enqueueing a complete 512-sample capture window and then invoking capture-stopped before releasing the lock produced **one live-session snapshot, zero capture-aligned snapshots, zero drops**. Saved offline input would contain a complete window.

**Required outcome / proving checks:** publish monotonic stale (>2 s) and terminal ended states; invalidate candidate freshness honestly. Drain/finalize the capture's queued work under a bounded lifecycle before discarding its scope, or explicitly report actual loss/divergence. Prevent late work from an ended run/capture being published into a new session or capture. Test immediate stop with pending complete/partial windows, stop/restart and second capture, idle freshness without browser input, and thread termination. Do not rely on tests calling `drain_idle()` before every user stop.

#### F14 — High / blocking — Auxiliary storage failure is hidden while capture continues

**Evidence:** `CaptureManager._merge_live_writer_state:459` reads `tel_writer.error` but changes capture status only after the primary SampleWriter finishes. In a disposable capture, pre-create the intended `imu.ndjson` as a directory, then offer one valid IMU event: the real telemetry writer ends with **"Telemetry recording file write failed."**, but `captures.get` returns **status=recording, message=null, streams_incomplete=[]**, while the primary writer continues. A separate terminal-state injection reproduced the same manager behavior. The existing test checks only after explicit `mgr.stop()`, masking the live failure.

**Required outcome / proving checks:** immediately make non-debug telemetry overflow/open/write/flush failures visible as failed/incomplete capture state, preserve valid prefixes and reconcile writers/active capture mapping without disrupting the BLE session. Mark affected streams accurately. Exercise the real failing writer path and API polling **before explicit stop**, then cleanup/recovery/new capture; keep raw-debug-only limits isolated.

#### F15 — Medium / blocking — Finalization discards durable stream/integrity evidence

**Evidence:** `_finalize_stopped_capture:506` removes telemetry writers before building the final manifest. `_stats_for_stream` reconstructs only row count/size, losing first/last times and detailed completeness/error. A clean one-row IMU stream stopped/reopened as **row_count=1, first_elapsed_seconds=null, last_elapsed_seconds=null**. For a deliberately tiny debug byte cap, the writer reports **stopped_byte_limit_reached** before stop, but the final manifest reports policy **complete** and stream **disabled_by_default**. `manifest()` restores handshake from disk but not durable discontinuity counts or stream details after restart.

**Required outcome / proving checks:** persist authoritative per-stream counters, actual elapsed bounds, observed layout/rate, completeness/error, debug cap/overflow policy and integrity summary before releasing writer state; reopen must preserve them. Verify normal stop, cap/overflow/write error, restart and marker edits do not erase evidence or relabel incomplete data complete. Preserve legacy v1 manifest keys and marker history.

#### F16 — High / blocking — Private-root guard trusts names and misses symlink ancestors

**Evidence:** `storage_guard.py:31` accepts repo-local roots by top-level name without consulting Git tracking/ignore state. In a temporary Git repository with `recordings/*` and an exception `!recordings/published/`, **git check-ignore exits 1** for `recordings/published`, yet the guard allows it. It also allows an external user-created symlink ancestor `root/link/sub` when only `link` is a symlink, because ancestor checking runs only under the project root. These checks inspected path policy only; no private capture was written into unsafe locations.

**Required outcome / proving checks:** enforce actual ignored/untracked status for repository destinations, reject tracked entries and custom symlink traversal for all configured roots/targets, while explicitly accommodating macOS system aliases used by temporary storage. Keep SDK/public-share refusal. Test Git negation/tracked descendants, repo-relative and external symlink ancestors and every private-output entry point, not only raw-debug arming. Never delete pre-existing files.

#### F17 — Medium / blocking — Primary EEG schema does not enforce the approved four-channel bound

**Evidence:** `protocol.py:188` EegEvent inherits unbounded channel/value lists. The strict EventDecoder accepts an OpenMuse primary event with **TP9, AF7, AF8, TP10, AUX_1 / five values**. This contradicts Producer §1.1–1.2 (`1..4` primary channels); legacy offline review still caps channels at four. First-party framing emits four correctly, but the public typed producer boundary does not enforce its promised invariant.

**Required outcome / proving checks:** enforce the approved primary cardinality while retaining legal old one-to-four-channel records/LibMuse input and the separate AUX family. Reject widened primary input at the wire/model boundary before capture/observers; test saved legacy records and malformed five/eight-channel primary events without weakening the existing strict decoder.

#### F18 — Medium / blocking — Discontinuity audit can disappear when a packet emits no samples

**Evidence:** `TelemetryPacketDecoder.feed_notification:114` returns standalone discontinuity records, but `openmuse_session._Session.receive:194` discards that return and never consumes envelope.discontinuities. Synthetic packets on one characteristic: valid EEG packet index **1**, unknown-tag packet index **3**, valid EEG packet index **4**. The tracker records **one skipped counter step**, yet downstream receives **eight EEG events and no discontinuity indication**. The skip attached to the no-sample packet is lost; packet 4 is consecutive to 3. Capture records discontinuities only from surviving event metadata.

**Required outcome / proving checks:** carry all sanitized counter/framing diagnostics through an explicit compatible producer/capture path, or retain and attach a pending diagnostic with correct scope before the next affected data. Preserve no-sample/unknown/malformed packet evidence without exposing raw bytes by default; ensure derived windows cannot silently span a known relevant break. Test unknown/truncated/no-output packets between valid packets and verify reopen/export/integrity summary. Do not turn counter hypotheses into physically validated missing-sample counts.

### Accepted slices, remaining gates and handoff

Portable tests independently support additive event extraction, explicit-mode CONTROL framing/allowlisting, safe Stage 3A 0x53 traversal, essential-first wire numbering and lane separation, opt-in per-stream CSV paths, core spectral/detector numerical examples, immutable v2 report reopen/range rules and unchanged v1 review behavior. These are **accepted observations**, not acceptance of the whole producer/capture/analytics capability.

No new user product decision is required to correct F08–F18 within DOE-89's existing software authority. Do not weaken the contracts to fit the defects. After corrections, run focused regression tests first, then applicable full checks/build/e2e with isolated storage; preserve original failures, report attribution/limitations, and request **Cycle 006** independent verification. Add a current packet status/obligation receipt without rewriting reviewer history or claiming missing physical acceptance.

Only after independent DOE-89 implementation acceptance may the standing documentation/Linear closeout proceed with fresh evidence and explicit remaining hardware obligations. DOE-89 stays open while required physical evidence is missing unless the user explicitly accepts moving that obligation. A DOE-90 kickoff must carry the verified producer contract/revision/evidence/docs and DOE-91 awareness; it does not authorize starting either downstream issue. Explicit user closeout/handoff acceptance remains required before DOE-90 starts.

### Preservation receipt

Pre-write baseline: **51 dirty tracked/untracked files**, including additional unrelated community/research/visualization material present at review start; no attribution of those edits is inferred. All 51 hashes matched before writing this entry. Pre-existing REVIEW-FEEDBACK history was **93,525 bytes**, SHA-256 **1f6ab99900c9d521e540ea9e02ac429350d670182be4f33aa7fcd144f7c0a3d9**.

Only this reviewer-owned log is appended. Application code/tests, packet design/response files, all unrelated dirty work and the original reviewer prefix are protected. Personal recordings/database contents were not opened; disposable test storage and mocked/scripted input were used. No production mutation, hardware, installation, commit/push or downstream work occurred. Post-append verification confirmed the exact original 93,525-byte prefix SHA-256, all other 50 baseline file hashes unchanged, an unchanged dirty-path set, and exactly one Cycle 005 at line 1180. The scoped Markdown checker exited 1 only for the same 22 implementation-report links; all seven files retained balanced fences and no trailing whitespace. `git diff --check` exited 0. Playwright released its fixture listeners on ports 8001/5174.

### Copyable next implementer handoff

```text
FOR ANTIGRAVITY — IMPLEMENTER

Continue DOE-89 phases 1–4 software-only corrections in /Users/joshc/develop/museboard. Feature packet: /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents. Codex is the independent reviewer; the human relays prompts.

Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/references/handoffs.md, repo AGENTS.md and required docs, the packet's README.md, PLAN.md, PRODUCER-CONTRACT.md, CAPTURE-AND-PRIVACY-CONTRACT.md and DERIVED-ANALYTICS-CONTRACT.md, and REVIEW-FEEDBACK.md Cycle 005 at "2026-12-09T13:30:27-06:00 — Cycle 005 — DOE-89 phases 1–4 software-only implementation verification". Read your IMPLEMENTER-RESPONSES.md approval record at 2026-12-09T09:31:56-06:00 and implementation report at 2026-12-09T11:46:24-06:00.

Disposition: changes_requested. F01–F08 remain accepted as design; software is only partially verified. Existing authority is DOE-89 software-only implementation/corrections under the user's "Yes, proceed." at 2026-12-09T09:28:27-06:00. No new approval is needed for corrections within that scope. UD-01 is settled: NiceGUI AND Lichtblick. Sequence remains DOE-89 → DOE-90 → DOE-91.

Correct F08 and new F09–F18 using the review entry's exact reproductions and required outcomes:
- F09 cancellation-safe session/transport/capture cleanup.
- F10 complete debug ACK identity, failed-disarm/unconfirmed state and serialized/cancelled transition reconciliation.
- F11 validated open-interval score saturation without stopping analytics.
- F12 strictly causal auxiliary state and live/offline parity under queued batches.
- F13 stale/ended publication and bounded draining of pending capture analytics.
- F14 immediate truthful capture failure when non-debug telemetry storage fails.
- F15 durable stream timing/completeness/error/debug-cap/integrity metadata across stop/reopen.
- F16 actual Git ignore/tracking checks and safe symlink-ancestor handling for private outputs.
- F17 primary EEG 1–4-channel schema bound with legacy compatibility.
- F18 preserve no-sample packet discontinuity diagnostics through producer/capture.
- F08 current packet approval/status/obligation receipt, 22 report-link fixes and honest browser-failure accounting.

First reproduce and add meaningful failing regression tests, then implement the corrections. Preserve four-channel samples/CSV, marker revisions/open ranges, v1 review hashes, all unrelated dirty community/visualization/research work, private storage and any active recording. Do not edit reviewer history. Check active-session state before backend edits that could trigger reload. Keep Stage 3B disabled and live firmware/N13/N14/N17 obligations open. No hardware, installs, production service changes, commits/pushes or DOE-90/91 work.

Run focused checks, then the applicable full portable suite with isolated DB AND recordings and Node 24.21.0: npm run check:all, npm run build, npm run e2e. Reviewer results: check:all/build passed; full e2e 8 passed/2 failed; scoped rerun Phase 5 passed/Phase 4 failed; Phase 4 also timed out with extended telemetry disabled. Investigate attribution without silently broadening into unrelated visualization fixes or weakening tests. Preserve all failures and distinguish synthetic evidence from physical acceptance.

Append a timestamped per-ID response to Cycle 005 in /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md: addressed/partially_addressed/disputed_with_evidence/blocked, changed paths, exact commands/results, skipped checks and remaining gates. Do not declare reviewer acceptance or close DOE-89. Upstream doc/Linear closeout and DOE-90 kickoff remain gated on independent acceptance and the user's closeout/handoff decision.

End with one fenced reviewer return prompt naming your exact response section and requesting independent Cycle 006 verification, preserved REVIEW-FEEDBACK.md history and the next handoff.
```


## 2026-12-09T14:25:09-06:00 — Cycle 006 — DOE-89 Cycle 005 software-correction verification

**Disposition:** `changes_requested` for the submitted software-only corrections.
**Next actor:** **Antigravity**, within existing DOE-89 software authority.
**Acceptance:** F09/F10/F11/F12/F14/F17 are resolved for the verified software cases; F13/F15/F16/F18 still have concrete blocking counterexamples. F08 requires contract/evidence reconciliation. This is not DOE-89 acceptance or permission to start DOE-90.

### Submission, authority and protected baseline

Reviewed `IMPLEMENTER-RESPONSES.md`, **2026-12-09T14:16:36-06:00 — Response to Cycle 005 — DOE-89 Phases 1–4 Software-Only Corrections (F08, F09–F18)**, against Cycle 005 at **2026-12-09T13:30:27-06:00**. Author dispositions were treated as claims.

Standing authority is prospectively updated to **Cycle 006 software correction verification**. User approval remains **"Yes, proceed.", 2026-12-09T09:28:27-06:00**, recorded at 09:31:56 and confirmed by the current request. F01–F08 remain accepted **as design**. UD-01 is settled: **NiceGUI AND Lichtblick**. Sequence remains DOE-89 → DOE-90 → DOE-91. No new product/user choice is needed for these software corrections.

Hardware authorization, N13/N14 reference/tolerance agreement, live fw 3.1.29 CONTROL framing confirmation, Stage 3B numeric 0x53, and physical N13/N14/N17 acceptance remain separate open gates. No missing hardware acceptance is closed by this review. Upstream closeout/Linear updates and a DOE-90 kickoff remain gated on independent acceptance; neither AI starts downstream work.

HEAD is still `e7232b02b94fc06f74d8a907fd27ab7e243c6478`. Captured hashes of **52** current dirty tracked/untracked files before checks. Pre-existing reviewer history is **122,180 bytes**, SHA-256 **79fb7591503892b2c8c4bd0e1085b4ac198691dc8cdb96b4a9d770c2b529d526**, matching the implementer's stated preservation hash. Unrelated community/research/visualization files matched the prior review baseline. All 52 hashes still matched immediately before this append.

Read the skill/handoff rules, AGENTS, current submission, Cycle 005, updated README/PLAN and changed code/tests. Required root project documents and source research were read in this continuing loop; a current scoped Git diff confirms their unchanged state at the same HEAD. The three normative contracts remain byte-identical to Cycle 004 (producer `d16dbfcc…b18`, capture/privacy `f2fcf2f7…479`, derived `d588f4e5…7ca`); reused the full earlier reads and compared the relevant clauses to current code. This preservation is not proof that the frozen producer contract describes the newly added event.

Rechecked Linear statuses/relations/comments read-only: DOE-88 Backlog, DOE-89 Todo, DOE-90/91 Backlog; DOE-89 blocks DOE-90 which blocks DOE-91; all four comment pages empty and complete. No Linear mutation.

### Independent checks and limitations

Re-inspected app/test storage constructors, package scripts and isolated Playwright fixture server before execution. No relevant root script/server changes since Cycle 005. Fallback `MUSEBOARD_DB` **and** `MUSEBOARD_RECORDINGS_ROOT` were explicitly set under a new disposable directory; tests also use their own temporary roots. Synthetic adapters only. A read-only normal API probe returned `URLError`; active production-session state remains **unknown**. Did not start/reload the normal app, scan/connect or access hardware. Fixture ports 8001/5174 were free before execution and released afterward.

Commands used Node **24.21.0** by setting `PATH="/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH"`.

| Independent check | Actual result |
| --- | --- |
| `npm run check:all` | **exit 0**. Ruff format/check, Pyright and frontend formatting/lint/types passed. Python **266 passed, 4 skipped in 54.05 s**, **89.28%** coverage ≥80%. Frontend **48 files / 218 tests passed**. |
| Hardware skips | Unchanged N14 contact, N13 reference timing, N13 loss/order and N17 keepalive checks. Skips do not satisfy physical acceptance. |
| `npm run build` | **exit 0**, **631 ms**; large-bundle advisory retained. |
| `npm run e2e -- --output=<temporary>/e2e-results` | **exit 1: 8 passed / 2 failed (1.7 min)**. Phase 5 at `visualization-phase5.spec.ts:234`: Frames expected >0, received 0. Workspace scenario at `visualization.spec.ts:163`: timed out waiting for Alpha text while Welch stayed gapped/warming. Phase 4 fault isolation **passed (37.1 s)**. |
| Scoped browser rerun, telemetry explicitly enabled | `npm run e2e -- --grep 'Phase 5 Dual Delta\|Visualization workspace opens' --output=<temporary>/e2e-rerun-results`: **exit 0, 2 passed (30.4 s)**, no source changes. Retains rather than replaces the failed full run. |
| Scoped Markdown validation | **exit 0**, all **7** packet files: zero broken local links, unbalanced fences or trailing whitespace. The prior 22 report links are fixed. |
| `git diff --check` | **exit 0**. |
| Independent behavioral probes | Reviewer-only synthetic programs exited 0 after reporting outcomes: original F09/F11/F14 cases now behave correctly; new F13/F15/F16/F18 cases below remain wrong. Probe exit 0 means successful execution/reporting, not that the feature passed. |

Local ephemeral evidence: `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle006-ddbgy22u` contains `check-all.log`, `build.log`, `e2e.log`, `e2e-rerun.log`, `reviewer-probes.log`, `original-reproductions.log`, `mixed-stream-gap.log` and the reviewer probe source. Reproduction inputs/results below are durable so the next pass need not depend on temporary artifacts surviving.

The implementer's retained failed attempts/scoped passes are useful. Passing with telemetry enabled and disabled, and timing-sensitive assertions in unchanged tests, are evidence of intermittency; they **do not prove** the failures are unrelated to DOE-89 or establish a clean HEAD baseline. No visualization/e2e files were edited. Deliberately injected pane errors and test Canvas/jsdom limitations are distinct from unexpected assertion failures. These browser results remain disclosed; the four independent software defects already prevent acceptance.

### Per-ID correction dispositions

| ID | Disposition now | Severity / blocking | Independent evidence / remaining outcome |
| --- | --- | --- | --- |
| F08 | partially_addressed | Medium / yes | Approval/status and obligation tables updated; 22 links fixed; all 7 docs pass static checks. Producer contract still enumerates 14 NativeEvent variants and omits the new DiscontinuityEvent (runtime union has 15). Record the actual additive event/identity/dispatch contract and numerical saturation, preserve failed evidence, and qualify browser attribution. |
| F09 | resolved, software only | None / no | `_work` finally path and explicit raw-reader cancellation handling now reach transport/capture/store cleanup. Full regression covers timeout, pre-connect stop, error and EOF. Re-running the original pending-reader timeout probe returned completed, adapter.stop=1, run ended=true, capture stopped. |
| F10 | resolved for reviewed software cases | None / no | Pending ACK stores capture/generation/expected enabled state; handler checks tuple, lock rechecks active/unconfirmed state, arm cancellation reconciles, whole disarm send/ACK is bounded and stop exposes unconfirmed failure. Synthetic wrong-ACK, failed-disarm and cancelled-arm regression passed; raw observer delivery now also checks state/generation/capture. |
| F11 | resolved, software only | None / no | Original 20-prior-window near-constant log-power case now returns 0.999999999999 rather than raising. Exponent bound 34 and score epsilon 1e-12 preserve validated open-interval output. Shared scorer/live/offline regression cases passed. |
| F12 | resolved for reviewed causal batch case | None / no | Per-scope pending IMU is advanced through each EEG end key before updating gap/seen/freshness state. The delayed interleaved batch plus future 2.5 s gap regression now reports not_triggered for the 1.99609375 s window; fixed sample/state causality agrees with the reviewed predicate. |
| F13 | partially_addressed | High / yes | Idle stale publication, normal immediate-capture-stop draining and ordinary ended snapshots work in tests. A new run still clears the previous run's queued work/scopes before it is finalized; see reproduction below. |
| F14 | resolved for reviewed failure paths | None / no | Writer failure marks affected stream and invokes fatal callback; manager reports failed/error before explicit stop, requests primary finish and releases the active run mapping. Directory-collision integration regression passed; original terminal-error probe now returns failed with safe message. Primary thread completion is asynchronous, then joined on cleanup. |
| F15 | partially_addressed | Medium / yes | First/last elapsed bounds, cap policy and integrity details now survive normal stop/reopen/marker edits in tests. Original one-row IMU probe now preserves 0.25/0.25 s. Actual observed optics layout is still falsely represented by fixed manifest metadata; see below. |
| F16 | partially_addressed | High / yes | External symlink ancestors, tracked descendants and a negated root are rejected in passing regressions. Checking one invented NDJSON filename still permits real private JSON/temp/report outputs to be unignored. |
| F17 | resolved for production producer boundaries | None / no | OpenMuse/packet-backed model validation rejects widened primary vectors and service rejects >4 for all transports before capture/observer delivery. Tests preserve old 1–4-channel records. Unframed legacy model parsing remains broader for existing saved-input validation; it does not bypass live service cardinality checks. |
| F18 | partially_addressed | High / yes | Original no-sample skip now has a standalone event and a pending flag. Deduplication collapses distinct occurrences, and an intervening battery event consumes the pending flag so EEG analysis can span the known break. |

Original obligation carry-forward: **F01/F02/F03/F04/F05 remain partially verified** through the open lifecycle, metadata/privacy and discontinuity cases above. **F06's reviewed software candidate rules and F07's bounded framing/explicit-mode CONTROL/Stage 3A slices have no new blocking finding**; N14 and Stage 3B/live framing obligations remain open. Design decisions F01–F08 are unchanged. This table resolves only the evidenced software findings, not physical acceptance.

### F13 remaining case — rapid next run destroys pending prior analytics

**Source:** `backend/analysis/live_runner.py:518`, `_reset_for_run` clears EEG/IMU queues and capture scopes and replaces `_live_scope`; `_closing_runs` is processed later against only that current scope.

**Independent reproduction:** on the asyncio ingress thread, hold `live._cond` to model a delayed DSP worker; enqueue **512** valid EEG frames for run A at 256 Hz with increasing sequence/observation times; call `on_session_state(A, session_ended=True)`; before releasing the lock deliver the first event for run B. Release, let the worker run and inspect publications. Result: **A fresh snapshots=0, A ended snapshots=0, worker errors=0**. All samples fit the bounded queue; this is not an injected overflow. The current regression waits for A's terminal result before creating the next run and misses this order.

**Required outcome / proof:** preserve and finish per-run/per-capture closing state across immediate next-run ingress, or establish a bounded completion barrier before releasing that state. Do not silently clear accepted input or report it comparable with zero drops. Publish exactly one appropriate terminal result per closed scope and prevent late old work from contaminating B's cache/observer identity. Cover queued and in-progress DSP, active/stopped capture, A-end/B-start without a test-only drain, and shutdown timeout/failure honesty. Keep hardware ownership and new-session checks independent of DSP work.

### F15 remaining case — manifest channel identity does not match saved optics

**Source:** `capture/manager.py`, `_STREAM_META["optics"]` and `_build_streams_manifest` still assign the fixed 0x36 sixteen-channel list rather than observed layouts.

**Independent reproduction:** start a disposable capture; offer one valid **OpticsEvent source_tag=0x34**, channels exactly its four canonical names, values [1,2,3,4]; stop and read the manifest. Result: **input channels=4, manifest channels=16**. Elapsed first/last bounds correctly survive at approximately 0.20 s, so this isolates the remaining identity issue rather than reopening the repaired timing bug.

**Required outcome / proof:** persist truthful observed channel layouts/rates and distinguish declared/expected metadata from observed data, including captures with multiple optics variants. Reopen/marker edits/recovery must retain the distinction. Test 0x34/0x35/0x36 and variable battery source/rate representation. Do not infer that every listed sensor/channel was present from a preset expectation.

### F16 remaining case — the invented ignore probe does not protect actual files

**Source:** `capture/storage_guard.py:53`, `_check_git_ignored_and_untracked` tests only `<root>/__museboard_private_probe__.ndjson`; callers validate the root, then check target symlinks without verifying target Git status.

**Independent reproduction:** create a disposable Git repo whose only ignore rule is **`recordings/**/*.ndjson`**. Configure recordings root under it. The guard accepts the root. Start/stop a synthetic capture through CaptureManager. **manifest.json is written successfully, but git check-ignore --no-index on that actual path exits 1 (not ignored)**. No real personal data or source repo file was used.

**Required outcome / proof:** validate every actual private destination before creation/publication (signal, manifest, temp, raw debug and analysis/report JSON), accounting for extension-specific and nested Git negations, as well as tracked files/descendants. A representative probe is insufficient evidence for all outputs. Preserve the repaired ancestor/symlink/SDK-root protections and never delete pre-existing files. Test through real producer/capture/report entry points and assert zero unsafe file creation, not just root-validator behavior.

### F18 remaining cases — occurrence identity and mixed-stream invalidation

**Distinct occurrences lost:** `CaptureManager._write_discontinuity_row:465` deduplicates by **(continuity_epoch, characteristic_uuid, kind)**. Two distinct standalone events, same characteristic and epoch 0, both inferred_packet_skip, at packet indices **3 and 6** and different observation times, produce **one** persisted row and summary count **1**. Forward skips do not inherently increment the continuity epoch. Suppressing repeated standalone/sample representations is needed; suppressing later independent occurrences is wrong.

**Known break still crossed:** `openmuse_framing._propagate_pending_discontinuities:383` consumes the pending characteristic break on the first next item, regardless of stream, while live analytics ignores standalone discontinuity events. An independent end-to-end decoder/shared-engine probe feeds:
1. **127 valid EEG packets (508 samples), indices 0–126**.
2. Unknown-tag packet **128**, recording an inferred skip of 127 with no samples.
3. Battery packet **129 (0x88)**.
4. EEG packet **130 (four samples)**.

Result: **one standalone diagnostic**; battery gets **inferred_packet_skip**; all four following EEG samples get **none**; shared EEG engine emits a **512-sample warming_up window with empty discontinuity summary** across the known break. The original unknown→EEG test passes because it has no intervening stream.

**Required outcome / proof:** carry sufficient immutable occurrence identity (notification/packet/subpacket identity or equivalent) through standalone diagnostics and propagated metadata so only the same occurrence is deduplicated, using bounded correlation state. Preserve relevant pending breaks for each affected stream/derived consumer; an unrelated sensor must not consume EEG invalidation. Test repeated same-kind skips in one epoch, counter wrap/duplicate representations, unknown/malformed→battery/IMU→EEG and mixed subpackets; assert durable counts and gapped/recovery windows.

Also repair the test integration gap at `backend/tests/acquisition/test_telemetry_capture.py:549`: its EEG branch calls **offer_telemetry()**, which ignores EEG, rather than the primary **offer()** path. It therefore does not test deduplication between the standalone event and its propagated primary sample representation. Run the actual service/serialization/capture paths together. Counter skip counts remain hypotheses unvalidated until N13, not physical missing-sample certification.

### F08 remaining documentation/evidence outcome

The current approval/status headers and obligation receipt are substantially improved and local links now work. The producer contract still has **no DiscontinuityEvent** and its NativeEvent union lists **14** variants while actual code lists **15**. Add an explicit implementation contract addendum with the corrected event payload/identity, dispatch/legacy exclusions, invalidation/deduplication and compatibility semantics; document stable numerical saturation constants where needed. Preserve the approved original decisions and provenance rather than weakening them to fit a defect. These are packet corrections, not premature upstream closeout.

Retain this cycle's full browser failures and scoped passes. Qualify the author's categorical "unrelated timing race" statement until causal/baseline evidence exists. Do not silently broaden the software correction into unrelated visualization work. After the four code fixes, run focused regressions and applicable full portable checks with isolation; report exact outcomes and any remaining browser limitation rather than manufacturing a clean full run.

### Preservation and remaining handoff gates

Only this reviewer log is appended. Post-write verification confirmed all **51 other baseline files** unchanged, the unchanged dirty-path set and the exact **122,180-byte reviewer-history prefix SHA-256** above. All **7** packet files passed local-link/fence/trailing-whitespace checks and `git diff --check` exited 0. Exactly one Cycle 006 section is present (line 1345); Playwright fixture ports 8001/5174 have no remaining listeners. No application/test/packet-author file edits, private recording/database reads, production service changes, hardware, installs, model calls, commit/push, automatic agents or downstream work occurred.

DOE-89 remains open. Only after independent implementation acceptance may the standing relevant-doc/Linear closeout proceed with fresh evidence and the remaining physical obligations, followed by a ready-to-paste DOE-90 kickoff carrying the verified producer revision/contract, evidence, relevant docs and DOE-91 awareness. Required missing hardware acceptance keeps the issue open unless the user explicitly accepts moving it. Explicit user closeout/handoff acceptance is still required before DOE-90 starts. No new user decision blocks the software corrections requested here.

### Copyable next implementer handoff

```text
FOR ANTIGRAVITY — IMPLEMENTER

Continue DOE-89 phases 1–4 software-only corrections in /Users/joshc/develop/museboard. Packet: /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents. Codex is the independent reviewer; the human relays prompts.

Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md in that skill folder, repo AGENTS.md and required docs, all current packet contracts/README/PLAN, REVIEW-FEEDBACK.md Cycle 006 at "2026-12-09T14:25:09-06:00 — Cycle 006 — DOE-89 Cycle 005 software-correction verification", and your IMPLEMENTER-RESPONSES.md response at 2026-12-09T14:16:36-06:00.

Disposition: changes_requested. F09, F10, F11, F12, F14 and F17 are resolved for the reviewed software cases. Preserve those fixes. F13, F15, F16 and F18 remain partially addressed/blocking; F08 remains partial for contract/evidence reconciliation. F01–F08 design decisions remain accepted.

Existing authority is DOE-89 software-only corrections under the user's "Yes, proceed." (2026-12-09T09:28:27-06:00). No additional approval is needed within that scope. UD-01 remains NiceGUI AND Lichtblick; sequence DOE-89 → DOE-90 → DOE-91.

Correct the exact Cycle 006 cases:
- F13: while the DSP queue is held, enqueue 512 EEG frames for run A, end A, then start run B. A currently loses both queued results and its ended snapshot. Preserve/drain old run and capture scopes with bounded lifecycle and prevent cross-run publication.
- F15: a recorded 0x34 optics event has four channels but its stopped manifest declares sixteen. Persist accurate observed layout/rate information, distinguish expected from observed data, and preserve it across reopen/marker edits.
- F16: .gitignore containing only recordings/**/*.ndjson allows the guard's probe, yet manifest.json is written unignored. Validate every real private output, including manifest/temp/analysis JSON and nested ignore exceptions; preserve symlink/tracked/SDK-root protections.
- F18: two distinct same-kind/characteristic/epoch breaks are saved as one. Deduplicate only repeated representations of the same occurrence using sufficient stable identity and bounded state. Also reproduce 508 EEG samples → unknown packet with a skip → battery packet → four EEG samples: a 512-sample warming_up window currently spans the known break. Preserve pending break effects for affected streams. Correct the regression test that sends EEG through offer_telemetry(), which ignores it.
- F08: reconcile the producer contract with the added DiscontinuityEvent and actual identity/dispatch/continuity semantics, and document numerical saturation where relevant. Add a correction receipt; do not weaken accepted requirements or rewrite reviewer history. Retain browser failures and qualify attribution.

First add meaningful failing regressions, then fix the owning boundaries. Run focused tests followed by npm run check:all, npm run build and npm run e2e with Node 24.21.0 and isolated database AND recording roots. Reviewer results: 266 Python passed/4 hardware skipped, 218 frontend passed, build passed; full browser run 8 passed/2 failed, followed by both failed cases passing on a scoped rerun. Retain both results; this does not prove a clean full run or an unrelated cause. Do not silently modify unrelated visualization/e2e work or weaken assertions.

Preserve four-channel samples/CSV, markers/revisions/open ranges, v1 review hashes, all unrelated dirty files, private storage and any active recording. Check current-session state before backend edits that could trigger reload. No reviewer-log edits, hardware, Stage 3B enablement, installs, production changes, commits/pushes or DOE-90/91 work. Firmware CONTROL confirmation and physical N13/N14/N17 obligations remain open. Upstream documentation/Linear closeout and downstream kickoff stay gated on independent acceptance and the user's handoff decision.

Append a timestamped per-ID response to Cycle 006 in /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md with addressed/partially_addressed/disputed_with_evidence/blocked, changed paths, actual checks/results, preservation evidence and remaining gates. End with one fenced reviewer return prompt naming your exact response section and requesting independent Cycle 007 verification and the next handoff.
```





---

## 2026-12-09T14:57:56-06:00 — Cycle 006 recheck — DOE-89 same-submission independent verification

**Verdict: `changes_requested`. Next actor: Antigravity (implementer).**
This is a recheck of the same Cycle 005 response, not a new implementation submission or a duplicate numbered Cycle 006. The existing **2026-12-09T14:25:09-06:00 — Cycle 006** entry was already present at review start and remains intact. Its four blocking counterexamples were independently reproduced in newly written reviewer-only synthetic probes; this receipt adds fresh execution and preservation evidence. No application code or tests were edited.

### Inputs, authority and preservation baseline

Reviewed the explicitly named skill and handoff reference, repo AGENTS and required project docs, Cycle 005 at **2026-12-09T13:30:27-06:00**, the existing Cycle 006, current README/PLAN/three contracts, and **2026-12-09T14:16:36-06:00 — Response to Cycle 005 — DOE-89 Phases 1–4 Software-Only Corrections (`F08`, `F09`–`F18`)**. Inspected actual production acquisition, capture/writer/privacy, shared scorer/live/offline paths and their regression tests; author claims were not adopted as acceptance.

Authority remains DOE-89 phases 1–4 **software-only**, user **"Yes, proceed.", 2026-12-09T09:28:27-06:00**. UD-01 remains **NiceGUI AND Lichtblick**, with **DOE-89 → DOE-90 → DOE-91**. No additional approval is needed for the corrective software work below. No hardware, installation, production restart, model calls, commits/pushes or downstream implementation occurred.

Baseline: HEAD **e7232b02b94fc06f74d8a907fd27ab7e243c6478**, **52 dirty tracked/untracked files**. Reviewer history at this recheck's start was **146,116 bytes**, SHA-256 **46e9b234a0f8ef61524d5fbe131854ea6d2a593695f6f4e55615b46efcf28042**. The first **122,180 bytes** still hash to the implementer's claimed **79fb7591503892b2c8c4bd0e1085b4ac198691dc8cdb96b4a9d770c2b529d526**; the added existing Cycle 006 therefore does not indicate an implementer history violation.

All six unrelated community/research/visualization document hashes match the implementer's preservation receipt. All three contracts match their Cycle 004 hashes: producer **d16dbfcc39b0627b4505102b8272d8fffdde7ad455bb6501afa76305b6c6db18**, capture/privacy **f2fcf2f77ca22daa96bd7bfaa824c5070152dc0f0e0dda04870dca1318ea5479**, derived **d588f4e5c987c8be65c4427825fca8b2ecb5a3584e39650476dae6385a36c7ca**. `git diff --exit-code` confirms unchanged legacy analysis models/spectral/review, visualization, frontend/e2e and root dependency manifests/locks against HEAD. Preservation does not certify new behavior or contract completeness.

Read-only Linear refresh confirms DOE-88 Backlog, DOE-89 Todo, DOE-90/91 Backlog, DOE-89 blocking DOE-90 and DOE-90 blocking DOE-91. All four comment lists are empty with `hasNextPage=false`. No Linear update.

### Independent checks and limits

Inspected package scripts, test app construction, storage selection and the scripted Playwright server first. Used Node **24.21.0**, `MUSEBOARD_ENABLE_EXTENDED_TELEMETRY=1`, and both `MUSEBOARD_DB` and `MUSEBOARD_RECORDINGS_ROOT` under a fresh disposable directory. `caffeinate -i` covered the long checks/browser run. Production API port 8000 returned `URLError`, so active production state remains **unknown**, not certified idle; no production process was started/reloaded. Fixture ports 8001/5174 were unavailable before the test servers started. No private database/recording contents were opened.

| Independent check | Actual result |
| --- | --- |
| `npm run check:all` | **exit 0**. Ruff format/check (120 files), Pyright 0 errors/warnings, frontend formatting/lint/types pass. Python **266 passed, 4 skipped, 63.79 s**, **89% coverage**. Frontend **48 files / 218 tests passed**; statements 86.63%, branches 76.11%, functions 87.87%, lines 89.16%; configured gates passed. |
| Four skips | Unchanged N14 contact, N13 reference timing, N13 loss/order and N17 keepalive contracts. These are not hardware passes. |
| `npm run build` | **exit 0**, **1.28 s**; existing large-chunk advisory retained. |
| `npm run e2e -- --output=<temporary>/e2e-results` | **exit 0, 10 passed (1.6 min)**. Phase 5 **16.8 s**, workspace **16.8 s**, Phase 4 **36.8 s**. No source changes or scoped retries; earlier failures remain disclosed. |
| Reviewer-only `PYTHONPATH="$PWD" uv run python <temporary>/probes.py` | **exit 0**, reproduces all four remaining findings below. Assertions intentionally assert the observed defects; successful probe execution is not feature acceptance. |
| Packet Markdown checks | **exit 0**, all **7** files: zero broken local links, unbalanced fences or trailing whitespace. |
| `git diff --check` | **exit 0**. |

All named F09–F18 regression tests ran as part of the full Python suite, including passing F09 cleanup, F10 ACK/reconciliation, F11 shared/offline saturation, F12 future-IMU case, F13 stale/ordinary stop, F14/F15 real-writer failure/reopen, F16 negation/symlink, F17 protocol/service and F18 no-sample cases. Passing their narrower assertions does not refute the additional cases below. No redundant focused-suite rerun was needed after the full suite covered it.

Evidence directory: `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle006-recheck-52wh_5jj` (`baseline.json`, `check-all.log`, `build.log`, `e2e.log`, `probes.py`, `probes.log`, `markdown-check.json`). These are temporary local artifacts; the necessary reproduction inputs/outcomes are recorded here. Retain the implementer's earlier sandbox/full/scoped failures and the existing Cycle 006 failures/rerun; a subsequent pass does not erase them. The categorical claim that the timing-sensitive browser failures are unrelated to DOE-89 remains unsupported without causal/baseline evidence. Deliberately injected pane errors are expected fixture events, distinct from unexpected browser assertion failures.

### Per-ID dispositions

| ID | Disposition | Blocking | Independent basis / remaining outcome |
| --- | --- | --- | --- |
| F08 | partially_addressed | Medium / yes | Status/approval receipt and 22 report links are repaired. Producer contract still lists 14 NativeEvent variants while runtime has 15, omitting DiscontinuityEvent entirely; document its actual payload, occurrence identity, legacy exclusion, dispatch/dedup/invalidation and compatibility. Document stable score saturation and qualify browser attribution. |
| F09 | resolved for reviewed software cases | No | Finally cleanup explicitly awaits/catches cancelled raw-reader tasks and reaches transport/capture/store cleanup. Timeout, pre-connect stop, worker-error and EOF regression passed. |
| F10 | resolved for reviewed software cases | No | ACK correlation includes capture/generation/expected enabled state; lock rechecks and bounded reconciliation enforce unconfirmed state after failed disarm. Wrong tuple, failed stop-disarm and cancelled-arm regression passed. |
| F11 | resolved for reviewed software cases | No | Exponent clamp 34 and score clamp [1e-12, 1-1e-12] preserve strict (0,1) validation; shared scorer and offline extreme-input regressions passed; live worker catches unexpected processing exceptions. |
| F12 | resolved for reviewed causal batch case | No | Pending IMU advances state only through each EEG observation/sequence key. Delayed-batch future-gap regression and live/offline parity suite passed. |
| F13 | partially_addressed | High / yes | Stale/ordinary stop cases pass; next-run reset still discards accepted old-run queues/scopes before terminal publication. Independent reproduction below confirms it. |
| F14 | resolved for reviewed failure paths | No | Fatal writer callback/manager merge make the capture failed/incomplete before user stop and release the run mapping. Real IMU-file directory-collision/new-capture regression passed. |
| F15 | partially_addressed | Medium / yes | Timing/cap/integrity preservation cases pass; observed optics layout remains falsely declared as fixed sixteen channels. |
| F16 | partially_addressed | High / yes | Negated-root/tracked-descendant/external-symlink cases pass; invented NDJSON probe still permits real JSON/temp/report outputs to be unignored. |
| F17 | resolved for reviewed production boundaries | No | OpenMuse/packet-backed schema and all live service ingress enforce at most four primary channels. Both regressions passed; legacy saved-input compatibility remains. |
| F18 | partially_addressed | High / yes | Standalone no-sample events now survive, but distinct occurrences collapse and an intervening non-EEG item consumes pending EEG invalidation. |

F01–F08 accepted design decisions remain unchanged. Original F01–F05 implementation obligations remain partially verified through the open lifecycle/identity/privacy/continuity cases; reviewed F06 causal-candidate and F07 framing/CONTROL/Stage 3A slices have no new blocker. Physical timing/contact acceptance, numeric Stage 3B and live framing remain open.

### Reproduced remaining counterexamples and required proof

- **F13 — queued run A then immediate run B:** hold `live._cond` on the asyncio ingress thread; enqueue **512** valid four-channel EEG frames for A at 256 Hz; signal A ended; deliver B's first frame before releasing the lock. Observations are in the past/current monotonic interval and queues do not overflow. Result: **A snapshots=0, A ended=0, worker errors=0, drops=0**. [live_runner.py](../../../backend/analysis/live_runner.py#L518) clears accepted queues/capture scopes and replaces the live scope. Preserve/drain closing scopes across immediate A-end/B-start with bounded completion and correct identity; prove queued/in-progress DSP and capture scopes cannot vanish or publish into B. Current test waits for A's end before proceeding and misses this ordering.
- **F15 — actual optics versus manifest:** record one `OpticsEvent(source_tag="0x34")` with its canonical **four** channels and values `[1,2,3,4]`, then stop. Result: **actual channels=4, manifest channels=16**, while first elapsed correctly survives at approximately **0.20 s**. [manager.py](../../../backend/capture/manager.py#L95) and its manifest builder still use fixed 0x36 metadata. Persist truthful observed layouts/rates separately from expectations; cover 0x34/0x35/0x36, mixed variants, battery source/rate, reopen/recovery/marker edits.
- **F16 — unsafe JSON file created:** disposable Git repo with only `recordings/**/*.ndjson` ignored; configure CaptureManager with that project/root, start/stop a synthetic capture. Root validation passes and **manifest.json is created**, but actual-path **`git check-ignore -q --no-index` exits 1**. [storage_guard.py](../../../backend/capture/storage_guard.py#L71) tests one invented `.ndjson` filename. Validate every real destination before creation/publication, including signals, manifest/temp, debug and analysis/report JSON, nested exceptions and tracked targets. Preserve ancestor/symlink/SDK guards and assert zero unsafe output creation. No real private data was used.
- **F18 — independent skips merged:** submit two standalone `inferred_packet_skip` events at packet indices **3 and 6**, different observation times, same characteristic/epoch **0**. After stop, durable count is **1**, not 2. [manager.py](../../../backend/capture/manager.py#L472) deduplicates solely by `(epoch, characteristic, kind)`. Carry immutable occurrence identity through standalone and sample representations and bound correlation state; distinguish repeated representations from independent occurrences, including wrap.
- **F18 — battery consumes known EEG break:** decode **127** 0x11 EEG packets (indices **0–126**, **508 samples**), unknown-tag packet **128** (skip, no samples), battery packet **129**, then four EEG samples in packet **130**. Result: one standalone diagnostic; battery gets `inferred_packet_skip`; every following EEG sample gets `none`; shared engine emits **512-sample `warming_up` with empty discontinuity summary** across the known break. [openmuse_framing.py](../../../backend/acquisition/openmuse_framing.py#L383) pops the characteristic flag on the first next item; live analytics ignores standalone events. Preserve pending breaks for affected streams/derived consumers across battery/IMU/mixed subpackets; assert gapped and recovering windows. Repair [test_telemetry_capture.py](../../../backend/tests/acquisition/test_telemetry_capture.py#L549), which routes EEG via `offer_telemetry()` (ignored) instead of primary `offer()`, and prove the real serialization/service/capture path. Inferred counter skips remain unvalidated physical hypotheses until N13.

### Next gate and preservation

**DOE-89 remains open; DOE-90/91 remain unstarted.** Implementer corrects F08/F13/F15/F16/F18 within existing authority and returns for **Cycle 007** review. Upstream documentation/Linear closeout still waits for independent acceptance. Hardware authorization plus agreed N13/N14 references/tolerances, live fw 3.1.29 CONTROL confirmation, Stage 3B 0x53 numeric verification and physical N13/N14/N17 obligations remain separate. Missing required physical acceptance keeps DOE-89 open unless the user explicitly accepts moving it; explicit user closeout/handoff acceptance precedes starting DOE-90.

Pre-append verification matched all 52 baseline file hashes. This append is the sole source/document change. Post-append verification checks all 51 other hashes, unchanged dirty-path set, exact 146,116-byte historical prefix, packet Markdown and Git whitespace, and fixture-port cleanup. Application/tests, author-owned docs/contracts/response log and unrelated work remain preserved.


### Copyable next implementer handoff

```text
Continue DOE-89 software corrections in /Users/joshc/develop/museboard.
Feature packet: /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents.
You are the implementer; Codex is the independent reviewer; the user carries prompts.

Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and its references/handoffs.md, repo AGENTS.md/required docs, current packet README.md/PLAN.md/PRODUCER-CONTRACT.md/CAPTURE-AND-PRIVACY-CONTRACT.md/DERIVED-ANALYTICS-CONTRACT.md, and IMPLEMENTER-RESPONSES.md at 2026-12-09T14:16:36-06:00 (Response to Cycle 005).
Read REVIEW-FEEDBACK.md Cycle 006 at 2026-12-09T14:25:09-06:00 and its same-submission recheck at 2026-12-09T14:57:56-06:00 — Cycle 006 recheck — DOE-89 same-submission independent verification.

Verdict: changes_requested. F09/F10/F11/F12/F14/F17 are resolved for reviewed software cases; preserve their fixes. F08/F13/F15/F16/F18 remain blocking. Existing authority: DOE-89 phases 1–4 software-only, user "Yes, proceed." (2026-12-09T09:28:27-06:00). No new approval is needed for these corrections. UD-01 is NiceGUI AND Lichtblick; sequence DOE-89 -> DOE-90 -> DOE-91.

Correct and prove:
- F13: drain/preserve queued and in-progress run/capture analytics across immediate A-end/B-start; 512 queued A samples currently yield no A window or ended snapshot, with zero drops/errors.
- F15: persist observed optics layouts/rates separately from expectations; a four-channel 0x34 event currently produces a sixteen-channel manifest. Cover mixed variants, battery source/rate, reopen/recovery/marker edits.
- F16: validate every actual private destination before creation/publication, including JSON/temp/report files and nested ignore exceptions. A repo ignoring only recordings/**/*.ndjson currently allows an unignored manifest.json. Preserve symlink/tracked/SDK protections; assert zero unsafe creation.
- F18: use bounded immutable occurrence correlation so independent same-kind/epoch skips survive while repeated standalone/sample representations deduplicate. Preserve EEG invalidation across intervening battery/IMU/mixed subpackets. Reproduce 508 EEG samples -> skipped unknown packet -> battery -> four EEG samples; the current 512-sample window has no gap. Route EEG through offer(), correcting the regression's offer_telemetry() mistake; prove serialization/service/capture integration.
- F08: reconcile the producer contract's missing DiscontinuityEvent, identity/dispatch/legacy exclusion/dedup/invalidation semantics and score saturation. Append an honest evidence/status correction; preserve all historical failed browser attempts and qualify causal attribution.

Fresh reviewer checks: check:all exit 0 (266 Python passed, 4 hardware skips, 89% coverage; 218 frontend passed), build exit 0, full E2E 10 passed. These do not refute the reproduced telemetry defects. Run focused TODO N18 regressions first, then applicable check:all/build/e2e with Node 24.21.0 and BOTH isolated temporary MUSEBOARD_DB and MUSEBOARD_RECORDINGS_ROOT. Retain failed attempts and report limits. Never use synthetic evidence as physical acceptance.

Preserve reviewer history, unrelated dirty docs, legacy four-channel samples/CSV/markers/revisions/v1 reviews, private storage and active sessions. Check current-session state before backend edits that reload the API. No hardware, installs, model calls, commit/push, upstream closeout/Linear mutation or DOE-90/91 work in this correction pass. Live fw 3.1.29 CONTROL, Stage 3B numeric 0x53 and physical N13/N14/N17 remain open; hardware needs authorization and agreed N13/N14 references/tolerances. DOE-89 stays open unless missing required obligations are explicitly moved by the user.

Append a timestamped per-ID response TO Cycle 006 in IMPLEMENTER-RESPONSES.md: addressed/partially_addressed/disputed_with_evidence/blocked, changed paths, commands/results, retained failures/skips and remaining gates. Do not edit reviewer history or declare acceptance. End with a self-contained copyable Codex prompt naming your exact new response section and requesting independent Cycle 007 verification, feedback append and next handoff. Do not start DOE-90; closeout/handoff acceptance remains a later user gate.
```

## 2026-12-09T17:02:59-06:00 — Cycle 007 — DOE-89 Cycle 006 software-correction verification

**Disposition:** `changes_requested` for DOE-89 phases 1–4 software-only implementation.
**Next actor:** **Antigravity (implementer)** within the user's existing software approval.
**Accepted corrections:** F08's packet reconciliation, F13's reviewed rapid-run case, F15's observed metadata and F16's exact-output Git/symlink guards. F09–F12/F14/F17 remain resolved for their reviewed software cases.
**Still blocking:** F18 in coalesced notifications, plus new F19 (temporary-file ownership/concurrent immutable publication). No DOE-89 acceptance, closeout, Linear mutation or DOE-90 kickoff is granted.

### Submission, authority and baseline

Reviewed **2026-12-09T15:30:30-06:00 — Response to Cycle 006 & Cycle 006 Recheck — DOE-89 Phases 1–4 Software-Only Corrections (F08, F13, F15, F16, F18)** in `IMPLEMENTER-RESPONSES.md`, against Cycle 006 (**2026-12-09T14:25:09-06:00**) and the named recheck (**2026-12-09T14:57:56-06:00**). Read current packet documents and the changed acquisition, capture/privacy, live analytics and offline publication paths/tests. Author `addressed` claims were not accepted without verification.

Standing phase is now **Cycle 007 software verification**. Existing authority remains the user's **"Yes, proceed.", 2026-12-09T09:28:27-06:00**, recorded at 09:31:56 and reaffirmed by the current request. UD-01 remains **Track 3: NiceGUI AND Lichtblick**; delivery remains **DOE-89 → DOE-90 → DOE-91**. F01–F08 approved design decisions remain binding.

No hardware, firmware CONTROL confirmation, Stage 3B numeric 0x53, physical N13/N14/N17, production service changes, installs, model calls, commits/pushes or downstream implementation were authorized/executed here. N13/N14 equipment/references/tolerances require agreement before separately authorized trials. Synthetic TODO N18 evidence never closes them.

HEAD remains **e7232b02b94fc06f74d8a907fd27ab7e243c6478**. Captured a pre-check SHA-256 baseline for **52** dirty tracked/untracked files. Entire existing reviewer history was **164,225 bytes**, SHA-256 **a7324e3e55e4bb033862a0663163d5708c459e3b139aa0bc91bd75b3fbf7a560**, exactly matching the implementer's preservation receipt. All six unrelated document hashes match that receipt. All 52 baseline files were unchanged immediately before this append.

Re-read the invoked skill/handoffs and AGENTS. Required root project documents/source research were fully read earlier in this continuing loop; current Git diff confirms they remain unchanged at the same HEAD. Read updated contract addenda and compared actual behavior: producer now documents 15 variants, occurrence identity and stream-specific pending breaks; capture/privacy documents observed/expected metadata and exact-path checks; derived contract documents saturation and per-run state. Legacy analysis models/spectral/review, visualization/frontend/e2e and dependency manifests/locks remain byte-unchanged against HEAD.

Linear was refreshed **read-only**: DOE-88 Backlog, DOE-89 Todo, DOE-90/91 Backlog; DOE-89 blocks DOE-90, which blocks DOE-91; all four comment lists empty/complete. No Linear mutation, as required by the current request.

### Independent verification and its limits

Inspected unchanged package scripts/fixture server and changed test storage constructors before execution. Used Node **24.21.0** through `PATH="/Users/joshc/.nvm/versions/node/v24.21.0/bin:$PATH"`, and explicitly set both `MUSEBOARD_DB` and `MUSEBOARD_RECORDINGS_ROOT` under a fresh disposable directory. Fixtures use synthetic adapters and temporary DB/recordings; no private production recording/database contents were read.

The normal `127.0.0.1:8000/api/sessions/current` read-only probe returned `URLError`; active production-session state remains **unknown**, not proven idle. Did not start/reload the normal app or access Bluetooth. Fixture ports 8001/5174 were free before tests and released afterward.

| Independent check | Actual result |
| --- | --- |
| `npm run check:all` | **exit 0**. Ruff format/check, Pyright and frontend formatting/lint/types passed. Python **272 passed, 4 skipped in 64.32 s**, **89.25% coverage** ≥80%. Frontend **48 files / 218 tests passed**. |
| Four Python skips | Unchanged physical N14 contact, N13 reference timing, N13 loss/order and N17 keepalive checks. They remain missing acceptance, not passes. |
| `npm run build` | **exit 0**, **680 ms**; existing large-chunk advisory retained. |
| `npm run e2e -- --output=<temporary>/e2e-results` | **exit 1: 9 passed, 1 failed (1.9 min)**. Phase 5 again failed at `e2e/visualization-phase5.spec.ts:234`, beforeFrames=0. Phase 4 fault isolation passed (**39.0 s**). |
| Scoped Phase 5 rerun, telemetry explicitly enabled | `npm run e2e -- --grep 'Phase 5 Dual Delta' --output=<temporary>/e2e-p5-rerun-results`: **exit 0, 1 passed (18.7 s; test 13.8 s)**, no source changes. This does not replace the failed full run. |
| All 7 packet Markdown files | **exit 0**: zero broken local links, unbalanced fences or trailing whitespace. |
| `git diff --check` | **exit 0**. |
| Original-case reviewer probes | Corrected harness **exit 0**, with assertions confirming rapid-run/capture terminals, four observed optics channels, unsafe-root refusal and two distinct deduplicated occurrences. An initial reviewer-only harness failed with TypeError from calling len() on legitimate expected_channels=None; fixed only that harness, retained the failed log, and used the corrected run for conclusions. |
| Packet grouping and report ownership probes | **exit 0** after reporting the reproduced defects below. Successful probe execution is not feature acceptance. All inputs/files were disposable synthetic evidence. |

All named existing regression cases ran in the full Python suite, including F09/F10/F11/F12/F14/F17 and the newly added F13/F15/F16/F18 tests. Their passing assertions do not cover the coalesced-notification and concurrent-publication cases below.

Ephemeral evidence directory: `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle007-uw_2zl00`. Relevant files: `check-all.log`, `build.log`, `e2e.log`, `e2e-p5-rerun.log`, `original_cases.py`, `original-cases.log` (initial harness failure), `original-cases-corrected.log`, `packet_probe.py`, `packet-probe.log`, `publish-ownership-probe.log`, `concurrent-publish.log`. Durable reproduction inputs/results follow.

Retain all prior sandbox/full/scoped browser attempts, including the clean Cycle 006 recheck and subsequent failures. Current full-run failure plus scoped pass establishes intermittency, not causal irrelevance or a clean current full-suite baseline. No unrelated visualization/e2e edits or weakened assertions. Expected injected PaneFaultProbe errors, test Canvas/jsdom limitations and bundle-size advice remain distinct from unexpected assertions.

### Per-ID dispositions

| ID | Disposition | Blocking now? | Independent basis / remaining scope |
| --- | --- | --- | --- |
| F08 | resolved for packet reconciliation | No separate documentation blocker | Three implementation addenda now describe 15 NativeEvent variants/DiscontinuityEvent, occurrence IDs/bounded dedup, exact-path guards, observed metadata, saturation and per-run state. README/PLAN correctly retain review/hardware/downstream gates and qualified browser evidence; all links pass. Runtime violations are tracked under F18/F19. |
| F09 | resolved, carried forward | No | Finally cleanup/pending-reader timeout, pre-connect cancellation, error/EOF regression cases still pass. |
| F10 | resolved, carried forward | No | Full ACK tuple correlation, serialized state rechecks, cancellation/reconciliation and failed-disarm regressions pass. |
| F11 | resolved, carried forward | No | Shared/offline score saturation remains finite and strictly inside (0,1); all numerical regressions pass. |
| F12 | resolved for reviewed causal batch cases | No | Future auxiliary sample/state exclusion and live/offline parity regressions pass through the per-run refactor. |
| F13 | resolved for reviewed bounded software lifecycle | No | Per-run _RunContext retains A and its capture scopes while B begins; closing run drain and cache identity guard replace destructive global reset. Independent original-case rerun yields A fresh=1, A ended=1, A capture ended=1, worker errors=0. Configured bounds remain four closing runs/64 ended IDs; no hardware/resource-soak acceptance is inferred. |
| F14 | resolved, carried forward | No | Real telemetry writer failure before explicit stop, incomplete stream state and subsequent capture regression pass. |
| F15 | resolved for observed metadata correction | No | Independent 0x34 capture now reports four observed channels; expected_channels=None is intentionally represented through expected_variants. Mixed optics/battery rates, reopen, marker edits and recovery regressions pass. |
| F16 | resolved for exact private destination guards | No | Independent NDJSON-only ignored root is rejected with zero created capture files; exact negated analysis destinations and symlink/tracked tests pass. Guards cover samples, manifest/temp, auxiliary/debug and report paths. Separate new publication cleanup defect is F19, not acceptance of file ownership. |
| F17 | resolved, carried forward | No | OpenMuse/packet-backed model and all live service ingress retain the four-primary-channel bound with legacy saved-input compatibility. |
| F18 | partially_addressed | **High / yes** | Distinct occurrence IDs and bounded dedup work: two distinct same-epoch breaks offered twice each persist as two rows/count=2. Split-notification unknown→battery→EEG now gaps. Grouping the same packets into one notification still drops the diagnostic and spans the known break; see below. |
| F19 | new / open | **High / yes** | Deterministic temporary name plus unowned cleanup can delete a pre-existing file and make two identical concurrent publications both fail. Violates immutable report lifecycle and private-file preservation; see below. |

Original obligation rollup: F01/F02 producer/continuity and F05 complete analytics/report lifecycle remain **partially verified** through F18/F19. Reviewed F03 capture/recovery and F04 privacy/ACK/transport slices have passing software evidence; no blanket storage acceptance overrides F19. F06 candidate math/alignment and F07 bounded traversal/explicit CONTROL/Stage 3A slices retain their prior software evidence and explicit physical gates. All original design decisions F01–F08 remain accepted; the feature as a whole remains unaccepted.

### F18 — remaining coalesced-notification ordering and diagnostic-loss case

**Source:** `backend/acquisition/openmuse_framing.py`, `decode_notification` and `_propagate_pending_discontinuities`; `backend/acquisition/openmuse_packets.py:129`–140; `openmuse_session._Session.receive`.

The traversal collects all packet items first, then applies pending state from **prior** notifications and only afterward registers current breaks. A new break in an earlier packet cannot invalidate later affected samples in the same notification. Separately, when any envelopes exist, PacketDecoder returns **no standalone diagnostics** and attaches records to the first envelope; Session.receive never dispatches that envelope.discontinuities tuple.

**Independent paired reproduction** (bounded valid notification sizes, synthetic TODO N18):
1. Feed 127 valid four-sample EEG packets, packet indices **0–126**: **508 EEG samples**, zero gaps.
2. Construct unknown-tag packet **128** (missing index 127), battery packet **129 (0x88)**, and four-sample EEG packet **130**.
3. First run: deliver these as **three separate notifications**. Result: one standalone diagnostic, battery and first subsequent EEG carry inferred_packet_skip; shared StreamingBandsEngine emits **gapped**, not a cross-break full window.
4. Fresh second run: concatenate those same three packets into **one 76-byte BLE notification**. Result: **zero returned standalone diagnostics**, battery and all four EEG metadata say **none**, and the shared engine emits **512 samples, spectral_status=warming_up, discontinuity_summary={}** spanning the known skip.

The correct distinct-occurrence/dedup repair is preserved; this is the already required multi-packet/mixed-stream continuity boundary, not a new sensor feature. A notification may legally contain multiple packets, so correct behavior cannot depend on transport grouping.

**Required outcome / proving checks:** advance and correlate break state in byte/packet/subpacket traversal order, apply it before the first affected data **after** the break (including within the current notification), and preserve valid data before it. Deliver every sanitized diagnostic to the producer/capture audit path even when the same notification emits samples, while deduplicating representations of one occurrence. Cover split versus concatenated notifications, valid EEG both before and after an anomaly, malformed tails/secondary subpackets, mixed battery/IMU/EEG, durable reopen/export counts and 512-sample recovery. Exercise actual worker/session/serialization/service/capture routes, not just an isolated pending-map unit test. Preserve strict wire order, legacy WS filtering, default-off raw storage and N13-unvalidated counter semantics.

### F19 — new: temporary publication cleanup deletes files it does not own

**Source:** `backend/analysis/telemetry_review.py:643`–674, `_publish`.

The temporary path is deterministic for report ID and process ID. Its O_EXCL open may refuse a pre-existing file, yet the finally block unlinks that path regardless of whether this attempt created it. FileExistsError from temporary creation is also handled as though the final report already existed.

**Independent sentinel reproduction:** create a valid synthetic TelemetryReview under a disposable capture, remove only that test-created final artifact to represent an unpublished report, and pre-create **.telemetry-review-<report-id>.<current-pid>.tmp** containing a synthetic sentinel. Call the real _publish. Result: **ReviewNotFound**, **preexisting_temp_survives=false**, **destination_exists=false**. This is not an unsafe-root refusal or personal-data test; the valid private path passes F16, and unowned cleanup is the defect.

**Independent concurrent reproduction:** with two identical report publications in the same process, pause the first at os.link after it has written/fsynced/closed its temp file. Invoke the second. Its O_EXCL fails, it tries reading a nonexistent final report, and its cleanup removes the first writer's temp. Release the first. Result: **second=ReviewNotFound, first=CaptureError, published=false**. This is the actual production publication helper under a synthetic synchronization barrier, not a live HTTP/browser or hardware trial.

**Required outcome / proving checks:** provide unique, per-attempt temporary ownership while retaining exact-path validation **before creation**, private permissions, O_EXCL/O_NOFOLLOW, atomic publication and content-ID validation. Cleanup must touch only files this attempt successfully created. Distinguish temporary collision from final-destination FileExistsError; identical concurrent generation should safely publish/reopen the same immutable report rather than delete another writer's work. Test pre-existing sentinel preservation, synchronized identical concurrent module/API requests, write/fsync/link failure cleanup, final-destination collision and existing saved-report reopen/hash invariance. No deletion/overwrite of pre-existing private files or weakening of F16 guards. This is an authorized software correction under the existing slice.

### Preservation, remaining gates and next action

All **52** pre-existing dirty files retained their hashes immediately before this append. Post-write verification confirms only REVIEW-FEEDBACK.md changed, all **51** other file hashes and the dirty-path set are unchanged, and the exact **164,225-byte** history prefix retains its original SHA-256 above. Exactly one Cycle 007 appears at line **1583**. All **7** packet files pass local-link/fence/trailing-whitespace checks; `git diff --check` exits 0. Fixture ports 8001/5174 have no remaining listeners. Personal storage contents were not opened; only synthetic disposable outputs were created/deleted by probes. No production/hardware/Linear mutation, installs, commits/pushes or downstream work.

DOE-89 stays open. Firmware 3.1.29 incoming CONTROL mode, numeric Stage 3B and physical N13/N14/N17 remain gated. Only after independent implementation acceptance may the previously specified relevant-doc/Linear closeout and DOE-90 kickoff be prepared with verified producer revision/contract/evidence/docs and DOE-91 awareness, subject to the user's closeout/handoff decision. Missing required hardware evidence stays open unless explicitly moved by the user. No additional user decision is needed for F18/F19 corrections.

### Copyable next implementer handoff

```text
FOR ANTIGRAVITY — IMPLEMENTER

Continue DOE-89 phases 1–4 software-only corrections in /Users/joshc/develop/museboard. Packet: /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents. You are the implementer; Codex independently reviews; the human relays prompts.

Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and its references/handoffs.md, repo AGENTS.md and required docs, current packet contracts/README/PLAN, REVIEW-FEEDBACK.md Cycle 007 at "2026-12-09T17:02:59-06:00 — Cycle 007 — DOE-89 Cycle 006 software-correction verification", and your IMPLEMENTER-RESPONSES.md response at 2026-12-09T15:30:30-06:00.

Disposition: changes_requested. F08 packet reconciliation and F13/F15/F16 original cases are resolved for reviewed software scope. Preserve F09–F12/F14/F17. F18 remains blocking for coalesced BLE packets; new F19 blocks safe immutable report publication.

Existing authority is DOE-89 software-only corrections under the user's "Yes, proceed." at 2026-12-09T09:28:27-06:00. UD-01 remains NiceGUI AND Lichtblick; sequence DOE-89 → DOE-90 → DOE-91.

Reproduce and correct:
1. F18: feed 127 valid EEG packets (508 samples), indices 0–126. Then deliver unknown packet 128, battery 129 and four-sample EEG packet 130 concatenated into ONE valid BLE notification. Current code emits a 512-sample warming_up window with no gap and returns no standalone diagnostic; the split-notification version correctly gaps. Advance break state in packet/subpacket traversal order, invalidate only affected data AFTER the break, and deliver every sanitized diagnostic to capture even when that notification also emits samples. Inspect openmuse_framing.py, openmuse_packets.py, openmuse_session.py and actual capture routing. Cover clean data before a break, subsequent data inside the same notification, malformed tails, secondary subpackets, dedup counts and recovery. Keep raw bytes default-off and hardware loss claims unvalidated.
2. F19: telemetry_review._publish uses a deterministic report-ID/PID temp path and unconditionally unlinks it even when O_EXCL refused creation. A pre-existing synthetic temp sentinel is deleted; two identical same-process publications can both fail (second ReviewNotFound, first CaptureError). Use per-attempt temporary ownership/uniqueness, validate the actual destination before creation, clean up only files the attempt created, and preserve atomic idempotent publication. Test sentinel preservation, synchronized concurrent identical reports, failed writes/links and saved-report reopen through appropriate module/API paths. Preserve F16 exact-path ignore/symlink/tracked guards.

Add meaningful failing regressions before corrections. Run focused cases, then applicable npm run check:all, npm run build and npm run e2e with Node 24.21.0 and isolated database AND recording roots. Reviewer check:all/build passed (272 Python passed, 4 hardware skips; 218 frontend passed). Full browser run had 9 passes and Phase 5 line-234 failure; its scoped rerun passed. Retain all failures and qualified attribution; do not weaken assertions or silently edit unrelated visualization/e2e code.

Preserve reviewer history, unrelated dirty docs, four-channel samples/CSV, marker revisions/open ranges, v1 review hashes, private storage and any active session. Check current-session state before backend edits that might reload it. No hardware, Stage 3B enablement, installs, model calls, production changes, commits/pushes, Linear mutation, upstream closeout or DOE-90/91 implementation. Firmware CONTROL confirmation and physical N13/N14/N17 stay open.

Append a timestamped per-ID response TO Cycle 007 in /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents/IMPLEMENTER-RESPONSES.md with changes, commands/results, retained failures, preservation evidence and remaining gates; reconcile packet status honestly without weakening contracts. Do not declare reviewer acceptance. End with one fenced reviewer return prompt naming your exact new response section and requesting independent Cycle 008 verification and the next handoff.
```



## 2026-12-09T17:59:22-06:00 — Cycle 008 — DOE-89 Cycle 007 software-correction verification

**Disposition: `accepted` for the reviewed DOE-89 software-only slice: Phases 1–2, Stage 3A framing, and Phase 4.** F18 and F19 are resolved for the reproduced software defects; F08 and F09–F17 retain their prior software dispositions. No further application correction is requested. **Full DOE-89 remains `partially_verified` / OPEN** because the required live inspection and physical acceptance below are missing. This acceptance does not certify all of Phase 3 or authorize DOE-90/91.

**Next actor: user** for remaining hardware/reference/closeout/handoff decisions. Antigravity may reconcile the packet receipt when the human relays the handoff. Neither AI moves hardware obligations, grants hardware access, closes the issue, or starts the next stage.

### Submission, scope and current authority

Reviewed the actual submission **2026-12-09T17:26:38-06:00 — Response to Cycle 007 — DOE-89 Phases 1–4 Software-Only Corrections (F18, F19)** against reviewer **Cycle 007, 2026-12-09T17:02:59-06:00**, not merely the pasted claims.

Re-read the human-relayed review skill and handoff reference; AGENTS and required project instructions; current packet README/PLAN and producer, capture/privacy and derived contracts; relevant source, new regressions and prior counterexample scripts. Refreshed Linear DOE-88/89/90/91 **read-only**, including descriptions, relations and comments. States remain Backlog/Todo/Backlog/Backlog; DOE-89 blocks DOE-90, DOE-90 blocks DOE-91, and all four comment lists are empty with `hasNextPage=false`.

Existing authority remains user **"Yes, proceed.", 2026-12-09T09:28:27-06:00**, for DOE-89 software only. **UD-01: NiceGUI AND Lichtblick**, and sequence **DOE-89 → DOE-90 → DOE-91**, remain binding. No app/test edits, hardware, production reload/restart, installs, model calls, commits/pushes, Linear writes or downstream implementation occurred during this review.

HEAD is **e7232b02b94fc06f74d8a907fd27ab7e243c6478** with **52** dirty tracked/untracked files. These are uncommitted changes; HEAD alone does not identify the accepted implementation. Compared current hashes with the previous Cycle 007 baseline: differences are limited to the three claimed implementation files, three claimed regression files, the five claimed packet files, and the expected previously appended Cycle 007 reviewer entry. Other implementation files, including F09–F17 owning paths, retain their Cycle 007 hashes.

### Independent verification

Inspected package scripts, fixture app assembly and storage constructors before running checks. Used Node **24.21.0**, Python **3.12.12**, and fresh **MUSEBOARD_DB plus MUSEBOARD_RECORDINGS_ROOT** under `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle008-0vkdpkck`. Existing tests use temporary storage and scripted adapters. No personal database, recordings, markers or private report contents were opened.

Read-only `127.0.0.1:8000/api/sessions/current` probe returned **URLError**: production-session state is **unknown**, not proven idle. The normal app was not started or reloaded. Fixture ports **8001/5174** were free before the browser run and released afterward.

| Check | Independently observed result |
| --- | --- |
| `npm run check:all` | **exit 0**. Ruff format/check; Pyright **0 errors, 0 warnings**; Prettier/ESLint/tsc passed. Python **277 passed, 4 skipped in 54.98 s**, **89.33%** coverage ≥80%. Frontend **48 files / 218 passed**, existing coverage gates passed. |
| Physical skips | Unchanged `test_openmuse_pending.py`: N14 contact; N13 independent timing; N13 loss/reorder/duplicate; N17 power-off/keepalive. **Unverified obligations, not passes.** |
| `npm run build` | **exit 0**, built in **431 ms**; existing large-chunk advisory retained. |
| `npm run e2e -- --output=/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle008-0vkdpkck/e2e-results` | **exit 0**, **10 passed (1.3 min)** in one full run; no narrowed rerun or assertion changes. Phase 5 passed (**16.1 s**); Phase 4 deliberate pane fault/isolation passed (**30.8 s**). |
| Reviewer `reviewer_probes.py` | **exit 0**: four transport partitions; standalone diagnostics/gap invalidation/recovery; valid prefix before malformed tail; owned-temp retry; four simultaneous identical publishers; sentinel and destination SHA-256 invariance. |
| Reviewer `original_cases.py` | **exit 0**: original F13 rapid-run case, F15 four observed optics channels, F16 unsafe-root rejection with zero created files, and F18 distinct-occurrence dedup. |
| All 7 packet Markdown files | **exit 0**: zero broken local links, unbalanced fences or trailing whitespace. |
| `git diff --check` | **exit 0** before/after the append. |

The current clean full browser run supplements rather than erases earlier failed sandbox/full/scoped attempts or proves their cause. The prior intermittent Phase 5 failure remains historical evidence; no unrelated visualization/e2e files were edited. Expected injected PaneFaultProbe stack traces, Canvas/jsdom limitations, and bundle-size advice are distinct from unexpected failing assertions. No failed verification attempt occurred in this Cycle 008 pass.

Logs and synthetic probes: `/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-cycle008-0vkdpkck` — `check-all.log`, `build.log`, `e2e.log`, `build-e2e-results.json`, `reviewer_probes.py`, `reviewer-probes.log`, `original_cases.py`, `original-cases.log`, `delta-from-cycle007.json`, `verified-fingerprints.json`, and disposable probe outputs. Temporary evidence is not a durable physical acceptance record; essential reproduction results are recorded below.

### Per-ID dispositions

| ID | Disposition / severity | Blocking now? | Evidence / required remaining outcome |
| --- | --- | --- | --- |
| F08 | resolved for software packet reconciliation | No software blocker | Updated producer §4/capture §3 describe the actual fixes. README/PLAN retain review, physical and downstream gates. Reconcile awaiting-review wording to this verdict in the next packet receipt; do not convert missing hardware to complete. |
| F09 | resolved, carried forward | No | Cleanup/finally, error/EOF, pending-reader timeout and pre-connect cancellation regressions pass; owning production paths unchanged from Cycle 007. |
| F10 | resolved, carried forward | No | ACK tuple correlation, serialization, cancellation/reconciliation and failed-disarm regressions pass; prior accepted control logic preserved. |
| F11 | resolved, carried forward | No | Extreme-score saturation regression passes; shared live/offline scores remain finite inside the required open interval. |
| F12 | resolved for reviewed causal alignment | No | Future auxiliary-state exclusion, causal batch/span and live/offline parity regressions pass; alignment implementation unchanged. |
| F13 | resolved for reviewed bounded lifecycle | No | Original independent rapid-run replay again gives A fresh=1, A ended=1, A capture ended=1, worker errors=0; per-run closing-scope implementation unchanged. No hardware/resource-soak acceptance inferred. |
| F14 | resolved, carried forward | No | Real telemetry-writer error before explicit stop, incomplete stream state, and subsequent capture regression pass. |
| F15 | resolved for observed metadata | No | Original independent optics capture reports exactly four observed channels; expected_channels=None remains intentional. Mixed variants/rates, recovery/reopen/marker regressions pass. |
| F16 | resolved for exact private output guards | No | Original NDJSON-only ignored root is refused with zero created files; exact negated/tracked/symlink protections pass. New F19 candidates are each checked before creation. |
| F17 | resolved, carried forward | No | Primary four-channel wire/service guard and legacy saved-input compatibility regressions pass; cardinality logic unchanged. |
| F18 | **resolved for reviewed software continuity / former High** | **No software blocker** | All four partitions of the original 76-byte skip/battery/EEG sequence now return one diagnostic and gap the window; before/after ordering and malformed secondary/tail propagation pass, as do real session/wire/service/capture/reopen/CSV regressions. N13 physical counter meaning remains unvalidated. |
| F19 | **resolved for reviewed publication ownership / former High** | **No software blocker** | Unique owned temp paths, per-candidate validation, bounded collision retry, owned-only cleanup and separate atomic-link collision handling pass sentinel/failure/concurrency/hash tests and independent four-writer replay. |

Original F01–F08 design decisions remain accepted. Software evidence now closes the reviewed producer/continuity/storage/privacy/analytics/candidate/framing defects (F01–F07 scope), including F18/F19; this is not acceptance of gated Stage 3B or physical validation. No new finding is raised.

### F18 — independent counterexample closure

Constructed bounded synthetic Athena bytes directly, without the implementer's packet-builder helpers. Fed **127 four-sample EEG packets, indices 0–126 (508 samples)**, then missing index 127 followed by **unknown tag packet 128 + battery 129 + EEG 130**. Tested all **four** transport partitions: one coalesced notification; first packet separate; last packet separate; all three separate.

Each partition now yields **one returned standalone diagnostic**, exactly one **gapped** window with `{"inferred_packet_skip": 1}`, and the first following EEG row carries the break while the other three rows carry `none`. Continued through 128 clean packets: the engine produces a complete **512-sample post-break window**, `warming_up` with a legitimately untrained score baseline, rather than retaining the gap or spanning it. One coalesced notification no longer differs from split delivery in this continuity outcome. Immutable occurrence IDs appropriately describe their actual transport grouping; byte/group coordinates need not be identical across partitions.

Independent malformed-tail replay preserves **four clean prefix rows**, returns **one** standalone `ambiguous_gap_or_reset`, and marks the next notification's first EEG row with the same occurrence ID. Authored regressions separately cover valid-before/skip/after and truncated secondary 0x47 inside one notification. The passing end-to-end regression exercises `_Session.receive → Output → EventDecoder → AcquisitionService → CaptureManager → reopen/CSV`: two deduplicated persisted breaks (skip + malformed tail), eight primary samples, auxiliary recovery to `none`, and no new type on legacy /events. Raw debug remains off.

Source inspection confirms `_mark_pending_break` runs while walking packets/subpackets, `_emit_subpacket` consumes per-stream pending state before emitting the first affected row, and `TelemetryPacketDecoder.feed_notification` always returns the sanitized discontinuities even alongside envelopes. This resolves the original grouping-sensitive defect without claiming physical lost-sample counts.

### F19 — independent ownership/concurrency closure

The real `_publish` now uses per-attempt UUID temp names, validates the actual candidate before directory/open operations, and records ownership only after successful O_EXCL creation. Candidate collisions retry up to eight times without cleanup of unowned paths; final-destination link collisions reopen and validate the immutable report separately.

Independent original-sentinel replay publishes successfully while preserving the legacy deterministic temp sentinel's SHA-256. Forced the first candidate to collide with that sentinel and the next candidate to be unique: retry succeeds, the sentinel survives, and the owned temp is removed. Synchronized **four identical concurrent publishers at the real os.link boundary**: **4/4 succeed**, the original destination SHA-256 is unchanged, saved-report reopen passes, and **zero owned temp files remain**. Authored full-suite regressions also verify all-candidate O_EXCL refusal, injected fsync and link failure cleanup, two-writer idempotency and reopen/hash invariance. No private pre-existing file was used; sentinels and reports are disposable synthetic fixtures.

### Verified producer handoff identity

`PRODUCER_CONTRACT_VERSION=1.0.0`, worker schema **1**, **15 NativeEvent variants**, legacy event subset unchanged. Consumer hook remains `backend/acquisition/telemetry_hooks.py` with `register_telemetry_observer(..., include_raw_debug=False)` / idempotent unregister; DOE-90 must retain single Bluetooth ownership, strict source/transport clock separation, per-stream freshness/unavailability gates, per-run/capture identity and separate consumer-drop accounting.

Accepted working-tree SHA-256 fingerprints (not a new commit):

| File | SHA-256 |
| --- | --- |
| `backend/acquisition/openmuse_framing.py` | `cd5cc472f780f33fb85aa3ab5039b431943989b9f53ccbb5da87445257e4c6a8` |
| `backend/acquisition/openmuse_packets.py` | `c6bc23f6f793ec1bfdb9e3256e451edbb7f94136d774f16085c045506c52a480` |
| `backend/analysis/telemetry_review.py` | `842a2b49b09eeb71e23d03c106eba034d3e7c41698842462f1aefac4137eda6a` |
| `backend/acquisition/telemetry_hooks.py` | `78ef44883bbe04ef602dc68f9a9f747e2bb21ed46a69b1eab0bed3efb1220d1e` |
| `PRODUCER-CONTRACT.md` | `5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4` |

### Preservation and remaining acceptance gates

Before append, all **52** dirty-file hashes matched the review-start baseline. Entire prior reviewer log is **185,609 bytes**, SHA-256 **fcf4da06d625311db16978f0a6e84deab7ac721c50d7ad2cf1f2c1b8bd62fa90**, exactly matching the implementer's receipt. All **six** supplied unrelated document hashes match: COMMUNITY, visualization IMPLEMENTATION-PLAN/PAUSE-RESUME, research README/APPENDIX/PRAGMATIC-NEXT-STEP. Current legacy analysis models/spectral/review, visualization/frontend/e2e, hardware-skip file and dependency manifests/locks are byte-unchanged against HEAD. Only this reviewer-owned log is modified by the review; post-append checks verify the exact history prefix and all other baseline hashes.

**Exact full-acceptance blockers, not software correction requests:**
1. Authorized live MS-03 **fw 3.1.29 incoming CONTROL framing confirmation**, plus applicable live 0x88 inspection, remain unexecuted.
2. **Stage 3B numeric 0x53 layout/decoding/validation remains gated**; `stage3b_enabled=False`, neutral DRL_REF_CH0_RAW/DRL_REF_CH1_RAW in raw_u16_adc only after the separate authorized inspection. Stage 3A framing success is not numeric decoding acceptance.
3. **N13** independent timing/loss/order/scaling and **N14** physical electrode/reference/contact/artifact-separation acceptance need explicit hardware authorization and agreed equipment/references/tolerances. Proposed thresholds are not agreements.
4. **N17** physical power-off/keepalive/stability obligations remain open; no keepalive rewrite or reliability claim is inferred from portable tests.
5. Upstream documentation/Linear closeout and downstream handoff/start remain at their recorded gates. The current request forbids Linear writes; none were performed. Missing required hardware keeps DOE-89 open unless the user explicitly accepts moving named obligations. Software acceptance does not itself move them.

At full independent acceptance, or explicit user acceptance moving obligations, perform the standing relevant-doc/Linear closeout with fresh evidence and the exact verified producer identity, then supply the ready-to-paste DOE-90 kickoff naming DOE-91 as subsequent. DOE-90 must likewise hand off to DOE-91. No automatic downstream start or blocker removal. A separately authorized bounded receipt update may record this accepted software while retaining open hardware; it must not represent full Done.

### Next copyable handoff

```text
FOR ANTIGRAVITY — IMPLEMENTER

Work in /Users/joshc/develop/museboard; feature packet: /Users/joshc/develop/museboard/docs/plans/2026-12-08--full-telemetry-capture-and-open-equivalents.
You are the implementer; Codex is the independent reviewer. The human relays prompts.
Read /Users/joshc/develop/museboard/docs/plans/2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md and references/handoffs.md, repo AGENTS.md and required docs, standing instructions, all five packet design documents, reviewer section "2026-12-09T17:59:22-06:00 — Cycle 008 — DOE-89 Cycle 007 software-correction verification" in REVIEW-FEEDBACK.md, and your "2026-12-09T17:26:38-06:00 — Response to Cycle 007 — DOE-89 Phases 1–4 Software-Only Corrections (F18, F19)" in IMPLEMENTER-RESPONSES.md.

Disposition: accepted FOR THE REVIEWED SOFTWARE-ONLY SLICE (Phases 1–2, Stage 3A framing, and Phase 4). F18 and F19 are resolved; F08 and F09–F17 remain resolved for their reviewed software cases. No further application corrections are requested. This is not full DOE-89 physical acceptance or authorization to start DOE-90/DOE-91.

Independent evidence: check:all exit 0 (277 Python passed, 4 unchanged physical skips, 89.33% coverage; 48 frontend files/218 tests passed); build exit 0 (431 ms); full e2e exit 0 (10 passed, 1.3 min). Reviewer probes independently verified all four notification partitions, gapped/recovered windows, malformed-tail order, four concurrent identical publications, collision retry, unowned sentinel preservation and immutable destination hash. All six unrelated document hashes and reviewer history were preserved. Keep earlier failed browser attempts visible; current clean run does not erase prior intermittency.

Verified source is an UNCOMMITTED working tree based on HEAD e7232b02b94fc06f74d8a907fd27ab7e243c6478, producer contract 1.0.0 / wire schema 1. PRODUCER-CONTRACT.md SHA-256: 5e1ee634307a5afc5a0038a33227f7f89f7b5c83b66fd4f88d2e4b4785c72da4. Cycle 008 records exact implementation fingerprints and producer hook paths; do not describe HEAD alone as containing these changes.

If this prompt is relayed for receipt reconciliation, update only packet README.md/PLAN.md and append a timestamped response TO Cycle 008 in IMPLEMENTER-RESPONSES.md reflecting this exact software-only acceptance and remaining obligations. Preserve all reviewer history and accepted criteria. No new review cycle is needed solely to acknowledge the verdict; return to Codex if material source changes, new closeout claims, or new evidence require verification.

Keep DOE-89 OPEN / full scope partially_verified. Outstanding: authorized live MS-03 fw 3.1.29 incoming CONTROL framing confirmation and relevant 0x88 inspection; gated numeric Stage 3B 0x53 layout/decoding/validation (stage3b_enabled=False, neutral raw_u16_adc channels); physical N13 timing/loss/order/scaling, N14 electrode/reference/contact/artifact separation, and N17 power-off/keepalive/stability obligations. N13/N14 require agreed reference equipment/tolerances and explicit hardware authorization. TODO N18 synthetic success closes none of these.

Next actor is the USER for the remaining gate decisions. Do not access hardware, enable Stage 3B, change application/test code, restart production, install tools, commit/push, mutate Linear, or start DOE-90/91 under this prompt. Do not infer that software approval moved hardware acceptance out of DOE-89.

Preserve the later closeout rule: after full independent acceptance, or explicit user acceptance moving named hardware obligations, reconcile relevant docs and Linear with fresh evidence and exact remaining obligations; missing acceptance keeps the issue open. The current request forbids Linear writes. Any separately authorized bounded documentation/Linear receipt update must distinguish accepted software from open physical acceptance and must not mark DOE-89 Done or remove its blocker on that basis.

At the authorized closeout/handoff gate, update docs/MUSE-TELEMETRY-AND-CAPTURE-AUDIT.md, docs/bluetooth/VALIDATION-TODO.md, docs/PROCESS.md, docs/CAPABILITY-MAP.md and packet/Linear receipts as appropriate, preserving their other obligations. Carry the verified producer version AND working-tree fingerprints, evidence, gates and relevant docs into a ready-to-paste DOE-90 kickoff. DOE-90 owns the bounded TelemetryAdminHub, DOE-91 follows with UD-01 Track 3: NiceGUI AND Lichtblick; DOE-90 must likewise hand off to DOE-91. Wait for explicit user handoff/start approval before downstream implementation. Do not re-ask Track 3 selection.

For now: no additional software fixes; acknowledge the reviewed scope, retain the exact full-acceptance blockers, and wait for the user's next authorized action.
```
