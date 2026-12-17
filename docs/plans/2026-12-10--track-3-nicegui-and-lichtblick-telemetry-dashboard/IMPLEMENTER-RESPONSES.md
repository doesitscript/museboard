# DOE-91 implementer / design-author responses

## Standing ownership

Author: separate Codex Implementer / Design Author. Reviewer: existing independent
Codex Reviewer/Coordinator; human relay. The invoked human-relayed review skill
and its handoffs govern this packet. Reviewer owns REVIEW-FEEDBACK.md and findings;
this log records author submissions, not acceptance. Initial authority is design /
research / documentation only. User decisions UD-01/02/03 are recorded in README.

## 2026-12-10T04:23:42-06:00 — Initial design submission — DOE-91 both Track 3 surfaces

**Disposition: design_submitted_for_independent_review.** Request DOE-91 Cycle001;
no reviewer findings or acceptance are invented. This does not start coding,
dependency/client installation or a hardware window.

### Authority, inputs and preserved scope

Followed the complete DOE-91-KICKOFF.md, required repository instructions,
human-relayed-feature-review-alpha SKILL.md and references/handoffs.md, DOE-90
CLOSEOUT, reviewer Cycle006 at 2026-12-10T02:53:25-06:00 and my prior response at
2026-12-10T02:42:06-06:00. Consulted current producer/capture/privacy/derived and
hub contracts, actual code and installed metadata, the dashboard research packet
and current Linear DOE-88/89/90/91/92/93/87 descriptions/comments/relations.

DOE-89/90 Done and accepted functional corrections are retained; HEAD remains
83596cc4629c64ace5816552db2f70bfaa9f9af4 plus reviewed **uncommitted** work.
UD-03 explicitly defers unfinished qualification; it does not pass the original
45/0/13 evaluator or original browser failure. DOE-93/87/92 remain open with all
thresholds, failures, physical/concession obligations and unvalidated flags.
DOE-91's own real-client/isolation/export/live acceptance remains required.

No existing source/doc/history file is edited by this submission. No app/test
implementation, optional package install, hardware/private replay, production
service query/reload/restart, source/capture or paused visualization repair,
Linear mutation, Git staging/commit/push or agent spawning. Only this new packet
and ignored research/check receipts were written; private storage was not opened.

### Concrete design submitted

| Packet file | Content / accounting |
| --- | --- |
| README.md | Both surfaces, current authority/roles, UD-01/02/03, source provenance and packet navigation. |
| PLAN.md | One owner/hub, same-loop consumers, explicit typed workbench seam, all dashboard B–C / telemetry Phase5 obligations, six bounded implementation slices, independent startup flags and idle-restart rollback. |
| CONSUMER-BRIDGE-EXPORT-CONTRACT.md | Proposed consumer1.0.0: four clients, strict source and clock translation, numeric budgets, same-loop ASGI Foxglove v1 subset, honest states/cursors/drops/raw consent, acknowledged service controls, layout privacy, existing export integration, derived CSV and bounded offline MCAP conversion/replay. |
| RESEARCH.md | Current installed versions, primary/Context7 evidence, exact upstream revisions/distribution digests/licenses, rejected legacy bridge library, maintained SDK comparison, actual Electron/macOS incompatibility, web-client proposal, failures and D01–D05 unresolved review targets. |
| ACCEPTANCE-MATRIX.md | A01–A18 proving cases with proposed numerical budgets, real NiceGUI/browser and Lichtblick client tests, lossless/precise clocks and raw revoke cases, old-export regressions, actual MCAP seek/replay, isolation/churn and separately authorized live gate. All runtime cases remain unexecuted. |
| SOURCE-RECEIPT.md | Exact accepted five-module source identity, current seven-issue readback/retained owners, research/check limits and 684-file preservation boundary. |
| REVIEW-FEEDBACK.md | Standing role/authority fields only. No Cycle001 entry, findings, acceptance or invented reviewer identity. |
| IMPLEMENTER-RESPONSES.md | This timestamped author submission and static receipt. |

Controls reuse existing query-control-status and capture raw-debug command/ACK
paths. Projection preserves all source fields/keys, original/effective freshness,
20/240 baseline, source clocks, unknown units, honest capture membership, consumer
drops and raw revocation; no new DSP, pose, HR/HRV or physical flag is invented.

The main dashboard/capture/Visualization Workspace and accepted core stay intact.
A requested surface with hub off or missing optional package is component 503 /
precise unavailable reason, not an implicit hub enable or whole-app failure.
Disabled surface routes are absent. Each new surface can operate independently;
raw display uses separate explicit connection/client consent and never arms
recording by itself. Rollback removes new consumers/export integration only,
not DOE-90 core or private data.

### Research findings and recommended review decisions

1. **D01:** candidate NiceGUI4.1.0 (MIT, source
   8efe5e4bee83740f78be39782c5b11fac952c5d2), Python>=3.11. Current Python3.12.12 /
   FastAPI0.165.0 / Starlette1.10.0 meet direct lower bounds; full transitive
   wheel/lock resolution and runtime mount are **not verified**. Pin and inspect
   before later installation approval. NiceGUI uses globals and shared-loop
   timers; repeated startup/cleanup tests are mandatory.
2. **D02:** reject archived/deprecated foxglove-websocket0.1.4 as a dependency.
   The maintained MIT Foxglove SDK0.32.2 has a matching Intel ABI3 wheel but source
   7e1a680312da33e5d706c8cfcd655c3a8f40b380 starts a multithread Tokio runtime.
   Recommend a first-party read-only ASGI Foxglove v1 adapter using the existing
   loop/stack and pinned protocol f3b4135ad9aee77d97717af3ee849b48e2ede000.
   Reviewer must assess the explicit telemetry ingress plus unchanged typed
   StreamEnvelope/registry seam; no unsafe cast or hidden thread-to-hub queue.
3. **D01 client:** Lichtblick1.31.0, MPL-2.0, source
   a6c0f86d7e050132df0f0b3717ad5f3ea917bafb. Its Electron45 desktop requires
   macOS13; this host is12.7.6. Recommend that release's **locally hosted web
   build**, preserving both selected surfaces. Installed test browser metadata
   reports Chrome149.0.7827.55 / macOS12 floor; actual web-client behavior is
   still a compatibility gate. No client downloaded/started or OS upgrade chosen.
4. **D03:** history-count limits do not prove NiceGUI transport byte bounds.
   Proposed single acknowledged draw/update with history disabled, timeout and
   bounded models needs actual Engine.IO/Socket.IO slow-browser proof. A failure
   returns to design review; leave feature disabled, do not rely on hidden queues.
5. **D04:** candidate mcap1.7.0 (MIT), exact wheel hash checked before source
   inspection, not installed/imported. Convert stopped canonical NDJSON plus
   an explicit saved v2 report; no second live recorder or assumed Lichtblick
   live-record feature. Bound file/line/manifest/marker/report/chunk/index memory,
   preserve source/marker revisions and test actual client replay/seek.
6. **D05:** an opt-in structural byte inspector may show valid 0x88 SOC-prefix
   vs undecoded suffix using a bounded consumer-only framing pattern; unknown
   boundaries stay unknown. No source decoder/clock tracker change or new field
   interpretation/physical validation is authorized by this proposal.

These are recommendations for independent review, not unresolved Track3 choice
or an approval request. No human decision is required to submit the design.
Precise primary URLs and retrieved package metadata are in RESEARCH.md. Optional
Prometheus/Grafana, Marimo and LSL stay deferred/reference-only; broader battery
header placement stays a separate design, with admin freshness implemented only
in the future reviewed slice.

### Validation, failures and remaining gates

Read-only Git/state/hash, source/installed-metadata inspection, primary URL fetches
and Context7 research were performed; no runtime implementation tests were run.
Raw wiki / guessed versioned MCAP source fetches returned404, then pinned client
source and hash-verified package source supplied evidence. The targeted client
Applications search returned1 (no installed name). A guessed telemetry_models.py
path was absent; actual models in telemetry_review.py were inspected. These
lookup failures are not runtime product failures and are retained in the receipt.

Design/static verification is recorded below. Source hashes/preservation are
compared against the baseline, not a clean HEAD assumption. New runtime/client /
export/performance/live checks A01–A18 remain unexecuted. A reviewer can request
corrections or recommend readiness for a concrete implementation slice; only the
human authorizes code/install/hardware. Next actor: independent existing Codex
reviewer, requested Cycle001 with reviewer-log append and next handoff.

### Final design/static receipt

Documentation/static validation **exit 0**: eight new Markdown files, **22 local
link targets checked**, balanced fences, final newlines and no trailing whitespace.
`git diff --check` **exit 0**. Baseline preservation comparison: **684/684 unchanged**,
zero new files outside this packet, all five accepted hub source hashes match
CLOSEOUT and producer document SHA-256 remains unchanged. No Git index change.
Machine-readable results: `.artifacts/doe91-design/validation.json` and
`source-audit.json`. Research metadata/failed fetches and the compact read-only
Linear snapshot remain alongside them. No application/runtime/client tests were
executed or implied by this result.

Review requested: Cycle001 of this new packet, independent inspection of both
surfaces and D01–D05, source-preservation/authority accounting and A01–A18 proving
matrix. Append reviewer-owned feedback, then provide the next human-relayed
implementer handoff. No code begins before the reviewed design gate and explicit
approval of its concrete implementation scope.


## 2026-12-10T06:15:56-06:00 — Response to Cycle 001 — DOE-91 lifecycle, memory and offline export design refinement

**Author disposition: F01–F04 addressed for design, pending independent Cycle002.**
Response to reviewer **2026-12-10T05:42:02-06:00 — Cycle001 — DOE-91 independent
Track3 design review**, following my original04:23:42 submission. No finding is
closed by the author and no runtime compatibility/acceptance is claimed.

Read the exact counterexamples, all eight current packet documents, AGENTS /
required context, the human-relayed skill/handoffs, predecessor kickoff/closeout,
current source and contracts. Current human authority remains **design/research /
documentation only**, including this bounded refinement; no approval was re-asked.
UD-01 both surfaces, UD-02 DOE-92/false validation flags and UD-03 DOE-90 functional
acceptance/DOE-93+87 deferrals are preserved. No new product/track decision needed.

### Per-ID changes and evidence

| ID | Author disposition | Concrete correction / proving additions |
| --- | --- | --- |
| F01 | addressed for design | Contract §1.1 specifies factory composition and N ->A ->H ->V? ->C entry / reverse exit, current viz-off early-return handling, owner.ready guard, one async ConsumerOwner, idempotent sync registry close request, awaited cancellation/raw/element/reference release before unregister and V/H exit, partial initialization and repeated app epochs. A02/A03/A06/A09/A15 now require traces, including registry close during send. Empty registry alone is insufficient. |
| F02 | addressed for design; runtime gates remain unexecuted | §§1.2–1.3 define charge convention, every fixed/client/shared/scratch/command/task category, pre-copy reservations and refusal, separate framework/parser/HTTP/socket layers and future bounded spike. Whole first-party maxima15,400,960 B, margin1,376,256 B. 16 KiB is post-ASGI acceptance, not preassembly; unchanged sansio16 MiB message cap/read-pausing/coalescing is explicit, and ws_max_queue is not assumed operative. Framework-copy and768 MiB adversarial-profile peak targets are separate from normal budgets and **not proved**. A02/A04/A05/A07/A08/A12–A15 add boundary, expansion, fragment/burst/stall/ping/revoke and peak/cleanup cases. |
| F03 | addressed for design | §7.1 binds selected report ID/content/capture/range, whole analytic source digests and optional presence/partial/completeness policy, saved R.markers versus current manifest snapshots, canonical window-center timestamp retaining start/end, exact rational offset rounding and integer conversion of actual aware Capture.started_at. Saved10 +center1 stays11 after edit12; absent/mismatched source/origin rejects. A10–A12 add pre-start vs during-export mutation, missing/present-empty inputs, saved/current markers, range policies, timezone/microsecond/uint64 and no-report cases. |
| F04 | addressed for design | §7.2 adds full per-topic typed/finite/nonnegative row validation over existing loose readers, dedicated flattened-discontinuity schema, nondecreasing original elapsed before ns rounding, ordinal total merge key and no sequence deduplication. Bounded marker/report reference sorting uses explicit arenas;11 iterators distinguish both snapshots. A=[10,3], B=[2] rejects; even after temp bytes no final complete MCAP/receipt. A11/A12 add primary/secondary regressions, malformed/nonnumeric/nonfinite data, equal times/repeated sequences and cleanup-only-owned-temp. |

### Changed paths / scope

Only these author-owned files under this packet change:
README.md, PLAN.md, CONSUMER-BRIDGE-EXPORT-CONTRACT.md, ACCEPTANCE-MATRIX.md,
RESEARCH.md, SOURCE-RECEIPT.md, and this append to IMPLEMENTER-RESPONSES.md.
Reviewer history and original author-response bytes are retained. No app/test /
producer/capture/paused visualization implementation, manifests/locks or unrelated
files are edited. Source receipt is append-only after its initial snapshot.

All original A01–A18 rows remain and gain explicit Cycle001 cases. D01–D05
candidate directions remain; NiceGUI4.1.0 / local Lichtblick1.31 web / first-party
ASGI bridge / optional MCAP1.7 are not installed or runtime-proven. No agents.

### Source research and remaining compatibility gates

Pinned NiceGUI wrapper enters framework first/exits last; actual source was fetched
read-only at8efe5e4bee83740f78be39782c5b11fac952c5d2. Separate updates/messages /
history/coroutine/transport copies and permissive internal Origin setting require
outer public ASGI guards and explicit queue/cleanup proof. Current run_with has
no verified Engine.IO max_http_buffer_size argument; no private patch is proposed.
Context7 public APIs corroborate, not replace, pinned code.

Read installed Uvicorn0.54 config/sansio assembly/UTF-8/queue/read-pausing source;
no listener/protocol/global size/compression/loop change was performed or silently
chosen. Future rejection-profile per-layer ceilings must be measured and may fail:
stop/review on unknown aggregate growth, ceiling breach, cleanup failure, main-
client regression or need for private hooks/another listener. No prototype /
compatibility spike or dependency installation is authorized **now**.

Current raw-arm cancellation can await _reconcile_failed_arm ->_send_disarm (up to
its existing2 s ACK window). The proposal therefore separates1 s view/transport
cleanup from a **5 s IDs-only command-settlement root gate**, all before H/A exit.
No backend timeout or DOE-93 close threshold changes. An unquiesced root cannot
return normally through H shutdown; the isolated spike's supervisor records and
terminates a failed candidate, never turns incomplete teardown into a pass.

Current saved loader validates ID using from_saved content hashing; whole input
file hashes include bytes outside a selected range. R.markers/partial_tails and
those digests are explicitly bound. Current Capture.started_at is aware datetime;
no nonexistent persisted UTC-ns field is assumed. Existing NDJSON readers do not
prove ordering/typed secondary payloads, so new export validation rejects rather
than changing the producer/writer. General raw-debug exclusion, old CSV/marker/v1
reviews and unvalidated physical meanings remain intact.

### Actual checks / evidence and limits

Evidence: `.artifacts/doe91-cycle001-refinement/` contains the692-file baseline,
pinned source fetches/hashes, Linear readback, append-prefix hashes and literal
check/validation receipts. Read-only Linear issue/comment timestamps, states and
relations agree with the prior snapshot; all comment pages have hasNextPage=false.
No Linear mutation or production-service query/change.

`python3` stdlib literal arithmetic / rational-time / heap-merge walkthrough:
**exit0**. Totals: first four client partitions9,699,328 B; full15,400,960 B;
11-head/one-projection/one-frame/heap reserve3,410,688 B <4 MiB; bounded metadata
sort7,123,792 B <8 MiB; layer targets688 MiB <768 MiB stop ceiling. Origin example
UTC alias1796886296123456000 ns; source-order counterexample confirmed. Expected
lifetime traces are literals, not an async framework test. Fake input values only;
no report model, app, converter or private recording was loaded/executed.

No application suites/build/browser/load/native-wheel/client/hardware tests or
spike were run. All runtime gates remain unexecuted: actual NiceGUI lifecycle /
transport/cancellation, transitive dependency compatibility, main-client shared-
listener behavior, real Lichtblick/schema/layout/MCAP replay, normal/adversarial
memory and source/capture isolation, required separately authorized live evidence.
A reviewer resolves the design findings; explicit concrete implementation approval
still precedes coding/install. Next actor: existing independent reviewer Cycle002.

Final scoped static / preservation receipt: **exit 0**. All eight packet documents
passed local-target, fenced-block, final-newline and whitespace checks (31 local
links); A01–A18 remain present. `git diff --check`: **exit 0**. Against the
692-file starting snapshot, exactly the seven named author documents changed;
all **685 outside files are byte-identical**, including accepted uncommitted code,
predecessor handoffs and reviewer history. No new nonignored files or staged
changes. Original response/source-receipt prefixes match their saved byte hashes;
reviewer log SHA-256 remains
`4009922ec9036fcb87f44efcc1f71133f7a942c0441859283c34b75f311600b5`.
All five accepted hub hashes and producer-contract hash match. HEAD remains
`83596cc4629c64ace5816552db2f70bfaa9f9af4`; no commit/push. No failed static
attempt or runtime rerun occurred in this refinement. Final recheck and packet
hashes are retained beside `validation.json`; these are documentation/preservation
results, not runtime acceptance or independent closure of F01–F04.


## 2026-12-10T06:55:12-06:00 — Response to Cycle 002 — DOE-91 isolated compatibility spike, cleanup failure and stop for review

**Disposition: partially_verified / compatibility_candidate_failed_return_for_review.**
Response to reviewer **2026-12-10T06:26:17-06:00 — Cycle 002 — DOE-91
design-correction verification and lab-host limits tracking**. F01–F04 remain
reviewer-resolved **for design**; actual public NiceGUI cleanup failed in this
isolated candidate. No implementation acceptance, general DOE-91 approval or
permission to promote this prototype is claimed. Stop/review is exercised.

### Approval provenance, host and protected scope

The human replied **“yes i approve”** in this Codex conversation to the concrete
question approving **only Cycle002's bounded isolated compatibility spike**:
isolated dependency/client provisioning; disposable lifecycle/transport and
minimal real-client/schema/layout/MCAP compatibility probes; unchanged caps and
return for Cycle003 before promotion. The original message has no supplied exact
timestamp; approval.json records when it was transcribed, not an invented message
time. The later “You were interrupted, continue” resumes that same scope.
Neither message approves full DOE-91, root implementation or limit tuning.

**UD-04 / DOE-94: THIS IS A KNOWN SLOW LAB MACHINE, NOT REPRESENTATIVE OF TYPICAL
OR TARGET CPU POWER.** All local elapsed/RSS values below and machine-readable
resource receipts carry this caveat. Intel Core i7-4770HQ @2.20GHz, eight logical
CPUs, Intel macOS12.7.6; Python3.12.12; Node24.21.0; installed Playwright1.61.0 /
Chrome for Testing149.0.7827.55 headless. Local results do not qualify representative
hardware or establish CPU causality. DOE-94 remains the Backlog audit; all existing
limits, proposed gates, service ACK/reconciliation and DOE-93 thresholds stay put.

UD-01 both surfaces, UD-02 DOE-92 obligations/false physical flags and UD-03
DOE-90 functional acceptance with DOE-93/87 deferrals survive. No hardware/private
recording, SDK runtime, production service, remote host, agents, further Linear
mutation, Git staging/commit/push or paused visualization/producer/capture repair.

### Changes and disposable execution boundary

Only this append changes a nonignored repository file. Everything else created
is inside ignored `.artifacts/doe91-cycle002-spike/`: fresh venv, isolated UV cache,
frozen requirements, verified client assets, prototype, browser runner, a minimal
MCAP package probe, disposable DB/recordings/NiceGUI storage, screenshots and
provenance/results. No root source, test, manifest, lock, environment or product
route was modified. The main README/PLAN retain their historical submission text;
Cycle002 and this response give the current readiness/approval/result state.

The prototype imports accepted backend.app.create_app read-only, passes an
explicit synthetic-only adapter factory that raises if acquisition is requested,
and sets **both MUSEBOARD_DB and MUSEBOARD_RECORDINGS_ROOT** to disposable paths.
NiceGUI storage is also explicitly disposable; bytecode writing is disabled.
No acquisition session/capture is started. A bounded synthetic EEG source injects
typed events into the existing app-owned hub for this downstream compatibility
probe; this does **not** exercise AcquisitionService emission/persistence or
qualify A13. Its transport-shaped event field is not live provenance: the page,
wire fixture and receipts are explicitly synthetic / TODO N18.

One ephemeral loopback Uvicorn listener, existing app + accepted hub (viz off),
public NiceGUI run_with and local Lichtblick StaticFiles assets. No reload or
production listener request. Config explicitly uses existing websockets-sansio
and asyncio; 16MiB max message/compression settings are not tuned. A public ASGI
Host/Origin/post-assembly receive guard and minimal Foxglove route are prototype
scaffolding only. Their complete quotas/rate/HTTP-arena/registry/encoding behavior
is **not qualified**. No private framework patch or full consumer/export family.

### Frozen dependency/client identity

`uv pip compile --constraints existing-pins.txt --only-binary :all:
--generate-hashes` resolved52 packages; overlap with installed distribution pins
has **zero version changes**. Fresh venv installation used require-hashes,
only-binary and link-mode copy. To import the existing application, a second
constrained hashed lock adds only its same-pinned NumPy2.5.5/SciPy1.18.1/HTTPX0.28.1
and their dependencies;57 wheels total, again zero changed overlapping pins.
No SDK/transport package was installed or instantiated for this probe.

Important pins: NiceGUI4.1.0 (MIT), Socket.IO5.19.0, Engine.IO4.15.2,
FastAPI0.165.0, Starlette1.10.0, Uvicorn0.54.0, websockets17.4,
Pydantic2.14.4, MCAP1.7.0 (MIT). Full final frozen set:

aiofiles==25.1.0, aiohappyeyeballs==2.7.1, aiohttp==3.14.5, aiosignal==1.4.0, annotated-doc==0.0.7, annotated-types==0.8.0, anyio==4.16.0, attrs==26.1.0, bidict==0.24.1, certifi==2026.11.20, click==8.5.1, docutils==0.23.1, fastapi==0.165.0, frozenlist==1.8.0, h11==0.16.0, httpcore==1.0.9, httpcore2==2.16.2, httptools==0.9.0, httpx==0.28.1, httpx2==2.16.2, idna==3.20, ifaddr==0.2.0, itsdangerous==2.2.0, Jinja2==3.1.6, lz4==4.4.5, markdown2==2.5.6, MarkupSafe==3.0.4, mcap==1.7.0, multidict==7.2.1, nicegui==4.1.0, numpy==2.5.5, opentelemetry-api==1.45.2, orjson==3.13.0, propcache==0.5.4, pydantic==2.14.4, pydantic_core==2.50.5, Pygments==2.21.0, python-dotenv==1.2.4, python-engineio==4.15.2, python-multipart==0.0.34, python-socketio==5.19.0, PyYAML==6.0.4, scipy==1.18.1, simple-websocket==1.1.0, starlette==1.10.0, tinycss2==1.5.1, truststore==0.10.5, typing-inspection==0.4.5, typing_extensions==4.16.0, uvicorn==0.54.0, uvloop==0.24.0, watchfiles==1.3.0, webencodings==0.6.1, websockets==17.4, wsproto==1.3.2, yarl==1.25.1, zstandard==0.26.0

Candidate metadata/license fields, wheel tags and Requires-Dist are retained in
candidate-inventory.json; locks contain distribution hashes. All57 install from
binary wheels on this interpreter/host, without source builds. This is installation
and tested-import evidence, not a smoke test of every optional native extension.
No claim that the prototype venv is the full production SDK/dev environment.
The six installed NiceGUI source files match the previously researched revision
8efe5e4bee83740f78be39782c5b11fac952c5d2 byte-for-byte, including client.py and
run_with; source comparison/hashes retained. Engine.IO defaults show1,000,000 B
max_http_buffer_size; NiceGUI startup computes4s/2s minimum ping interval/timeout.
Those are inspected defaults, not proof of all-copy/queue bounds or new settings.

Lichtblick **1.31.0 web**, source a6c0f86d7e050132df0f0b3717ad5f3ea917bafb,
MPL-2.0; release archive **40,752,745 B**; actual downloaded SHA-256
`53e82b04c887cba89e6cb382128943929c13eedce5e80578f4a11c98cb5610df`
matches the reviewed release. Safe extraction rejects links/traversal/special files
and caps expanded bytes;416 entries /180,058,503 B extracted in ignored storage.
No distribution copied into tracked source. Desktop/macOS13 incompatibility remains;
no native older-client fallback or OS change.

### Actual commands, failures and observations

Every timing/resource number in this section is **local to the known slow,
unrepresentative lab host (UD-04/DOE-94)**; none changes a limit.

| Command / case | Actual result and evidence boundary |
| --- | --- |
| Initial constrained `uv pip compile`, then `uv venv` / hashed binary install | exit0 each;52 packages. Resolver2.891s, install9.537s local. Exact argv/stdout/stderr in resolve.json /provision.json. |
| Same-pin application dependency compile/install | exit0 both;57 total wheels. Exact argv/results in app-deps.json; no existing-pin changes. |
| Isolated `python -c 'import nicegui, mcap, uvicorn; ...versions...'` | exit0,8.128s. Does not import hardware runtime. |
| `node browser-probe.mjs`, attempt1 | exit1 before server/browser spawn: wrong relative ESM path resolved sibling node_modules. Source/hash/failure preserved; corrected path only, no installation or assertion weakening. |
| Same Node runner, attempt2 | exit1,15.240s: its finite150x100ms startup polling ended during imports; undefined URL then failed. No port/lifespan/browser case. Server ended SIGTERM;76ms stop observation. Saved attempt2 source/stdout/stderr/result, not a product compatibility failure or passed runtime gate. |
| Isolated `python -c ...import backend.app...` with faulthandler | exit0,41.872s under60s ceiling.10s diagnostic snapshots identify imports through existing spectral→SciPy.stats modules; no startup/listener. This locates the import phase, not proof of CPU as sole cause. |
| Node runner, attempt3 | shell exit0, **candidate FAILED**: harness did not propagate a server background exception. Original result is retained; spike-summary.json explicitly supersedes its apparent green. Never use exit0 alone as acceptance. |
| Attempt3 real NiceGUI browser | visible sequence13→20; frozen-source negative control44→44,29 acknowledged draws total, no pageerror or draw-deadline failure observed. Chart update invoked; complete channel/visual plot-value conformance was not tested. |
| Attempt3 local Lichtblick | real pinned web client displays v1.31.0 and local data-source dialog; no reported page/console error or blocked external HTTP origin in this small startup. This is startup only, **no Foxglove connection/schema/layout/MCAP replay exercised**. |
| Attempt3 lifecycle | N_startup→C_enter with existing service/hub; close seals client, then C_quiescent reports0clients/0tasks/0hub handles before C_exit and N_shutdown. Root quiesce0.000906s / process stop observation206ms, but framework KeyError means cleanup gate fails. No successful claim about complete framework/global/task/raw-reference release or service command settlement. |
| `python mcap-probe.py` | exit0:20 fixed synthetic messages /3,078B; public Writer→reader preserves exact timestamps/data/topic. No private input, report loading or converter. Real-client replay remains unexecuted. SHA-256645df6be133ccfb8c0d706f9d481b8e0648b83449cfdfea010c492b5a5151b40. |

Attempt3 separates import-only provisioning from the runtime case with an explicit
stdin barrier before app/service/listener creation. Each phase retains its own
unchanged60s supervision ceiling, rather than silently enlarging the reviewed
case budget or reinterpreting attempt2 as success. Import phase5.640s; entire
attempt13.146s; actual synthetic source active approximately5.792s (<30s),
cleanup observation<5s. Original cold41.872s remains visible. No product timeout,
draw250ms, view1s, command5s, rate or memory gate was relaxed.

The runner lacks an independently enforced30s source cutoff (its runtime-case
supervisor is60s); observed source duration alone does not prove that cutoff.
Before any further runtime case this harness must enforce the separate source
stop and verify actual scope/rates. Its coarse250ms server-RSS sampler also cannot
attribute parser/framework copies, browser memory or heap/tail saturation. Absolute
server peak151,696KiB is only a short-case sample, not a qualifying <=192MiB delta,
<=32MiB heap, <=1MiB tail or768MiB adverse-profile proof. All those gates stay open.

### Runtime blocker and required independent review

The prototype's synchronous on_disconnect hook invokes Owner.close_client, which
unsubscribes/cancels and calls the **public client.delete()**. In pinned NiceGUI,
Client.handle_disconnect invokes user disconnect callbacks **before** it defines
and schedules its delayed delete_content task. That later task calls delete again;
Client.delete unconditionally `del Client.instances[self.id]`. Observed traceback:

```text
nicegui/client.py:444, in delete_content
    self.delete()
nicegui/client.py:545, in delete
    del Client.instances[self.id]
KeyError: '<same synthetic client id>'
```

Source+trace explain the callback ordering for this candidate, not a producer/hub
regression or a general failure of all NiceGUI cleanup approaches. Owner counters
can reach zero while framework delayed work still raises: exactly why empty
registry/handle/task counts alone cannot certify cleanup. No private reset/patch,
exception suppression, timeout increase, framework upgrade or revised hook has
been applied after discovering it. No further candidate runtime test was started.
Review a public cooperative deletion-order correction before resuming the spike;
do not promote or treat this failure as merely a slow-host warning.

### Per-ID / gate disposition and remaining work

| ID / slice | Author disposition after approved spike |
| --- | --- |
| F01 design / D03 runtime / A02,A09,A15 | Design resolution preserved; runtime cleanup **failed** for this candidate. Await reviewer direction on public hook/deletion ordering and an error-propagating harness; repeated factories/global cleanup, registry-close-during-send, partial startup and command settlement unexecuted. |
| F02 design / D03 allocation / A04,A07,A08,A13,A14 | Design resolved; runtime bounds **inconclusive/unexecuted**. No saturated ledgers, framework/parser layer peaks, adverse four+one profile, HTTP controls/rate checks, stalled/ping/raw-revocation,100-cycle churn or main-client shared-listener regression qualification. Minimal scaffolding cannot pass them. |
| F03/F04 design / D04 / A10–A12 | Design resolved; MCAP package-only toy roundtrip partially verified. Immutable saved-report/source/marker origins, typed/order merge, maximum files, real client replay/seek/layout remain unexecuted; no converter implemented. |
| D01 | Wheel provisioning, pinned source identity, imports, minimal NiceGUI rendering and local Lichtblick startup partially verified on this host; no complete compatibility acceptance. |
| D02 / A08 | Toy first-party route exists in ignored prototype but real protocol/client schema/layout behavior unexecuted; not a delivered bridge. |
| D05 / A06,A07 | Structural raw inspector/control semantics outside this minimal exercised scope; no raw arming, service commands or physical validation. |
| A01 | Accepted source/pins and current root environment preserved; no default-app optional imports or source changes. |
| A16–A18 / UD-01–04 | Full suites/build/E2E and separately authorized live cases not run for this failed spike. Both surfaces, DOE-92 flags, DOE-90 acceptance/deferrals, DOE-94 caveat and all18 gates retained. This receipt requests review, not acceptance. |

### Evidence, provenance and preservation

Evidence root: `/Users/joshc/develop/museboard/.artifacts/doe91-cycle002-spike/`.
Key files: approval.json, host.json, baseline.json, root-environment-before.json,
existing-pins.txt, both hashed locks, candidate-inventory.json,
client-asset.json, nicegui-source-comparison.json, expected-cases.json,
harness-provenance.json, browser-attempt1.json, saved attempt2 versions/results,
backend-import.{json,stdout.txt,stderr.txt}, original browser-result.json,
server.stderr.txt, lifecycle.jsonl, mcap-result.json and spike-summary.json.
All attempted harness/fixture versions and source hashes are preserved, including
failed evidence; no failed result was overwritten by a narrower green rerun.

Current prototype.py SHA-256
`15cc5de57dbf45c27d421648fbae09b47a704e4ade82442d9eb3693ba7c7d80f`;
Node harness SHA-256
`2206599aa954b6849eaf0b430d798147e55cc4001517cb9e2449fb79f3b23d3b`;
MCAP probe SHA-256
`e229201698e649273206f162e62b53e26697eb60896b0142e628ce089aecb56b`;
final app-dependencies.lock SHA-256
`eaaa31da6143b9fc31d5cf509db81caf9c77ffbd2cbb4f298f5feea813e04712`.
Accepted production identity remains the predecessor closeout plus unchanged
reviewed dirty working-tree bytes, not a claim that prototype code is production.

Pre-response preservation: **692/692 tracked/nonignored files unchanged**;
**10,180/10,180 original root-environment files unchanged** (bytecode caches
excluded from that environment inventory); no new nonignored files. Original
source/tests/manifests/locks, reviewer logs, predecessor histories and accepted
hub/producer corrections remain. Final checks below permit only this append;
no staging/commit/push and no production process was touched.

Next actor: existing independent reviewer Cycle003. The approval persists only
for this isolated slice; a failed candidate returns for reviewed correction.
Do not automatically retry with changed bounds, promote prototype code, implement
full DOE-91 or close its runtime/live gates.

Final scoped static/preservation checks: **exit0**, eight packet documents /
31 local links, balanced fences/newlines/whitespace, prototype Python AST parse;
`git diff --check` **exit0**. Only this author-response append differs from the
692-file start: **691/691 outside files unchanged**, original author prefix
preserved, no new nonignored or staged files. Root environment **10,180/10,180
inventoried files unchanged**. Reviewer SHA-256 remains
`42c7211b3d8b5d5572cfc9b98c302dd689230deaff02602a4580538cd9e7780d`;
HEAD remains `83596cc4629c64ace5816552db2f70bfaa9f9af4`. All disposable server /
browser subprocesses exited; no service remains enabled. Final hashes and
validation.json accompany the preserved failed evidence. These checks pass;
**the compatibility candidate does not**.


## 2026-12-10T07:24:30-06:00 — Response to Cycle 003 — DOE-91 fail-closed supervision and focused lifecycle correction

**Disposition: partially_addressed / focused candidate FAILED; stop for Cycle004.**
Response to reviewer **2026-12-10T07:02:06-06:00 — Cycle 003 — failed isolated
compatibility candidate and corrective review**, reviewing my **06:55:12 Response
to Cycle002**. F01–F04 remain resolved **for design**, with their runtime gates
open. No reviewer resolution, candidate acceptance, product enablement or promotion
is claimed. Only the new ignored correction family and author docs change.

### Approval, scope and invariant host caveat

Existing human **“yes i approve”** covers only Cycle002's bounded isolated spike;
Cycle003 and this turn explicitly authorize its F05–F07 scoped correction without
asking again. The original user message time is unknown; old approval.json's
06:43:02 transcription remains the provenance. No new installation, version
selection, root source work or broader bridge/export/client implementation.

**UD-04 / DOE-94: THIS KNOWN SLOW LAB HOST IS NOT REPRESENTATIVE OF TYPICAL CPU
CAPACITY.** All elapsed/RSS/deadline observations below and per-attempt receipts
carry that caveat. Existing macOS12.7.6 / Intel i7-4770HQ / Python3.12.12 /
Node24.21.0 / Playwright1.61.0 / Chromium149.0.7827.55. No CPU causality or
representative-hardware qualification is inferred. Keep every existing limit:
30s source,60s phase/case,5s complete teardown,250ms JS/send,1s view cleanup,
768MiB adverse stop and all ordinary/DOE-93 limits. No tuning or waiver.

UD-01 BOTH NiceGUI AND Lichtblick, UD-02 DOE-92 physical/live/firmware/concession
obligations/false flags and UD-03 DOE-90 functional acceptance with DOE-93/87
qualification deferrals remain. No hardware/private replay, production service,
remote host, source/capture/paused visualization repair, agents, Linear mutation,
Git staging/commit/push or prototype promotion.

### Per-ID author dispositions

| ID | Disposition / actual boundary |
| --- | --- |
| F05 | **partially_addressed**. Corrected callbacks perform idempotent seal/notification only; no delete call or deferred delete in corrected mode. Framework-owned natural deletion is observed after the public on_delete notification via is_deleted and zero elements. Reload succeeds with a new lease and old-client completion. The focused reconnect candidate then hits the unchanged250ms owned JS-roundtrip timeout and fails. Reconnect nonrevival, close-case completion, fresh epoch and deliberately pending-draw root-shutdown acceptance are not established. Stop; no further lifecycle run or deadline change. |
| F06 | **addressed for scoped author verification, pending reviewer**. Final aggregate rejects unexpected public app/owned-task/loop/log/browser/page/console/request errors, stderr, false/missing/unexecuted/empty/duplicate cases, child exits or missing final receipts, partial final event streams and forced/incomplete cleanup. Streams are consumed through closure/reaping; negative controls and both real double-delete candidates reject despite successful page checks. The new corrected candidate's owned task error also rejects; no false green. |
| F07 | **addressed for supervisor logic/controls; resource qualification remains inconclusive**. Publisher checks30s before publication; external monotonic source/case/teardown deadlines and stop acknowledgment are separate. Source scheduled/emitted/stopped timestamps are audited. Pre-spawn zero-reference server memory guard covers startup; missing samples fail. One external supervisor covers browser+server teardown from before close requests, exact owned descendants and final reaping. Fake-clock and actual child controls verify error paths. Sparse numeric ps sampling is not instantaneous peak, per-layer attribution or ordinary RSS/heap/tail qualification. |

Only the reviewer resolves F05–F07. The failed aggregate remains failed even
though scoped harness controls pass and observed public deletion stays under1s.

### Implementation boundary and public lifecycle change

New family: **.artifacts/doe91-cycle003-correction/**, with exclusive per-attempt
directories and frozen source/hash/log/receipt files. The entire original
.artifacts/doe91-cycle002-spike/ is read-only and frozen, including failed attempts,
57-package venv, locks, cache, client archive/assets and original receipts.
Existing isolated dependencies are reused directly; no uv sync/install, root
manifest/lock/current-environment mutation or source promotion.

Each runtime attempt sets **both MUSEBOARD_DB and MUSEBOARD_RECORDINGS_ROOT**,
plus NICEGUI_STORAGE_PATH to its new disposable directory and disables bytecode
writes. Import the accepted app read-only with a forbidden-to-start explicit
synthetic adapter factory, an existing app-owned hub and typed synthetic source.
No hardware owner/session/capture is started. Source provenance is synthetic / TODO
N18. One ephemeral loopback listener; visualization disabled for this small case.
The target is public lifecycle behavior, not A13 service-throughput/persistence.
No Lichtblick/MCAP/transport expansion was rerun in this narrower correction.

The corrected Owner.seal unsubscribes once, cancels/tracks the owned draw task,
clears its label/model reference and prevents new lease work. on_disconnect and
on_delete call seal/notify only. The original broken client.delete call exists
**only in negative_delete mode**. Corrected root-close may request natural
navigation through public client.open; it awaits first-party tasks and framework
completion before C exits into H. No private NiceGUI task/global/Client.instances
mutation, is_deleted “guarded manual deletion”, exception suppression or fixed
sleep deletion fix. A public-completion observer yields/polls, rather than sleeping
an assumed deletion interval; on_delete logs is_deleted=false, later completion
logs is_deleted=true/remaining_elements=0 and awaits the cancelled owned task.
If cleanup remains incomplete, C stays sealed; external termination is failure.

New harness files: policy.py (shared fail-closed verdict/deadlines), test_policy.py,
fixture.py /test_supervisor.py (negative controls), supervise.py (external numeric
process/memory/deadline/stream supervision), server.py and browser.mjs (focused
candidate). Public app.on_exception, standard logging plus raw stderr, asyncio
loop exception handler and owned-task done callbacks retrieve/report errors.
Browser errors, console/request failures and assertion results are separate
channels. An explicitly intentional net::ERR_ABORTED during navigation/closing
is retained as expected_request_cancel; other request failures remain fatal.
The actual corrected run also reports a worker fetch failure during supervisor
shutdown; it is kept as an error, not discarded to make the aggregate green.

### First prove the harness — actual controls and exits

Commands use the existing isolated interpreter and PYTHONDONTWRITEBYTECODE=1:

```text
.artifacts/doe91-cycle002-spike/venv/bin/python .artifacts/doe91-cycle003-correction/test_policy.py
SELFTEST_PREFIX=selftest-v3 .artifacts/doe91-cycle002-spike/venv/bin/python .artifacts/doe91-cycle003-correction/test_supervisor.py
```

Both **exit0**. Final pure-policy suite: **12 tests**, with subcases for every
error channel, false/missing/unexecuted/no-verdict/no-evidence cases, child exit/
signal/unreaped/missing-final, late stderr/final error fields/partial streams,
source accounting and exact fake-clock boundary logic. A clean control passes;
all injected failures reject. Fake clocks use the unchanged30/60/5 values, not
shortened or enlarged policy. Hung-readiness/blocked-close/source-overrun and
pre-readiness memory decisions share the same policy functions as the supervisor.

Final actual lightweight subprocess supervisor suite: **12 controls** (one clean,
11 injected negatives), all meta-pass. False case, missing final receipt, child
exit7, late app/background error, owned-task/page error, source overrun, blocked
cleanup, early memory sample>768MiB, late stderr and partial final event all return
candidate exit1. Clean candidate exit0. The blocked-cleanup process is force-stopped
and reaped, and **that candidate fails**; memory test injects a sample, not a huge
allocation on this lab machine. These fixtures test supervisor plumbing/decisions,
not real framework/client resource qualification.

Earlier controls are preserved: v1 pure10 /subprocess11 and v2 pure11 /
subprocess11 meta-passed. Additional source/final-stream/raw-trace checks caused
the justified v3 rerun; no failing attempt was overwritten. All per-attempt frozen
sources/receipts remain. Final supervisor negative controls preceded the final
real negative control and corrected candidate. No candidate starts on failed
self-test or unexpected negative-control outcome.

### Real negative controls under supervision

```text
.../venv/bin/python .artifacts/doe91-cycle003-correction/supervise.py negative-delete-01 negative_delete
.../venv/bin/python .artifacts/doe91-cycle003-correction/supervise.py negative-delete-02 negative_delete
```

Each **exit1**, correctly rejecting the original public double-delete pattern
**after successful initial page checks**. Both meta-verdicts pass only because
the expected real app_error KeyError occurs; owned counts or child exit0 do not
override it. Negative02 uses the final harness, retaining the full raw traceback
as well as public app/log events and nonempty server_final.errors. It rejects
through all those independent channels. Negative01's logger preserved structured
errors; final logger also formats exception traceback and retains raw stderr.
These are two immutable attempts, not a rewritten green retry.

All timing/resource values here are **local unrepresentative slow-host data**:
negative01 import5.266s /total9.042s /cleanup0.586s /source3.009s, scheduled31 /
emitted30; negative02 import5.243s /total8.185s /cleanup0.573s /source2.189s,
scheduled22 /emitted21. Both direct children exit0 and are reaped; no forced
termination or remaining owned PID in either real negative control. Background
failure still makes both aggregates fail. This verifies the no-false-green path,
not successful deletion behavior.

### Focused corrected candidate — failure preserved, then stopped

```text
.../venv/bin/python .artifacts/doe91-cycle003-correction/supervise.py lifecycle-01 corrected
```

**exit1**. Evidence in lifecycle-01/receipt.json and raw browser/server logs:

- Initial view is observed (`synthetic sequence18`). Reload admits a different
  client/handle, seals the old lease, and observes actual public deletion after
  on_delete. Old is_deleted completion/zero elements occurs0.253631s after seal;
  exactly one new active handle remains. No double-delete KeyError is observed
  in this corrected run.
- Next the public Playwright WebSocketRoute closes the page-side socket to test
  reconnect. Before the reconnect/nonrevival case can pass, the owned JS task
  reports **TimeoutError** at the unchanged250ms awaited roundtrip boundary.
  Source is stopped immediately by supervisor control; the browser then reports
  `TypeError: fetch failed` during shutdown. That secondary driver error is also
  preserved and fatal. The task's public JS request and outer asyncio timeout
  both use250ms; the retained event identifies the boundary/type, not which
  equal-duration timeout object fired first. No complete reconnect assertion.
- On error unwind the second client seals; public deletion/zero elements is
  observed0.255917s later. Root C_quiescent reports0views/0tasks/0hub handles
  before C_exit_before_H and N_shutdown_after_H. Root cleanup observation0.156233s
  does not turn the earlier task error into a pass. The deliberately held/pending
  draw case was **never reached**, so this is not its acceptance evidence.
- Local slow-host import5.071s /total8.744s /complete owned teardown0.710s.
  Server exits0; browser worker exits1; both are reaped, Chrome process reports
  exit0, and no owned descendant remains. No forced termination. Publisher
  active2.801899s, scheduled29 /emitted28; final source_stop acknowledged, no
  post-stop/30s-late publication. Scheduled versus emitted is reported rather
  than qualifying a full-rate or deterministic service-isolation comparison.

Required reconnect_sealed_lease, close_public_completion, fresh_epoch and
root_pending_draw cases are absent/unexecuted and therefore reject the aggregate.
The passing reload check is partial evidence only. A document.readyState result
is a **JS roundtrip**, never ECharts finished-render/draw acceptance. This probe
uses a label, not a newly delivered waveform dashboard.

The failure is not evidence that public natural deletion is impossible or that
the host requires a larger deadline. It demonstrates an incomplete reconnect /
pending-roundtrip lifecycle path in this candidate. No new lifecycle candidate,
private fix, framework upgrade, swallowed TimeoutError or timing change followed.
Review the network-fault/timeout/seal interaction and harness scenario before
requesting the next bounded correction; the current F05 proving set remains open.

### Independent source, phase, memory and teardown supervision

Import/provisioning and runtime case have explicit attempt identity and separate
monotonic60s ceilings; source cannot start before RUN. Both cold import and total
elapsed time are recorded. Publisher checks now<start+30 before each publication,
reports each sequence/observation and scheduled/emitted totals, and emits a stop
ack. External supervision independently checks that deadline and stop timestamp;
browser/scenario stalls cannot extend it. No freeze-as-stop or silent dropped-work
qualification. Fake-clock overrun/expiry is tested; real focused sources stop early.
The full30s expiry under real framework load remains unexecuted qualification.

Memory reference is **zero before spawning the new server process**, a conservative
whole-process reference; all startup/import samples are included. Missing sample /
reference is failure, and a fake early breach is detected before readiness.
Numeric ps inventory has no command arguments/secrets and records only owned
process trees in receipts. Requested sample period100ms plus scheduling/ps cost
is not an instantaneous bound; no layer/heap/tail theorem. Local sampled server
peaks: negative01 153,044KiB; negative02 152,064KiB; corrected152,596KiB. These do
**not** pass ordinary <=192MiB active-vs-idle,32MiB heap,1MiB tail, full four+one /
768MiB adverse allocations or representative-hardware gates. Browser/descendant
samples also are observation only, not qualified browser resource limits.

Teardown clock starts **before** source-stop/server-shutdown/browser-close requests
and covers their concurrent cleanup, streams, direct-child waits and owned
Chrome/descendant disappearance. A separate watchdog remains effective while
browser close is blocked. Exactly created child PIDs and their verified descendants
are eligible for termination, with process-group identity checked; no name-based
pkill or existing browser/process operation. The supervisor conservatively
reserves the last1s of the same5s window for kill/reap (forced termination at4s
is always a failed candidate, never a passing4s product deadline). If any child /
stream /owned descendant or5s bound remains incomplete, aggregate fails. Fake-clock
and real blocked-cleanup negative controls validate this rejection path. No claim
that sampling or OS termination gives an arbitrary unschedulable process a
successful bounded cleanup.

### Frozen sources, dependencies, paths and remaining gates

Final negative02 and lifecycle01 use identical frozen sources (mode is explicit):

- server.py: `5f10f90a4ecbe7ade2520c50bb04940cab8400530394c5f4af33ab29fbecc769`.
- browser.mjs: `8216fd2350dd7c988533b7261614eb871073733052e805abe743066005a07781`.
- supervise.py: `73621c8d5aee52477f8b840d6a9cb5d13af14dedd066b1b0493a3180c49fd99d`.
- policy.py: `bb8a24435f7cb23f28d013c579d2a1a8f7d191f072e2a5e54f637ab58de7cbeb`.
- fixture.py: `fc180ff94c218f6a05270743f3fa6a12fc3bc5841a14041f5c0d7f075d043bed`.

Final 57-package dependency lock remains the old **eaaa31da6143b9fc31d5cf509db81caf9c77ffbd2cbb4f298f5feea813e04712**;
NiceGUI4.1.0 /Socket.IO5.19.0 /Engine.IO4.15.2 /Uvicorn0.54.0 unchanged. Existing
six-source pinned comparison still identifies NiceGUI8efe5e4bee83740f78be39782c5b11fac952c5d2.
Lichtblick1.31.0/MPL-2.0 and verified archive53e82b04… remain unchanged; no client
provisioning or broader actual-client/export tests were performed in this pass.
All tests/fixtures are synthetic /TODO N18 and removable with the new ignored
family; no runtime entry point is promoted into source.

Author-owned packet changes: README/PLAN current authority/status, acceptance
and research snapshot context, contract's public callback/deletion clarification,
append-only SOURCE-RECEIPT and this append. Reviewer log/history stays untouched.
There was one Markdown patch-context lookup failure with no write; its corrected
patch changed only author docs. No runtime failure or receipt was hidden by that.

Full A01–A18, full repeated-factory/churn/raw/commands/registry-close-during-send,
saturated first-party/parser/framework byte bounds, shared-main-client regression,
real Lichtblick protocol/layout/replay, saved-source/marker/order/export and
separately authorized live gates remain open. Nothing here closes DOE-91 or its
parent, changes DOE-92 flags, or converts DOE-93/87 deferrals into passes.

Evidence: .artifacts/doe91-cycle003-correction/{approval,baseline,
original-spike-baseline,append-prefixes,summary}.json, test results and exclusive
selftest-*/negative-delete-*/lifecycle-01/ directories. Each attempt retains frozen
sources/hashes, original streams, final receipts, process exits/reaping, sample /
source timestamps and failed/unexecuted verdicts. Final preservation/static
receipt follows. Next actor: existing independent reviewer **Cycle004**; no broader
execution/promotion automatically follows.

Final scoped static/preservation verification: **exit0**. All8 packet documents /
31 local links /A01–A18, fences/newlines/whitespace, Python AST and Node syntax
checks pass. `git diff --check` **exit0**. Exactly7 author docs changed; **685/685
outside files unchanged**. Original response/source-receipt prefixes and reviewer
history remain byte-identical. All **10,670/10,670 original spike files unchanged**,
zero new files inside that old family; **10,180/10,180 inventoried root-environment
files unchanged**. All185 per-attempt frozen source entries match. Reviewer SHA
`f885694d3e94be6c5816a8ecba04b2469ee1f2aba4c073b8b584dba540c105d0`;
HEAD `83596cc4629c64ace5816552db2f70bfaa9f9af4`, no staged files/commit/push.
Final source/evidence and packet hashes accompany validation.json. All owned
runtime children were reaped; no new surface/service remains enabled.
These documentation/preservation checks pass; **lifecycle01 remains FAILED**.


## 2026-12-10T08:29:30-06:00 — Response to Cycle 004 — DOE-91 reconnect sealing, semantic lifecycle verdicts and held-session ownership

**Author disposition: F05–F07 addressed for the scoped correction/proving cases,
pending independent Cycle005.** Final paired02 and pending-root01 aggregates pass;
final asymmetric02 is an explicitly rejected timeout negative whose meta-test
passes. Earlier paired01 FAIL remains immutable evidence. No author closure,
full compatibility/product acceptance, promotion or broader execution is claimed.

Response to **2026-12-10T07:34:27-06:00 — Cycle 004 — reconnect fault, lifecycle
verdict and owned-process verification**, reviewing my07:24:30 Cycle003 response.
Required repository/review-skill/handoff/packet rules continue to govern. F01–F04
remain resolved **for design**; their broad runtime gates are not passed here.

### Authority and protected decisions

The human's existing **“yes i approve”** and current Cycle004 correction request
cover only the isolated spike/scoped F05–F07 work. No reapproval was requested.
Original user-message time is unknown; old approval.json's06:43:02 transcription
is not a fabricated approval timestamp. No new dependencies, upgrades, root
application changes, private patches, production services, hardware/private replay,
remote host, Linear mutation, agents, staging/commits/pushes or prototype promotion.

**UD-04 / DOE-94: KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY.**
All timing/resource observations below and receipts carry this caveat. macOS12.7.6,
Intel i7-4770HQ, Python3.12.12, Node24.21.0, Playwright1.61.0 /
Chromium149.0.7827.55. Existing250ms roundtrip,1s release,30s source,60s case /
phase,5s complete teardown,768MiB adverse stop and every ordinary/DOE-93 budget
remain unchanged. A local pass or failure makes no representative-CPU claim.
DOE-94 remains an audit obligation, not tuning authority.

UD-01 BOTH NiceGUI AND Lichtblick, UD-02 DOE-92 physical/live/firmware/concession
obligations/false validation flags, and UD-03 DOE-90 functional acceptance with
DOE-93/87 qualification deferrals survive. Broader DOE-91 implementation remains
unapproved and all full client/transport/export/live gates stay open.

### Per-ID author dispositions

| ID | Scoped disposition / evidence |
| --- | --- |
| F05 | **addressed for focused author verification**. Initial connected() and in-flight JS exceptions immediately seal/revoke/unsubscribe locally and re-raise; no self-cancellation masks the error. A repeated public connect seals the same document's old lease even if no disconnect callback was observed. Both route peers are retained/requested closed, fault/document/client/lease identities recorded, and retry observation is separated from1s release. Final same-document nonrevival/page-close case passes. Root case proves a browser-executed request is actually awaiting at root seal, cancelled by that close, then public deletion/zero-owned-state before H/A exit. |
| F06 | **addressed for scoped author verification**. Aggregate independently checks unique/bound child-attempt-epoch terminal events, finite coherent times/order, zero view/task/lease/data/pending counts,<=1s root/per-client release, actual public deletion, and pending-root request identity/deadline/cancellation. Green browser flags cannot override invalid lifecycle or owned-release proof. Original12 policy tests retained; new semantic counterexamples reject. |
| F07 | **addressed for scoped held-session launch model**. Kernel birth/UID/SID/PGID identities and live guardian leaders preserve ownership across worker exit/reparenting, without a depth-limited ancestry walk or seen-only remaining set. Explicit creation records precede exec; full owned sessions are censused before release. Missing/reused/unverifiable identity denies signaling/clean qualification. Mock reuse/unknown/name and a real unsampled reparented orphan fixture pass. All real focused workers/guards close/reap; no forced signal in those cases. This is not a general process sandbox or arbitrary future daemon-escape qualification. |

Only the reviewer resolves IDs. Passing this small proving set does not accept
full A02/A09/A15,100-cycle churn, raw/command settlement or the broader spike.

### New family, reuse and public boundaries

All new code/evidence: **.artifacts/doe91-cycle004-correction/**, with exclusive
per-attempt source/hash/stream/receipt directories. Both old families are frozen:
.artifacts/doe91-cycle002-spike/ and .artifacts/doe91-cycle003-correction/.
Use their existing isolated57-package environment read-only; no install/sync /
version/lock/native-wheel change. NiceGUI4.1.0 /Socket.IO5.19.0 /Engine.IO4.15.2 /
Uvicorn0.54.0 and the old eaaa31da… dependency lock are unchanged. The pinned
six-source NiceGUI8efe5e4bee83740f78be39782c5b11fac952c5d2 identity survives.
Lichtblick1.31.0 assets/pins and MCAP1.7.0 are preserved but not expanded/tested
in these narrower cases; BOTH surfaces remain the required final outcome.

Each runtime uses explicit synthetic-only forbidden-to-start acquisition factory,
both **MUSEBOARD_DB and MUSEBOARD_RECORDINGS_ROOT** and NICEGUI_STORAGE_PATH in
its new attempt, no bytecode writes, existing accepted app/hub imported read-only,
one ephemeral loopback listener and visualization disabled. Typed source values
are synthetic/TODO N18; no hardware session/capture starts. No private recording
or existing application listener is queried/reloaded. Surface flags are not
promoted into root app code or enabled in production.

Owned failure handling now surrounds initial connected() too. seal is idempotent,
releases the lease/model and cancels a different owned draw task; a failing draw
never cancels itself before preserving/re-raising its original exception.
Disconnect/delete callbacks still seal/notify only. Public on_delete is an early
notification; later is_deleted/zero elements plus awaited own task confirm the
scoped public-completion milestone. Public root navigation requests natural
closure; no client.delete deferral/check, private socket/global/task mutation,
KeyError/TimeoutError suppression or version/timing workaround.

### Required proving sequence and actual commands/exits

All commands use PYTHONDONTWRITEBYTECODE=1 and the existing isolated interpreter:
`.artifacts/doe91-cycle002-spike/venv/bin/python`.

| Proving command / scope | Actual result |
| --- | --- |
| `...python .artifacts/doe91-cycle004-correction/test_policy.py` | Original **12 tests pass, exit0**, unweakened error/false-case/final-stream/source/deadline/memory controls. |
| `...python .../test_corrections.py` | Final **15 tests pass, exit0**. Semantic clean trace and malformed/nonzero/late/missing/duplicate/reordered/wrong-child/attempt/epoch/pending-expired/ownership/reconnect counterexamples, plus reuse/reparented-orphan ownership predicates. Initial12, then14-test green iterations are also recorded; no failed test was relabeled green. |
| `...python .../test_view.py` | Final **3 exact AST-extracted method tests pass, exit0**: initial connection failure, in-flight failure with original error preserved, and repeated-connect old-lease seal once. No application/framework import. Earlier2-test result is preserved. |
| `...python .../test_ownership_os.py` | **exit0**, one owned OS fixture,0.240s local. Original worker exits before first child census; child is observed PPID1 in its held session. It stops cooperatively, guardian releases and is reaped; no unrelated process is selected/signaled. |
| `SELFTEST_PREFIX=selftest-v4 ...python .../test_supervisor.py` and final `selftest-v5` | **12/12 meta-pass each, exit0**: clean candidate exit0; false/missing/failing/partial-stream/late-error/source/memory/blocked-cleanup injected candidates exit1. v5 includes final held-session launcher/release-audit plumbing. Original frozen fixtures remain, including intentional forced-cleanup failures. |

New deterministic tests and the OS orphan fixture precede the first browser run.
The original error coverage/control sequence precedes every real focused case;
the final repeated-connect defect found by paired01 was separately proved by
new source-extracted/semantic tests before another candidate. No broad app/test /
load/client/export suite was substituted or run. Raw negative errors remain raw.

### Runtime attempts — preserve failure, distinguish negatives and positives

Exact runtime command form:

```text
PYTHONDONTWRITEBYTECODE=1 .artifacts/doe91-cycle002-spike/venv/bin/python .artifacts/doe91-cycle004-correction/supervise.py ATTEMPT MODE
```

Arguments in order: asymmetric-01/asymmetric; paired-01/paired;
pending-root-01/pending_root; paired-02/paired; asymmetric-02/asymmetric.
The first asymmetric negative preceded positives; the final repetition pins the
negative to exactly the final positive sources. Every attempt is immutable.

**Local slow/unrepresentative-host data only**; totals include separate import
and runtime phases. Columns show scheduled/emitted source slots (no rate pass):

| Attempt | Aggregate exit | Total /complete teardown /source active | Scheduled/emitted | Sampled server-session peak KiB |
| --- | ---: | --- | --- | ---: |
| asymmetric-01 | 1 | 14.146s /0.918s /6.016s | 61/59 | 178660 |
| paired-01 | 1 | 12.102s /0.976s /4.695s | 47/46 | 180148 |
| pending-root-01 | 0 | 9.618s /1.112s /3.322s | 34/33 | 179168 |
| paired-02 | 0 | 10.869s /0.922s /4.919s | 50/49 | 179828 |
| asymmetric-02 | 1 | 9.857s /0.840s /3.560s | 36/34 | 178932 |

All real focused attempts have no forced termination or remaining owned PID.
All direct guard children are reaped. In paired01 the browser worker exits1;
other real worker/guard exits are0, including rejected asymmetric negatives.
The verdict—not child exit0 alone—determines acceptance of a candidate.

**Asymmetric01 and final asymmetric02: explicitly rejected timeout negatives.**
The browser proves execution of a deliberately held JS request, closes only its
page-side peer and leaves the server peer open intentionally. A real250ms
TimeoutError locally seals the view **before** task_error and global root seal.
The error is preserved/rejected, never treated as a normal reconnect pass. Both
meta-verdicts require that local causal order, exit1, no supervisor errors/forced
kill/remaining PIDs and clean child closure. Final asymmetric02 fails only on
task_error/server_final_errors; all semantic cleanup/ownership checks still pass.

**Paired01: unexpected failure retained.** With no roundtrip in flight, both
public route peer close calls were requested. A subsequent same-client connect
was logged sealed=false because the first-party connect callback only logged;
its old lease remained. The scenario also incorrectly used the1s cleanup wait
while waiting for the disconnect/reconnect milestone. It fails before later
cases. Source and process cleanup still complete; it remains exit1, not a pass.
This is observable fixture/framework-callback behavior, not proof of a physical
network disconnect's timing or a CPU cause.

The scoped correction adds repeated-connect logical sealing and removes the
misapplied one-second **retry/detection** expectation. It does **not** enlarge the
one-second seal-to-public-release predicate or change any framework setting.
Waiting for retry/noncompletion remains under existing source/case ceilings.
The failed attempt is untouched. An initial author-doc patch lookup also failed
twice without writing; corrected targeted status edits changed only author docs.

**Final paired02: aggregate exit0, focused case pass.** Both public routed peers
are retained, endpoint URLs/own document/client/lease identity and close-request
stages/times recorded; source view is paused and no JS request is in flight at
the fault. Actual repeated public connect is observed, so first-party owner seals
the old lease. Browser classifies **same_document_sealed** (same client/document),
not new-document admission or old-lease revival. Page close then yields public
is_deleted=true/zero elements **0.280922s after seal**,0 active handles, owned
cleanup before existing lifetimes and clean process-group release. Framework
retry defaults remain untouched.

Raw routed-pair observation occurs **1,376.527ms after fault_start** in this run,
which demonstrates why1s release cannot be reused as retry SLA. The raw case's
`retry_observed_ms` (~12.914ms) is residual **post-seal classification polling**,
not the whole retry interval; use the fault_start/routed_pair timestamps and
summary.json's retry_route_after_fault_ms for the full observed interval. Neither
number is a qualification/timeout threshold. Fresh-document reload/admission is
a distinct supported classification branch, not exercised in final paired02;
previous reload evidence stays historical. Close API request completion is not
claimed as independent TCP/physical-network timing proof.

**Final pending-root01: aggregate exit0, genuine pending-root case pass.**
The browser executes the held request and reads its own fixture request ID;
server confirms that same request still awaiting. The controller starts the
same5s whole teardown clock **before** asking the tracked owner root to close,
while the browser/socket remains alive. Root seals/cancels first; normal process
shutdown follows C_quiescent. This avoids accepting an already-expired/cancelled
request after ordinary Uvicorn socket shutdown.

Exact root evidence (server monotonic seconds; synthetic request identity):
request start108310.601971604; deadline108310.851965777;
root seal108310.675364836 with matching awaiting request;
settled108310.675671864, outcome **cancelled**. Thus pending at root with176.601ms
remaining and cancellation0.307ms later. Public deletion/zero elements follows
0.266868s after seal; C_quiescent0views/0tasks/0handles/0data refs/0pending is
0.267644s after root. Then C_exit→AH_exited→N_shutdown→server_final, all identity /
ordering predicates satisfied. Full owned teardown1.112s, within unchanged5s.
This is a JS/lifecycle probe, not an ECharts-finished-render acknowledgment.

### F06 independent semantic verdicts

Browser pass flags cannot override unique server/client cleanup evidence.
The aggregate now rejects nonzero or missing quiescent counts,>1s root/per-client
release, missing/duplicate/reordered cleanup, nonfinite/incoherent timestamps,
early on_delete notification without actual completion, pending expired/settled
before root or wrong request, and forged/wrong-child/attempt/epoch final events.
Malformed evidence fails closed. Public connected() repetitions must be sealed.
Pending start/root/settle must share the request/client and root's confirmed
browser-executed ID. C completes before the actual return from existing A/H
lifetimes, not merely a pre-close flag; actual AH_exited is recorded after that
context returns. All raw app/task/loop/log/browser/request/final-stream/process
error channels from earlier cycles remain fatal; unexpected errors never become
an accepted injected fault. Intentionally rejected negative candidates remain
failed, while only correct detection makes their meta-tests pass.

Counts describe owned active view/model/lease/work tasks and public deletion
completion; they are not an assertion that every library/Python-local reference
or framework heap byte is zero. Full memory/churn/all-factory gates remain open.

### F07 lifetime ownership and exact scoped cleanup

New standard-library ownership.py uses Darwin libproc PROC_PIDTBSDINFO=3 /
getsid, matching local SDK sys/proc_info.h (observed ABI136B, header hash in
platform-ownership.json). Identity includes PID, UID, kernel start microseconds,
SID and PGID; process names/arguments are not authority. No install/native build.

Explicit guardian launchers hold session/group leaders alive across worker exit.
Creation records (including worker identity before exec) precede GO; scoped new
session launchers are verified by nonce, creator lifetime and kernel identity.
Server/Node Popen roots use this launcher; Chrome uses the **public Playwright
executablePath** wrapper around its unchanged pinned executable. No private
Playwright/Chrome/NiceGUI patch. The guardian itself never releases voluntarily
until an audited empty worker session and explicit RELEASE. Thus the original
worker can exit and its previously unsampled child reparent to1 without losing
the still-held session's verifiable ownership or reusing its group leader.

Census selects the full held session, not a depth-limited PPID/seen set. Final
remaining checks census current ownership again. Known root/Chrome launch and
release audits are also mandatory semantic evidence: missing/unknown/reused /
unreleased lifetime or forged audit cannot produce clean acceptance. Unknown
creation/identity or unsupported unheld subgroup is failure, not silent adoption.
Signals are only to verified **still-held** owned groups, serialized against
release; no PID-only fallback or name-based kill. After RELEASE no further signal
authority exists, including if that PID/group is later reused. Mock tests assert
missing/reused leader, reused member outside the session, reparenting, released
group and unrelated same-name process cannot authorize unsafe signals/green.

The real OS fixture observes an orphan with PPID1 before its first child census;
that fixture stops cooperatively and its held guardian is reaped. Real focused
browser cases show three verified/released group guardians, clean worker exits
and no remaining owned PID. Escalation remains failure, demonstrated only with
owned lightweight blocked-cleanup fixtures. Existing supervisor reserves the last
1s of the same5s window for kill/reap; a forced4s escalation is never a passing
new product deadline. Missing evidence/guard failure or >5s fails.

This is the controlled disposable-launch model, not proof of a general-purpose
process sandbox or arbitrary future unannounced daemon/session behavior. Any
broader process-launch pattern needs its own ownership proof; no such expansion
or production promotion is authorized here. Guard bootstrap/server RSS is sampled
from the conservative pre-spawn-zero reference, including imports; numeric
sampling is not an instantaneous peak, layer, warm-heap, tail or normal192MiB
active-vs-disabled comparison. Source30s expiry under full framework load, full
memory/adverse-profile/service-persistence qualification and representative-machine
comparison remain unexecuted. All scheduled/emitted source deficits are reported;
short-case sources do not qualify original sustained rates or DOE-93.

### Frozen identity, changes and remaining review

Final **pending-root01 /paired02 /asymmetric02 use identical seven-source hashes**:

- server.py: `54849b05e9dcdaa720685b01ef4387515d7cc0e63596668757d1398db75c3b59`.
- browser.mjs: `ce984f8430509867bfc96c9c40efc6123cdfcbc9121f11512b050e860c8a935e`.
- supervise.py: `c29605a51f4e215ab3515cfc530336c3c95ff92285e40fdf4b25c2e4b98e32e7`.
- policy.py: `fe42f8da3df3ce44fa93809b3e34ebc14c6f7c234efdb256c4942ca958a469f5`.
- fixture.py: `fc180ff94c218f6a05270743f3fa6a12fc3bc5841a14041f5c0d7f075d043bed`.
- guardian.py: `8ee90769b98483297e043a9706d30865a63e736117433e3443613f1a68ab4ca7`.
- ownership.py: `4b834cb7ef7db226d9c35265137a3d37ac19a979175f72452862c3dcb86b0c97`.

Every failed/negative attempt retains its own frozen predecessor sources; no
receipt was rewritten to replace a failure with a green rerun. New test summaries
and final-source provenance are separate from original evidence families.
Changed nonignored paths are only author packet README/PLAN/contract/acceptance /
research plus append-only SOURCE-RECEIPT and this response. Reviewer history is
untouched. Final static/preservation evidence follows below.

Full A01–A18, all flags/repeated factories/100-cycle churn, raw consent/revocation,
command settlement, registry-close-during-send, saturated parser/framework/source
bounds, main-client shared-listener regressions, real Lichtblick schema/layout /
MCAP replay/export/source/marker/order semantics and separately authorized live
acceptance remain open. Neither passing focused software nor UD-03 waives them.

Next actor: existing independent reviewer **Cycle005**, assessing these scoped
F05–F07 corrections and actual frozen evidence. No broader spike, product source
implementation, issue closeout or promotion automatically follows.

Final scoped static/preservation checks **exit0**:8 packet documents /31 local
links /A01–A18, fences/newlines/whitespace, Python AST, Node24 syntax and
`git diff --check`. Exactly7 author documents changed; **685/685 outside files
unchanged**. Both protected artifact families remain byte-identical:
**10,670/10,670** original spike and **365/365** Cycle003 files, zero added paths.
Root environment **10,180/10,180** inventoried files unchanged. Author response /
source-receipt prefixes and reviewer history preserved. All203 frozen per-attempt
source entries match; final positive/negative cases share the same seven hashes.
Reviewer SHA-256
`3e1fcf7590f46dd945d0f27af737bec544f5ee43e70eb2a7bb644cd4d5097db1`;
HEAD `83596cc4629c64ace5816552db2f70bfaa9f9af4`; no staged files/commit/push.
All owned live runtime/fixture workers and guardians have exited/reaped; no surface
or service remains enabled. Final evidence/packet hashes accompany validation.json.
These are scoped author results only; independent Cycle005 and all broader gates
remain. No root application or production/private session was changed.


## 2026-12-10T17:21:56-06:00 — Response to Cycle 005 — DOE-91 scenario-bound offline verdicts and reproducible evidence

**Author disposition: F08/F09 addressed for independent Cycle006 verification;
no reviewer acceptance claimed.** Read Cycle005 at09:08, its09:12:03 addendum,
and the exact **2026-12-10T15:41:36-06:00 — Cycle 005 recheck — same-submission
independent runtime and evidence verification**, plus the reviewed08:29:30 response
to Cycle004. Followed repository instructions and the draft
human-relayed-feature-review-alpha SKILL.md/references/handoffs.md.

### Authority and preserved obligations

The existing user “yes i approve” isolated-spike approval and current human-relayed
F08/F09 correction instruction cover this work. No approval was re-requested or
expanded. The original approval message has no supplied exact timestamp; the prior
transcription receipt remains the provenance, not an invented approval date.
Only policy/tests/docs/generators changed in a NEW ignored
`.artifacts/doe91-cycle005-correction/` family. Runtime sources did not change:
therefore the authorized **offline** branch was used. No new app/browser candidate,
installation, environment change or broader spike was executed.

**UD-01 BOTH NiceGUI AND Lichtblick; UD-02 DOE-92 duties and all false/unvalidated
flags; UD-03 DOE-90 functional acceptance and DOE-93/DOE-87 deferrals; UD-04/DOE-94
unchanged. KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY.**
No timing/resource/rate/quota limit changed. Numbers in generated summaries are
historical synthetic slow-host receipts, NOT fresh performance measurements.
Source30s/case60s/teardown5s, view release1s and draw250ms remain unchanged.

### Per-ID accounting

| ID | Author disposition / evidence boundary |
| --- | --- |
| F01–F04 | Design-resolved by reviewer, preserved; no broader runtime claim. |
| F05 | Reviewer-verified for focused failure/repeated-connect sealing and pending-root only. Runtime source/evidence unchanged. Labels below distinguish requested close, fixture UUID and framework IDs. |
| F06 | Reviewer-verified for scoped cleanup identity/order/count/pending-root predicates; original15 tests and predicates retained unweakened. |
| F07 | Reviewer-verified for controlled held-session ownership only. Original ownership source/tests unchanged; every receipt guardian is now audited independently of required-root aliases. No new OS ownership claim. |
| F08 | **addressed (author).** Correlated fault/route/initial and repeated server connect/seal/rebinding/classification with client, lease, fixture page-load, framework document/tab and attempt/epoch. All six exact reviewer mutations reject. All-seals-absent still rejects. Every guardian audited; actual hashed Chrome-role launch/parent/worker identities bound to owned_browser_pid. Separate executable asymmetric meta-order test retained. |
| F09 | **addressed (author).** Preserved tested `evidence.py`, `scenarios.py`, `counterexamples.py`, `run_checks.py` generate meta, runtime summary, six counterexample results and provenance. Inputs, runtime sources, launch records, raw streams and evaluator/test sources are hashed. Original derived files/failed attempts remain immutable. |

### What the offline aggregate now enforces

`policy.py` preserves existing cleanup predicates, and audits the union of every
receipt guardian and required roots. For the three real modes, `scenarios.py`
requires scenario/launch evidence rather than trusting green browser booleans.
Missing or toggled predicate flags cannot bypass it. `launch_errors` requires the
complete launch-record set, nonce/epoch, identity/worker exit binding, exactly one
server/browser/Chrome role, and Chrome's parent lifetime matching the launched
Node worker. `owned_browser` and receipt PID must agree with the Chrome-role
record, not merely with each other. Hashing those separate original launch files
is part of `evidence.py`'s input provenance.

Paired02 must have both requested peer closures, the second routed pair with the
same client/framework document/tab, first server connect1/unsealed, repeated
connect2/sealed, and an earlier seal of that admitted client's same lease with
`disconnect` or `reconnect_old_document` reason. Server document_bound and final
public deletion must retain the fixture UUID/lease. The actual trace uses
`reconnect_old_document`; this is **close requested on both peers; seal on repeated
connect**. There is no invented server Playwright event or claim that a disconnect
callback was observed. Browser monotonic milliseconds and server monotonic seconds
are ordered separately; they are not naively subtracted or assumed synchronized.

Browser case `document_id` is the fixture-injected **page-load UUID**. Parsed
framework document_id/tab_id are separately exposed in each evaluation's
`framework_routes`. They remain the same across paired02's reconnect. This
focused evaluator qualifies that observed same-document/nonrevival branch only;
fresh-document admission is not newly demonstrated and contradictory classification
rejects. It does not erase either broader design branch or future proving duty.
The12.914ms residual classification poll is not full reconnect latency; historical
fault-to-next-route interval remains1.376527s in its own browser clock.

Pending-root retains the previous actual-awaiting/deadline/cancel-before-quiescent
checks plus browser/client/fixture/request binding. Asymmetric requires the same
fault route/client/lease/request, failed held roundtrip, local failure seal,
view_failure TimeoutError, task_error TimeoutError and later root in that order.
`asymmetric_meta` is distinct from candidate verdict: it requires candidate exit1
with exactly task_error/server_final_errors and the local-seal-before-task_error-
before-root predicate. A meta-pass never converts the timeout candidate to pass.

### Actual checks, exits and preserved failure

All Python commands use the existing isolated Python3.12.12 with
`PYTHONDONTWRITEBYTECODE=1`. No root dependency sync/import or app/DB/recordings
operation is performed. The original12 policy tests include one self-contained
stdlib child process that exits7; it is communicated/reaped by that test. There
is no server, Chrome, OS ownership fixture or production-process census here.

| Command / receipt | Actual result |
| --- | --- |
| `python -m unittest discover -s .artifacts/doe91-cycle005-correction -p 'test_*.py' -v` using isolated interpreter | exit0,36 tests; initial-tests.log retained. |
| Initial `python .artifacts/doe91-cycle005-correction/run_checks.py` before adding required label | exit0,42 tests,0 failures/errors/skips; original final-tests.log and test-results.json retained. |
| Later `run_checks.py --label final` | **exit1**, report FileExistsError because final-tests.log already existed. Exclusive writer preserved it. This is a report-output collision, not a passing command. report-collision-failure.json records it. The enclosing shell subsequently invoked evidence.py and returned0; that enclosing exit does not erase the test-command failure. |
| `python .artifacts/doe91-cycle005-correction/run_checks.py --label verified` | **exit0,43 tests,0 failures/errors/skips**, verified-tests.log / verified-test-results.json. Original12 +15 unchanged,10 scenario tests +6 generator tests. |
| `python .artifacts/doe91-cycle005-correction/evidence.py --output .artifacts/doe91-cycle005-correction/offline01` | exit0 for expected pass/pass/reject + asymmetric meta; all outputs retained. |
| Same generator `--output .artifacts/doe91-cycle005-correction/offline02` | **exit0**; final source-set provenance includes preservation checker; summary byte/data-equivalent to offline01. All three frozen seven-source sets checked equal before generation. |
| `verify_preservation.py` with same isolated interpreter | Scoped AST/Markdown/link/whitespace/history/whole-tree/environment/protected-family checks; actual receipt validation.json. |
| `git diff --check`; `git check-ignore .artifacts/doe91-cycle005-correction/policy.py` | exit0 / exit0. |

Generator tests verify deterministic repeat evaluation; exact input hashes;
complete three-case/meta requirements; actual written meta/summary/provenance
rehashing; preservation on attempted overwrite; changed-output digest detection;
frozen-source mismatch rejection; and rejection of cases/output paths outside the
three-case/new-family scope. Original policy and correction tests are byte-identical
to Cycle004. All generated output paths are exclusive; none replaces historical
receipts. Every historical receipt's per-child event payload is also compared with
its original raw stdout JSONL before evaluation.

Six controls in `offline02/counterexample-detection.json`:

| Counterexample | New result / detection |
| --- | --- |
| Remove all fault/routed-pair events | exit1; missing_routes/route binding/malformed scenario |
| Remove repeated connect; retain cleanup seal relabeled delete_notice | exit1; repeated_connect_required/reconnect_seal_reason/terminal identity |
| Remove every client_connect | exit1; server connect missing/terminal identity/repeat required |
| Hollow paired_close/reconnect_classified evidence with {x:1} | exit1; paired_case_binding/classification_binding |
| Flip classification to fresh_document_admission | exit1; classification_binding |
| Unverify/unrelease Chrome guardian and point owned_browser_pid at server guardian | exit1; incomplete Chrome release/chrome_launch_binding/owned browser binding |

Additional negatives cover missing all seals, fault/client/lease/fixture mismatch,
framework client/document/tab/epoch/pair mismatch, requests without lifecycle
consequences, extra guardians, nonempty release audits, forged launch role/nonce/
identity/parent and a mutually forged browser PID claim. Asymmetric meta negatives
remove/delay the local seal, move root before task error, remove error, change
lease/request or pretend the candidate passed; all are rejected.

| Frozen case | New offline candidate | Separate negative meta |
| --- | --- | --- |
| paired-02 | exit0, no errors | not applicable |
| pending-root-01 | exit0, no errors | not applicable |
| asymmetric-02 | **exit1**, task_error + server_final_errors | **exit0**, local seal before task_error before root verified |

### Exact frozen sources and generated evidence

New policy/test/generator source hashes (only ignored isolated evidence code):

| File under .artifacts/doe91-cycle005-correction/ | SHA-256 |
| --- | --- |
| `counterexamples.py` | `d4768f199f36413dba8c9c4a3e2e1e35c82a790cdf4ccd186c3ff5731cfdb5e6` |
| `evidence.py` | `9a9acdda1d5f63bf45a365e389dacc34a78c58373264c57645fe8a08f8886b8c` |
| `ownership.py` | `4b834cb7ef7db226d9c35265137a3d37ac19a979175f72452862c3dcb86b0c97` |
| `policy.py` | `af0f473bc8a53eb60d918f578ad2449c62391dd7038862c33aff41e0134e9649` |
| `run_checks.py` | `ff68da2df18d37010da04e5f3b0ba2251bf06d0e2994d64c16d6ba79c7b656d6` |
| `scenarios.py` | `af98464f9ec784f83772bc2fe711f435fc3ecc9d32a231255f2953ed26d8bba0` |
| `test_corrections.py` | `2fcb2e0203dd306cb8bef9530e2077c034d37d9eeb561629c2a021407d110716` |
| `test_evidence.py` | `7987215d4530cb2efb53aafed460b56615df1202ae456388d3ccaf22549b6570` |
| `test_policy.py` | `ad0f4642c32ccd5f8916456658f29d0705b0a316dce7b14dff55f20e4e5d9715` |
| `test_scenarios.py` | `4db836077a42e116e12b0061362c5d820a4c90f962f0400e7d76943e6c891040` |
| `verify_preservation.py` | `22d9f0dcd282c6042c49ea2d929525454a7076f08b7e9fea4336c4e0b8992ae5` |

The three historical runtime cases still have this identical seven-source set:

| Frozen runtime source | SHA-256 |
| --- | --- |
| `server.py` | `54849b05e9dcdaa720685b01ef4387515d7cc0e63596668757d1398db75c3b59` |
| `browser.mjs` | `ce984f8430509867bfc96c9c40efc6123cdfcbc9121f11512b050e860c8a935e` |
| `supervise.py` | `c29605a51f4e215ab3515cfc530336c3c95ff92285e40fdf4b25c2e4b98e32e7` |
| `policy.py` | `fe42f8da3df3ce44fa93809b3e34ebc14c6f7c234efdb256c4942ca958a469f5` |
| `fixture.py` | `fc180ff94c218f6a05270743f3fa6a12fc3bc5841a14041f5c0d7f075d043bed` |
| `guardian.py` | `8ee90769b98483297e043a9706d30865a63e736117433e3443613f1a68ab4ca7` |
| `ownership.py` | `4b834cb7ef7db226d9c35265137a3d37ac19a979175f72452862c3dcb86b0c97` |

New offline02 evidence hashes:

| Output | SHA-256 |
| --- | --- |
| `offline02/asymmetric-02-evaluation.json` | `036d5bec33196e0fcbe0f83b3a05126b953e077cee8fc264350d45e9cdc397c3` |
| `offline02/asymmetric-meta-verdict.json` | `31d1ec05b2879dd49cb7c6e91a86d5848a3807315020cb90b9c7795f11581579` |
| `offline02/counterexample-detection.json` | `eccecebd38192528b6ce6dd8be2441f5104033618530d7d47096b9424b4b8f96` |
| `offline02/paired-02-evaluation.json` | `3c6e3b083a60e6c096b22cacdebbf28d192c280c86c93ff194e66b931ffe0d16` |
| `offline02/pending-root-01-evaluation.json` | `4608c7033319c82e3a23a0f7c0fd5c9bf932003c27eaf9573b07e6d5805d2a82` |
| `offline02/provenance.json` | `3f400a3a606a678c68e4888b7b5421d3f84942a9efd6dc15bbde374d81d0aeb9` |
| `offline02/runtime-source-hashes.json` | `025b90c77d869e3e0ce9d250e935485c67fed7cc3022c024065a44791fbd141d` |
| `offline02/summary.json` | `b8a75b8a763ce2eb4cdda4d758e585bb6b2d6b8bcca1aeb16673ec9783d8e0b3` |

The output provenance excludes its own bytes to avoid a self-reference; its hash
is pinned above. It includes all evaluated original receipt/source/launch/raw-stream
inputs, new evaluator/test source hashes and generated output hashes. This code is
an **offline aggregate**, not a silently installed replacement supervisor. No
runtime-source rerun was required or performed under the user's conditional branch.
Any later runtime adoption would need the same explicit launch-record inputs and
reviewed scope; nothing is promoted here.

### Changed paths, preservation and remaining gates

Nonignored changes in this pass: packet README.md, PLAN.md, ACCEPTANCE-MATRIX.md,
and append-only SOURCE-RECEIPT.md / IMPLEMENTER-RESPONSES.md. All new code/evidence
is in the ignored Cycle005 correction family. Reviewer history and the three
unrelated research-intake docs remain unchanged. Baseline:692 workspace files;
only these5 author docs change,687 outside files preserved. Old regular-file
families:10,670 Cycle002 /365 Cycle003 /489 Cycle004 (the latter includes its
final-provenance.json in addition to488 entries recorded inside that manifest).
All original10,180 root-environment entries and author-history prefixes are checked
against their preserved inventories. validation.json records actual comparisons.
HEAD remains83596cc4629c64ace5816552db2f70bfaa9f9af4; no staged files.

F08/F09 await independent Cycle006 disposition. Full A01–A18, repeat factories /
100-cycle churn, shared-listener regressions, full-load30s expiry, instantaneous /
per-layer/steady-state memory, command settlement and raw revocation, actual
Lichtblick schema/layout/client/replay and canonical export/source/marker/order
proving remain open. Required live/physical/firmware/Stage3B/counter/finalization
flags remain unvalidated. Controlled session ownership is not arbitrary escaped-
session/subgroup proof. This pass does not run a full suite, certify capacity,
repair paused visualization/producer/capture, mutate Linear, touch private sessions,
install/upgrade, use agents, commit/push or accept broader DOE-91.

Next actor: independent reviewer Cycle006 for **F08/F09 only**, preserving scoped
F05–F07 verification and all broader gates. No user choice is needed for that review;
no additional spike/product implementation automatically follows it.

Final preservation/static command completed **exit0**:692-file starting inventory,
exactly5 declared author docs changed,687 outside files unchanged;10,670/365/489
protected-family files unchanged with no added paths;10,180 root-environment
entries unchanged; both author append-only prefixes and full reviewer history
preserved. Eight packet docs /33 local links, Python AST, fences/newlines/trailing
whitespace and git diff --check pass. Reviewer SHA-256 remains
`a7569a595f7e1f7135e107cb107cb8665aab3151fb9ccf660e469438cdcfdfd4`.
No staging or HEAD change. validation.json is the actual machine-readable receipt.

## 2026-12-10T21:40:15-06:00 — Response to Cycle 006 — documentation closeout and proposed synthetic compatibility milestone

**Author disposition: documentation closeout completed; accepted offline correction
recorded, no new software verification or broader acceptance claimed.** Read all
packet documents, repository instructions/required docs, current draft workflow
skill0.1.1-alpha and references/handoffs.md. Applied the user's current handoff and
the controlling independent acceptance at **2026-12-10T17:31:58-06:00**, plus
**2026-12-10T17:52:05-06:00 — Cycle006 addendum — preserve prior independent
acceptance and documentation-only closeout**. The supplementary17:49 same-chat
recheck does not supersede that acceptance or require another confirmation.

### Practical progress and per-ID accounting

The correction loop is complete. This pass updates documentation and proposes
the next visible milestone; it delivers no integrated usable page, controls or
replay workflow. Existing evidence concerns isolated prototype startup/cleanup
and offline checking. Source-only app assembly inspection confirms no integrated
DOE-91 consumer family; no production page or currently running URL was checked.
The proposed next outcome is both a real NiceGUI waveform and actual local
Lichtblick showing the same meaningful synthetic telemetry, still isolated.

| IDs | Author accounting / preserved reviewer disposition |
| --- | --- |
| F01–F04 | addressed for documentation accounting; reviewer design resolutions preserved, no runtime gate promoted |
| F05–F07 | addressed for documentation accounting; independently verified focused lifecycle/verdict/held-session scope preserved |
| F08/F09 | addressed for documentation closeout; already resolved/accepted by independent17:31:58 Cycle006 and controlling17:52:05 addendum, not closed anew by this author |
| A01–A18 | all full gates remain open; partial historical evidence is retained, not promoted to full feature acceptance |

Historical independent evidence remains43 tests passing and seven outputs
reproduced byte-identically; frozen paired/pending-root pass and asymmetric is
still a rejected timeout candidate with passing negative meta. No checks from
that accepted correction were rerun. Failed prior candidates/report collision
remain visible. No regression or new correction request is asserted.

### Exact changes and proposal boundary

Only five author packet docs changed: README.md, PLAN.md, ACCEPTANCE-MATRIX.md,
append-only SOURCE-RECEIPT.md and this append. Reviewer log, contract/research,
predecessor history, all artifacts, updated workflow skill, unrelated research
intake, root application/tests/manifests/locks/current environments and private
sessions remain protected. No new repo file/artifact family is created.

PLAN's **Proposed next milestone — both surfaces show known synthetic telemetry**
contains prospective `.artifacts/doe91-synthetic-compatibility/` modules/cases,
frozen57-wheel lock and exact asset/source/browser pins, real ECharts applied-value
evidence and actual Foxglove/Lichtblick Plot/Messages/Gauge/State Transitions /
layout reopen, matching known synthetic values, source-freeze negative, concurrent
clients, scoped lifecycle and fail-closed evidence adaptation. All storage roots
are disposable and explicit; no hardware/acquisition/capture commands, private
data, new DSP, MCAP converter or promotion. Existing caps/stop rules remain.

This is a reviewed-scope proposal awaiting user direction, **not execution** and
not completion of remaining compatibility qualification. Existing isolated-spike
approval persists and is not re-requested. Broader delivery remains unapproved.
The other AI may assess this proposal as documentation when the human relays it;
no new corrective review is required merely to acknowledge accepted F08/F09.

### Actual checks and preservation limits

Allowed checks only: stdlib file/hash inventories, Markdown local links/anchors,
fences/newlines/whitespace, all acceptance IDs/rows and read-only Git status/HEAD/
index/diff checks. No app import or preserved test/evaluator script executed.
Pre-receipt check **exit0**:8 docs,36 links/anchors,36 acceptance rows (18 original
+18 additions);692-file baseline, exactly3 status docs changed/689 outside files
unchanged, both author prefixes/reviewer unchanged; git diff --check0.

Named protected-family/current-env entries unchanged with no additions:
**10,730 /365 /489 /36 /30 /12,109**, respectively Cycle002/003/004/005,
Cycle006 reviewer and root .venv. Inventories include current caches/symlink
identities; no claim that these equal older10,670/10,180 regular-file inventories.
Full final comparison permits exactly the5 named docs, checks both old author
prefixes and complete reviewer bytes, and preserves research/skill concurrent work
as found at this turn's start. Actual post-append result follows below.

Evidence outside repo:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-doe91-doc-closeout-dvc5wcle/`.
No new failed check, runtime attempt, installation, production query/change,
hardware/private replay, private storage read, Linear mutation, agent, staging,
commit or push. Docs do not trigger backend reload. HEAD/index unchanged.

UD-01 BOTH surfaces; UD-02 DOE-92 physical/live/firmware/concessions and false
flags; UD-03 DOE-90 functional acceptance with DOE-93/87 deferrals; UD-04/DOE-94
all persist. **KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY**;
every timing/resource limit stays unchanged, with no new performance measurement.

### Work left, next actor and instruction to the counterpart

1. **User direction / then implementer and separate reviewer:** assess the
   concrete six-case synthetic compatibility proposal before dependent execution.
   A passing demonstration remains isolated and cannot close full A02/A05/A08/A09/A15.
2. **Later bounded compatibility qualification:** framework/parser/HTTP queues,
   public bounds, shared-listener regressions, full source expiry, repeated
   factories, four-client/fifth-rejection profile and100-cycle churn.
3. **Later reviewed product implementation:** complete projection/states, lazy
   default-off app integration for BOTH surfaces, flags, controls/ACKs, raw
   consent/revocation/privacy and full layout/preferences behavior.
4. **Later export and acceptance:** canonical capture/report/marker/source/time
   binding, ordered bounded CSV/MCAP, independent reader and real client replay;
   nominal persistence parity, memory/load and original quality/build/browser checks.
5. **Separately authorized live/final work:** available-MS-03 A17, unchanged
   DOE-92/N13/N14/N17/Stage3B/counter/finalization duties; A18 operator/capability
   docs/independent closeout, DOE-93/87 qualifications and DOE-94 fixed-limit audit /
   representative hardware. Linear closure/commits/pushes need later authorization.

Counterpart: continue reporting concrete work left at the end of every substantive
response, naming next actor/authority and instructing the following AI to do the
same. Before any prompt snippet, explain usable-now state, actual progress and
remaining outcome in plain language. Preserve accepted findings without repeat
correction/reconfirmation; do not turn a documentation handoff into execution.

Final closeout verification at **2026-12-10T21:42:22-06:00: exit0**. Exactly5
author docs changed; **687/687 outside files unchanged**;8 packet docs /37 local
links and anchors /36 acceptance rows, fences/newlines/whitespace and git diff
--check0. All protected-family/environment inventories unchanged with no added
paths; reviewer bytes, both author-history prefixes and HEAD/index unchanged.
validation.json retains the result; final-validation.json confirms preservation
after these result lines. Remaining work and next actor are unchanged from the
list above; carry that list and this reporting instruction into the next handoff.


## 2026-12-10T23:47:10-06:00 — User direction response — practical workstreams, people attribution and HVH-02 automation research

**Author status: requested Markdown roadmap/research intake completed; no new
application feature or unattended runtime is claimed.** Applied latest user
instructions, human-relayed-feature-review-alpha workflow and design-to-known-
future guidance. The user agreed to pinned versions, BOTH interfaces, stage order
and AI recommendations/implementation; requested expanded tables, ideas and rough
progress; selected simple high-trust people attribution; named HVH-02 and asked
about hands-free orchestration. Subsequent user reply adds Windows Server2025,
64 GB RAM,RTX5090,fast storage and value-driven database/RAG/vector exploration.
Exact original message timestamps were not supplied; this is the receipt time.

### Practical progress and authority

The latest direction supersedes waiting for direction on the already-reviewed
C01–C06 isolated milestone. Existing approval and fixed limits persist. This turn's
concrete requested work is documentation/research: no application/test coding,
new spike/browser/load/agent execution, hardware/private replay, installation,
production/environment change, model job, migration, Linear mutation, commit or
push is performed. Next implementer can proceed with the directed reviewed
synthetic slice. New person-binding/schema/UI work requires its additive design
review; a proposed Windows/Hermes/database experiment is not automatically an
installed capability or permission to alter services. No approval of completed
corrections is re-requested.

Usable state remains unchanged: no integrated new NiceGUI/Lichtblick page.
Progress is a practical roadmap and concrete ideas/decisions that guide future
implementation. F01–F04 design resolutions, F05–F07 focused verification and
F08/F09 accepted offline correction remain intact. All full A01–A18 remain open;
no correction rerun or new acceptance cycle was manufactured.

### Delivered files and decisions

Seven new Markdown files, all linked from README and CONTINUATION-HANDOFF:

| File | Concrete content / completed documentation work |
| --- | --- |
| WORKSTREAMS-AND-PROGRESS.md | Six stages expanded into38 independently trackable core subitems, recommendation/app ideas, finished work/evidence, rough phase and work left |
| FOCUSED-PROTOTYPE-TO-PRODUCT.md | Ten prototype entries with several concise app ideas each, recommended product direction and evidence gaps |
| TELEMETRY-FOUNDATION-OPPORTUNITIES.md | Thirteen foundation/source/storage/search entries separating accepted capabilities from new UI/experimental ideas |
| PEOPLE-AND-RECORDING-ATTRIBUTION.md | Eight proposed identity tasks: dropdown/Add person, stable ID, recording-time binding, history/filter/export and explicit legacy/correction behavior; no accounts/RBAC design |
| WINDOWS-AND-AUTOMATED-REVIEW.md | User target specs; workload-specific speed expectations; Mac/WSL/Windows supervision seam; local installed-source inventory; six-row Hermes/target pilot tracker and primary sources |
| EXPERIMENTS-DATABASES-AND-SEARCH.md | SQLite now, keyword-search baseline, PostgreSQL/pgvector/RAG value triggers; six experiment rows with app ideas and measurable finish conditions |
| CONTINUATION-HANDOFF.md | Copyable next-AI prompt and mandatory table/reporting discipline, current scope, acceptance preservation and next work |

Updated README/PLAN with UD-05–09 and navigation/authority; ACCEPTANCE-MATRIX
current status without altering its36 original/addition rows; consumer contract
with a clearly proposed person-attribution addendum (no schema change); RESEARCH
with current platform/harness/database findings; append-only SOURCE-RECEIPT and
this response. Preexisting TABLE_EXPLANATION.md, reviewer history, workflow skill,
research intake and accepted source changes are preserved.

Rough progress is a meaningful phase or implemented/verified criterion count with
known denominator, not a percentage from cycles. Every AI must split multi-part
tasks, recommend a concrete default, update affected finished/evidence/progress/
work-left cells after each pass, and explain what can actually be used before a
handoff. New ideas remain proposed until implemented and supported by evidence.
The user is asked for real workflow feedback or missing host/device information,
not for unfamiliar SDK/schema choices.

### First answers: HVH-02 and largely hands-free pairing

More powerful hardware plausibly improves local tests/browser contention and
resource trials; CPU model and same-source measurements are needed for a speed
factor. Cloud inference/provider limits do not speed up merely from changing
editors. RTX5090 is most relevant to later locally executed models/embeddings,
not a guarantee of faster ordinary code review. No Windows host was contacted.
Microsoft documents WSL installation on Server2025; WSL/Linux tests, native
Windows client and Mac/device outcomes must remain distinct. Current Darwin
ownership/supervision is a real portability seam, not a path rename or waived gate.

Read-only command/source inventory found Hermes, Codex CLI, Claude Code, Gemini
CLI, Antigravity launcher, Aider and Cursor on the current Mac. Hermes entry/source
revision **bf0203a794a07aac3ff764972ab9087baa4e4f4e** contains fresh-context
subagent/worktree machinery. Configuration/model routing/auth/budget/target
installation/restart behavior remain unverified. Bootstrap may perform closure
repair, so no CLI runtime/version/help was executed. No auth/config secrets read.
The recommendation is a bounded installed-Hermes controller/writer/fresh-reviewer
pilot with exact dirty-tree snapshots, finite rounds/budget and interruption tests;
not a claim of an already working unattended loop. Cursor can remain the editor.
The manual workflow remains active until an evaluated integration replaces it.

Firecrawl search, primary Hermes/Microsoft/SQLite/pgvector pages and Context7
were used for capability research. Current upstream docs are not installed-version
proof; background durability descriptions differ, so the future pilot must verify
its actual guarantee. No newer application dependency was selected or installed.
An optional search-feedback request returned400 invalid body; one tool-script
syntax mistake and one failed documentation patch anchor were corrected before
successful writes. Neither was an app failure; no runtime attempt was made and
no failed historical evidence was rewritten.

### People and experiments

User requirement is high-trust ownership labeling, not a security/login system.
Recommend stable internal person ID plus editable display name, explicit session
binding, visible selected person, no silent changes to an open recording and
Unassigned for unknown legacy data. Current Capture model has no person field;
this receipt does not change its schema or infer a deployed migration. Old signal
files, source/report IDs and marker histories remain intact. Existing deliberate
raw-debug/device behaviors remain data integrity contracts, not a new permissions UI.

SQLite is already a real database and remains recommended initially. If keyword
search over public notes is useful, compare semantic retrieval against it; consider
PostgreSQL+pgvector when a measured shared-use/retrieval need justifies the service.
RAG retrieves sources then generates cited text; it is not raw-EEG interpretation.
Experiments need bounded corpus/quality/latency/cost criteria and source/person
bindings; no model calls, private corpus indexing or database service occur here.

### Checks and preservation

Pre-receipt stdlib static checks **exit0**:16 Markdown packet docs,74 local links /
anchors, table column consistency, fences/newlines/whitespace and36 A01–A18 rows
unchanged. Baseline693 files includes preexisting TABLE_EXPLANATION. Exactly five
existing docs changed before receipts and seven new files were added. Final
comparison permits seven existing author docs including both append-only receipts,
requires all686 other original files unchanged, all history prefixes/reviewer
bytes unchanged and no outside-packet additions. Actual final receipt follows.

No old artifact family, root environment or live/private session was written or
executed; no full old-artifact qualification is claimed from a docs-only pass.
HEAD/index remain as found. Evidence outside repo:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-roadmap-intake-nms0bvk9/` (baseline, research receipt and static/preservation results).
No hardware/remote session, service/model/agent job, dependency install or Git
staging/commit/push was performed.

UD-01–04/DOE-94 remain; UD-05–09 capture newest choices without inventing approval
message times. KNOWN SLOW LAB HOST, NOT REPRESENTATIVE OF TYPICAL CPU CAPACITY;
all fixed limits remain. HVH-02 specs are explicitly user-reported.

### Work left, next actor and continuation

Next implementer: directed C01–C06 within the reviewed isolated boundary; update
main ledger and actual evidence after each subtask, with separate review of new
results. Design author/reviewer: additive simple person binding before schema/UI
coding, plus concrete target/harness pilot before migration/orchestration.
Then compatibility/resource qualification, full product integration/controls/data
handling, export/replay, software acceptance and separately authorized live work.
Database/search experiments remain value-driven tracked options rather than
prerequisites. Keep every full A01–A18 gate open until real acceptance evidence.

Following AI must read CONTINUATION-HANDOFF.md, explain usable state, actual
progress and remaining work before prompt snippets, end reports with work left /
next actor/authority, and instruct its successor to continue the same discipline.
Do not expect the user to fill technical blanks; recommend and evaluate concrete
choices. This author receipt is not independent review of the new people design
or unattended-harness proposal.

Final documentation verification **exit0**:16 packet docs /74 local links and
anchors /consistent table columns /38 unique core ledger tasks /all36 acceptance
rows preserved. Exactly7 declared existing author docs changed and7 new docs
added; **686/686 other original files unchanged**. Complete reviewer bytes and
both author-history prefixes preserved. HEAD/index unchanged; git diff --check0.
No runtime, application/schema, environment, host or agent change is claimed.
Actual validation.json and final file hashes are in the outside-repo receipt folder.


## 2026-12-11T00:08:58-06:00 — User direction response — selected Hermes native Windows harness and implementation handoff

### Usable state and authority

No integrated DOE-91 page or running Windows harness is delivered by this
documentation pass. The concrete progress is a settled harness choice, a required
native Windows readiness checklist and a complete implementation prompt. User
direction specifies SSH/Cursor access, Hermes on HVH-02 and deferred model choice;
the user pre-approved locking a harness if agent handoff is a designed feature.
That condition is verified from primary docs and pinned native source; **Hermes
is selected**. The original message timestamp was not provided; this heading is
the author receipt time, not an invented approval timestamp. No repeat selection
approval is required. No target access, installation or model-backed pilot ran.

### Decision and delivered documents

- UD-10/11 record the new native Windows target and conditional selection authority.
  Recommend native Hermes Kanban review/change-routing; retain the requested
  Hermes delegation option. Interpret “Aer” provisionally as Aider, second
  candidate, without blocking Hermes or requiring an Aider installation.
- New HARNESS-DECISION.md distinguishes designed capability, version-specific
  source proof, required independent-review policy and unexecuted target checks.
- New WINDOWS-READINESS-CHECKLIST.md tracks W01–W10 and R01–R08. Darwin-specific
  process ownership is a required blocker to resolve, with actual native Windows
  descendant/Chrome identity, negative cleanup and metric/deadline evidence.
- New HERMES-WINDOWS-IMPLEMENTATION-PROMPT.md gives another AI staged native
  setup/configuration, snapshot/policy checks, model-pending refusal and a later
  automatic writer → reviewer rejection → correction → fresh-review pilot.
  SSH is operator access; Hermes uses its local Windows terminal backend.
- Existing author docs changed: README.md, PLAN.md, WORKSTREAMS-AND-PROGRESS.md,
  WINDOWS-AND-AUTOMATED-REVIEW.md, CONTINUATION-HANDOFF.md, ACCEPTANCE-MATRIX.md,
  RESEARCH.md; SOURCE-RECEIPT.md and this file receive append-only entries.
  New top-priority harness setup precedes the directed synthetic milestone.

### Evidence, failures and limitations

Primary sources: Hermes delegation/Kanban/native-Windows docs, Aider official
architect/editor and scripting docs, Microsoft OpenSSH and Job Objects docs.
Pinned public source candidate **a5b0384e34329858960853aeb510ac774006f449** contains
registered kanban_request_review/kanban_request_changes handlers; source and
upstream tests were inspected, not executed. Mac source remains separately pinned
to bf0203a794a07aac3ff764972ab9087baa4e4f4e; newer online APIs do not prove the
older installation supports them. Do not upgrade/repair that Mac instance.

Initial guessed upstream paths returned404 after upstream file reorganization;
the nontruncated Git tree identified tools/kanban_tools.py and actual test/docs
paths. Failed URL attempts remain in the outside-repo source receipt. Cursor
remote-editor capability and native Windows Server 2025 runtime support are not
proved by SSH availability or Windows10/11 instructions. Actual host CPU/tools/
access are unqueried. Board transitions alone do not enforce independent review;
the implementation must reject writer self-completion and stale/foreign snapshots.
No private configuration, credential value or biosignal data was collected.

Source captures, baseline and validation receipts reside outside the repository:
`/var/folders/0v/b4p82pks5mjcgxsqq8rqw7f80000gn/T/museboard-hermes-decision-bmq0cxr3/`.
SOURCE-RECEIPT contains a durable source hash and exact pinned links are in the
decision document. Static/preservation results are appended below after checks.

### Remaining work and next actor

Next actor: the AI receiving HERMES-WINDOWS-IMPLEMENTATION-PROMPT.md. Authority:
implement the selected isolated native Windows harness and required readiness
work; perform useful setup/static checks first, with model routes explicitly
unset. Live model-backed dispatch waits for the later model/provider/budget
choice; no silent paid/default inheritance. Preserve the manual workflow until
automatic pilot evidence establishes its replacement. Full MuseBoard integration
and A01–A18 acceptance are not granted by harness success. Keep UD-01–11, accepted
F01–F09 scopes, DOE-92 duties/false flags, DOE-90 acceptance/DOE-93/87 deferrals and
DOE-94 unchanged limits/slow-lab-host caveat.

Following AI must explain usable state, actual progress, remaining work and any
real user decision before prompt snippets; end with concrete work left, next actor
and authority, and instruct its successor to continue the same discipline.
No application/environment changes, runtime/browser/load checks, installs, remote
host connections, agents/inference, hardware/private replay, Linear mutation,
staging, commits or pushes occurred in this authoring pass.

Final scoped documentation checks **exit0**:19 packet Markdown documents,102 local
links/anchors,82 consistent tables,38 unique core ledger tasks and36 acceptance
rows. Exactly9 declared existing author docs changed and3 new docs added;
**691/691 other original files unchanged**. Reviewer file bytes, both author-history
prefixes, HEAD/index preserved; git diff --check0. No runtime result is implied.


## 2026-12-12T22:27:12-06:00 — User direction response — restartable Hermes and Mac two-agent workflow

User requests a concise durable restart point, explicit work division, continued
suitable Mac work, and reciprocal easy-copy worker/reviewer prompts. Added
START-HERE.md and linked it at the top of README.md and CONTINUATION-HANDOFF.md.
It records selected-but-unverified Hermes status, Windows/Mac ownership, TODOs,
receipt-based resume and exact-task dispatch, and two separate role bootstraps
requiring filled return prompts. No runtime, agent launch, remote access, model
call, installation, application change, commit or push occurs in this pass.
Existing approvals/accepted slices and open full gates persist; no new product
implementation authority is inferred. Next actor: a new reviewer/coordinator
conversation recovering current receipts and dispatching one authorized task,
using manual relay until automatic Hermes routing is actually verified.
Following AIs must maintain progress/next actor/authority and explain usable state
before their final copyable prompt.

Verification: scoped Markdown links/fences/whitespace and preservation checks,
plus git diff --check, exit0. Reviewer history and all other pre-existing packet
documents unchanged; existing author response prefix preserved.
