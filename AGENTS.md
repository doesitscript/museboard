# MuseBoard — agent instructions

## Read before work

Read [SPEC](docs/SPEC.md), [TECH_STACK](docs/TECH_STACK.md),
[CODE_STANDARDS](docs/CODE_STANDARDS.md), [PROCESS](docs/PROCESS.md),
[BRAND](docs/BRAND.md), [STATUS](docs/STATUS.md) and [PLAN](docs/PLAN.md)
before product work. Use [UPCOMING_FIXES](UPCOMING_FIXES.md) for open foundation
work and [RESOURCE-INDEX](RESOURCE-INDEX.md) to locate SDK resources.

For connection work, start at [Bluetooth investigations](docs/bluetooth/README.md).
Report discovery, connection and decoded EEG as separate outcomes; distinguish
observed failures from potential causes and name the next troubleshooting check.

## Current scope

Product-first correction (2026-11-24): read `docs/PRODUCT-DIRECTION.md` and
`docs/VALIDATION-GATES.md`. Vendor examples inform useful product workflows;
historical SDK versions and Prepare/Build are developer tooling, not product
features. Do not expand the SDK table or add a pipeline per release. The user
rejected expandable SDK rows. The dashboard now reports one configured acquisition
runtime row and has no Prepare/Build controls; historical tools remain in the CLI.
Replay/band-power development is an accepted direction; further product features
need a reviewed design. Optional upstream experiments must retain explicit flags,
source revisions, known gaps and the unchanged default transport.
Use `brief_deferral.MD` for concise runnable work awaiting a suitable window;
keep actual blockers and unimplemented checks in the validation gates.

The lab implementation in docs/PLAN.md is approved. Further product features require an approved design.
Do not infer a database schema, features or headband compatibility from vendor examples.

## Project boundaries

- `frontend/`: React dashboard interface. `backend/`: local FastAPI service (`acquisition/`, `capture/`, `analysis/`, `validation/`).
- `experiments/`: isolated first-party/upstream diagnostic experiments (not dashboard transports).
- `native/macos/`: optional LibMuse Swift helper for explicit `MUSEBOARD_TRANSPORT=libmuse` work.
- Original Muse SDK archives, vendor example dumps, PDFs, and installers belong on the homelab public share (`\\HOM-LAB-HVH-01\public\apps\muse-sdk\downloads`), not duplicated inside the repo. Do not reintroduce a multi-SDK `lab/` mirror or `config/labs.json` matrix.
- `docs/from-drive/`: lightweight vendor release notes and converted MuseLab guides (clean kebab-case paths).
- Never copy real credentials or personal biosignal data into prompts, logs or Git.
- Hardware access, SDK runtime installation, model calls and deployment require
  authorization that includes that work.
- Commit and push only when asked. Inspect Git state and preserve unrelated changes.
- Explain changes clearly for a learner. Use useful comments for unfamiliar logic.
- Troubleshoot acquisition through developer SDK/BLE APIs. Consumer-app guidance
  can establish physical prerequisites, but is not the SDK connection procedure.
  Keep exploratory third-party clients in an isolated diagnostics environment.
  The approved pinned OpenMuse/Bleak acquisition runtime is owned by the root
  manifests; it must not depend on exploratory checkouts. Keep contact quality
  unknown until independently validated. Record discovered operational cases in
  `docs/testing/scenarios/` and distinguish synthetic from hardware evidence.
  Read `docs/bluetooth/VALIDATION-TODO.md` for pending contact/timing/keepalive
  contracts. After a pause/empty scan, the MS-03 may need the user to power it on;
  do not interpret an unavailable device as a proved software incompatibility.
- Run the applicable checks and report their actual results and any limitations.

## Foundation ownership

Use the adapted MuseBoard standards. Do not reintroduce source-project course
instructions, business rules, branch conventions or unused dependency inventories.
Record provenance concisely rather than copying another project's documentation
or skills wholesale. [Cleanup decisions](docs/FOUNDATION-CLEANUP.md).

## Approved capture scope — November 24, 2026

The user approved implementing `docs/ACTIVITY-CAPTURE-DESIGN.md` as clarified:
opt-in local signal capture, dashboard point markers and paired start/end ranges,
editable/retrospective relative timestamps, offline export and tests first.
Original click times and edit history must survive correction; gaps and open
ranges remain explicit. Personal recordings stay in ignored local storage and
must never enter Git, shared source mirrors or test fixtures.

The user subsequently made the headband available and authorized live validation.
A technical capture/review was exercised; the user's named activity is not thereby
verified. Keep TODO N18 comments on synthetic fixtures and keep contact/timing
acceptance separate. Check active recording state before edits that reload the API.

## Capability discoverability and provenance

For every added capability or upstream adaptation, use a recognizable module/file
family; include a nearby comment/docstring naming related work and its origin
(URL plus pinned revision when external). Add a short individual run/verification
entry in `experiments/README.md` or the relevant capability guide, with switch,
rollback and implemented-versus-proposed status. Do not imply a reviewed reference
was copied or an experiment was promoted into the default runtime.

Keep [the capability/source map](docs/CAPABILITY-MAP.md) current when adding,
moving or replacing related code. Record whether work calls a dependency,
adapts a pattern or only references research; include integration hooks, run/test
examples and data/contract boundaries that must survive removal. Prefer existing
module families plus short boundary comments over broad cosmetic file moves.

For a legacy/deprecated upstream, put a prominent multiline caution at the
affected capability entry point. Keep experimental replacements optional and
separate from the default path until validated; compare units, clocks, event and
file contracts before adoption. Comments identify the seam; preserve data/contracts and a disable/remove
path to make reversibility real. See docs/KRIGOLSON-REPLACEMENTS.md.

## Approved first-pass observation review

The user authorized implementing
`docs/brain-model-research/FIRST-PASS-IMPLEMENTATION.md`: named activity presets,
multiple observation labels, reopened waveform review and exploratory relative
alpha summaries. Respect the user's chosen activity terminology. Preserve old
capture/marker contracts, raw data and revision history; derived analysis is
separate and removable. No trained-model, audio or causal interpretation is added.
Physical acceptance still requires an available headband and a real user activity;
synthetic fixtures never certify that result.

## Approved bookmark continuity and explicit session recovery

The user approved `docs/dashboard/BOOKMARK-CONTINUITY-DESIGN.md`: one-click point
bookmarks during an open recording, including EEG gaps; separate signal evidence
from successful observation saving. Preserve unfinished ranges at disconnect.
Implement Restore / Reconnect by checking the backend current session first;
never start duplicate hardware owners or silently resume/concatenate recordings.
The five-second UI warning reports stale input, not headband power or a shutdown
countdown. Automatic repeated reconnect remains a separate, default-off policy.
The optional marker-seconds field is an absolute offset from recording start,
not a duration or predicted end. Labels selected after starting a range are draft
until explicitly applied; show the saved range labels and acknowledgment.
