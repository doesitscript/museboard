# DOE-91 dependency and compatibility research — design snapshot

The research below records the initial design passes. Subsequent isolated-spike
approval,57-wheel provisioning and limited client observations are in
IMPLEMENTER-RESPONSES.md. Cycle003 rejected that runtime candidate and requests
F05–F07 scoped harness/lifecycle corrections; dependencies remain pinned and
unchanged. No broader implementation or queue/client acceptance follows.
UD-04/DOE-94: known slow lab host, NOT representative of typical CPU capacity;
retain the caveat and unchanged limits in all timing/resource receipts.

Date: **2026-12-10**. Read-only primary-source and Context7 research; no dependency
installation, application/client execution or private replay. Proposed pins below
are review candidates, **not** proof that the full dependency graph or client runs.
Local evidence: `.artifacts/doe91-design/{upstream-metadata,upstream-sources,
upstream-detail,client-layout-sources,installed}.json` and MCAP writer source
inspection. Static failures (404 wiki/guessed MCAP source URL) are preserved;
successful pinned source/package inspection replaces them explicitly below.

## Current checkout and platform

Inspected root manifests/lock-owned installed metadata using
`uv run --no-sync python` and `importlib.metadata`, plus `sw_vers`:
Python **3.12.12**, Intel macOS **12.7.6**, FastAPI **0.165.0**, Starlette **1.10.0**,
Uvicorn **0.54.0**, websockets **17.4**, Pydantic **2.14.4**. Node is pinned to
**24.21.0** for repo checks. NiceGUI, both Foxglove Python libraries and MCAP are
**not installed**. No Lichtblick/Foxglove application was found by the targeted
Applications-name check (exit 1 is no matching name, not an install failure).

Installed Playwright browser bundle metadata identifies Chrome for Testing
**149.0.7827.55**, minimum macOS **12.0**. It was not launched for this research.
This establishes a plausible web-client target; it does not verify Lichtblick's
JavaScript/WebGL/worker/CSP behavior on it. Default browser choice/physical GPU
acceptance is still an implementation/live gate.

## Candidate pins, maintenance, licenses and disposition

| Component | Retrieved primary evidence / exact pin | Decision and limits |
| --- | --- | --- |
| NiceGUI | [PyPI 4.1.0](https://pypi.org/project/nicegui/4.1.0/), MIT; [release](https://github.com/zauberzeug/nicegui/releases/tag/v4.1.0), 2026-11-24; source **8efe5e4bee83740f78be39782c5b11fac952c5d2**. Python >=3.11,<4, py3-none-any wheel. | Propose optional `nicegui==4.1.0`, browser mode only, ECharts and community widgets. No native/air/cloud extras or enterprise grid features. Wheel SHA-256 `b5393ec3f7a104fb304b6766f919420f8b2325f06ebf54f60f078c565f29fb63`. |
| Historical foxglove-websocket | [PyPI 0.1.4](https://pypi.org/project/foxglove-websocket/0.1.4/), MIT, last package upload 2025-07-14; [upstream README](https://github.com/foxglove/ws-protocol/tree/f3b4135ad9aee77d97717af3ee849b48e2ede000) explicitly deprecated; repository archived. | **Do not install/use as server dependency.** Old “120-line bridge” proposal is superseded, not a license/maintenance endorsement. |
| Maintained Foxglove SDK | [PyPI 0.32.2](https://pypi.org/project/foxglove-sdk/0.32.2/), MIT, uploaded 2026-12-09; [source sdk/v0.32.2](https://github.com/foxglove/foxglove-sdk/tree/7e1a680312da33e5d706c8cfcd655c3a8f40b380), active nonarchived repo. Wheel cp310-abi3-macosx_10_12_x86_64; requires Python >=3.10. | Compatible wheel metadata exists for this interpreter/architecture. Not selected: separate multithread Tokio runtime and internal transport ownership do not prove required same-loop/client byte bounds. No direct hub calls or hidden marshaling queue may be introduced to use it. |
| Foxglove v1 wire reference | [Pinned protocol specification](https://github.com/foxglove/ws-protocol/blob/f3b4135ad9aee77d97717af3ee849b48e2ede000/docs/spec.md), MIT repository. | Propose small first-party ASGI implementation of a **documented read-only subset**, not copying/forking archived server code. Current Lichtblick's own parser independently supports that protocol and JSON schemas. More maintenance/conformance testing belongs to MuseBoard; not “zero code.” |
| Lichtblick | [v1.31.0 release](https://github.com/lichtblick-suite/lichtblick/releases/tag/v1.31.0), 2026-11-16, source **a6c0f86d7e050132df0f0b3717ad5f3ea917bafb**, [MPL-2.0 license](https://github.com/lichtblick-suite/lichtblick/blob/a6c0f86d7e050132df0f0b3717ad5f3ea917bafb/LICENSE). Release includes universal DMG and `lichtblick-web.tar.gz`. | Pin client version for review. **Web build first**, hosted locally, no cloud client. Shared layout authored for this version; actual importer/panel paths must be verified. No source copy of the client or redistribution of a modified build is proposed. Release web asset digest `53e82b04c887cba89e6cb382128943929c13eedce5e80578f4a11c98cb5610df` (40,752,745 B) is recorded from GitHub metadata; bytes have not been downloaded/verified. |
| MCAP | [PyPI 1.7.0](https://pypi.org/project/mcap/1.7.0/), Python >=3.7, py3-none-any wheel; [upstream MIT license](https://github.com/foxglove/mcap/blob/main/LICENSE). | Propose optional `mcap==1.7.0` for offline conversion. Wheel SHA-256 **472c93a96511a24342b1b6c70fe3021a555de27c1d91ecfd3c6a2e2fb9ba37b3** verified before inspecting its writer source in-memory; package was not installed/imported. lz4/zstandard dependency compatibility still needs validation even when writer compression is NONE. |

### Prominent legacy caution for the future entry point

The old bridge library is deprecated and archived. Referencing its public protocol
specification is different from adopting its implementation. The future bridge
module must carry a multiline caution naming that status, the pinned protocol
revision, current-client conformance tests, and disable/remove path. No unsupported
library is silently retained as an active runtime dependency.

### NiceGUI API and dependency findings

Context7 `/zauberzeug/nicegui` confirms `ui.run_with`, per-client lifecycle,
async timers and a shared asyncio loop. Its default documentation follows main
and mentions newer APIs: **use pinned 4.1.0 source as authority**, not an unpinned
snippet as version proof. [Pinned run_with](https://github.com/zauberzeug/nicegui/blob/8efe5e4bee83740f78be39782c5b11fac952c5d2/nicegui/ui_run_with.py)
contains mount_path, reconnect_timeout and message_history_length, and composes
NiceGUI + preexisting app lifespan. [Pinned outbox](https://github.com/zauberzeug/nicegui/blob/8efe5e4bee83740f78be39782c5b11fac952c5d2/nicegui/outbox.py)
bounds replay-history count, **not all transport bytes**. This is why the design
requires one draw-ack in flight, history off, timeouts and a transport-queue spike.

[4.1.0 pyproject](https://github.com/zauberzeug/nicegui/blob/8efe5e4bee83740f78be39782c5b11fac952c5d2/pyproject.toml)
and PyPI require FastAPI >=0.143.1, Starlette >=1.3.1, Python >=3.11; current direct
versions meet these lower bounds. It also introduces aiohttp, socket.io,
orjson, httpx2 and Uvicorn standard extras. Direct bounds are **not a resolver or
native-wheel smoke test**. Before approving installation, resolve a temporary
candidate lock against current root constraints, enumerate Python3.12/Intel
macOS12 wheels and license/asset dependencies, and present changes for the reviewed
implementation slice. Do not upgrade the existing environment to “see if it works”
in a design pass. Optional imports must remain lazy; tests must cover repeated app
instances because NiceGUI uses module-global state. A mounted page must not bind
its own listener, start another Uvicorn worker or override service lifecycle.

### Bridge comparison and strict loop boundary

Context7 `/foxglove/foxglove-sdk` supplies current logging/server examples, but
these are not evidence of loop affinity or hard per-client queue bounds. The
[pinned SDK runtime](https://github.com/foxglove/foxglove-sdk/blob/7e1a680312da33e5d706c8cfcd655c3a8f40b380/rust/foxglove/src/runtime.rs)
constructs `tokio::runtime::Builder::new_multi_thread()` when no Tokio handle
exists. The SDK could only be reconsidered with an explicitly reviewed boundary
and exact buffering proof; no thread calls the loop-only hub. A first-party ASGI
route avoids that extra runtime, dependency and hidden bridge-to-hub queue, while
accepting responsibility for protocol parsing, caps and actual-client tests.

The existing [workbench bridge seam](../../../backend/visualization/workbench_bridge.py)
accepts `StreamEnvelope`, a signal-only union. The hub contract already explains
its lossiness for raw telemetry. Reuse descriptor/registry/close semantics with a
new typed telemetry ingress, **not** an unsafe cast, a union expansion in paused
visualization, or a second event-bus/hardware owner. Reviewer must evaluate this
specific interface design; it is a proposal, not a proven integration.

### Client macOS, schemas, layouts and MCAP findings

[Lichtblick pinned package.json](https://github.com/lichtblick-suite/lichtblick/blob/a6c0f86d7e050132df0f0b3717ad5f3ea917bafb/package.json)
pins Electron **45.2.3**. [Electron 45.2.3 breaking changes](https://github.com/electron/electron/blob/v45.2.3/docs/breaking-changes.md#removed-macos-12-support)
state Electron 44+ requires **macOS13**, so the current universal desktop DMG is
**not supported on macOS12.7.6**. Do not equate x86_64 packaging with OS support.
Recommend local web build v1.31.0 as the initial target; actual web compatibility
is still unverified. No OS upgrade, old-client fallback or client download was
performed. An incompatible web runtime must return to review, not silently narrow
Track 3 to NiceGUI.

[Pinned FoxgloveWebSocketPlayer](https://github.com/lichtblick-suite/lichtblick/blob/a6c0f86d7e050132df0f0b3717ad5f3ea917bafb/packages/suite-base/src/players/FoxgloveWebSocketPlayer/index.ts)
accepts `foxglove.websocket.v1` (also offers the SDK protocol), handles
json/jsonschema, and resets session state on changed serverInfo.sessionId. This
supports the proposed standard JSON bridge design; it does not certify a live
connection, plotted values, gating or cleanup. [Pinned layout import test](https://github.com/lichtblick-suite/lichtblick/blob/a6c0f86d7e050132df0f0b3717ad5f3ea917bafb/e2e/tests/desktop/layout/import-layout.spec.ts)
and [fixture](https://github.com/lichtblick-suite/lichtblick/blob/a6c0f86d7e050132df0f0b3717ad5f3ea917bafb/e2e/fixtures/assets/imported-layout.json)
show real layout shape/testing; do not copy its 3D demo or claim desktop tests
prove the web client. [MCAP local data-source factory](https://github.com/lichtblick-suite/lichtblick/blob/a6c0f86d7e050132df0f0b3717ad5f3ea917bafb/packages/suite-base/src/dataSources/McapLocalDataSourceFactory.ts)
shows a local MCAP path. Actual generated files must still be opened, sought and
compared in the pinned web client. Live WS viewing is not evidence of client-side
recording; the design instead converts existing stopped private NDJSON recordings.

The inspected MCAP 1.7.0 writer exposes Writer/start/register_schema/
register_channel/add_message/finish and retains chunk indices. A 1 MiB chunk does
not alone bound memory over an infinite file: the proposed 512 MiB output cap
bounds index count and a maximum-size worker RSS test is required. Input is
streamed/merged, reports are separately bounded; compression NONE does not remove
package dependency requirements. MIT provenance remains explicit.

Context7 `/lichtblick-suite/lichtblick` returned panel/message examples and did
not establish native compatibility, browser MCAP replay or recording. Two wiki
raw URLs returned 404, as did a guessed versioned MCAP source path. Evidence uses
pinned GitHub source and hash-verified PyPI writer instead; those failed fetches
remain in upstream-detail.json. No tests or failures were hidden by that fallback.

## Proposed decisions and unresolved gates

| ID | Recommendation for review | What is unresolved / next bounded check |
| --- | --- | --- |
| D01 | NiceGUI 4.1.0 and local Lichtblick 1.31.0 **web** build | Temporary full dependency resolution/native-wheel inventory; real web startup/network/privacy/browser capability. No installation authorized now. |
| D02 | First-party same-loop Foxglove v1 adapter, no archived library / SDK runtime | Independent review of wire subset, typed registry seam and bounded actual-client behavior. Reject unsupported messages; no quiet protocol shortcut. |
| D03 | One acknowledged NiceGUI data update in flight, history off | Prove actual Socket.IO/Engine.IO byte/RSS bounds and cleanup under a suspended browser. If public hooks cannot enforce them, revise design before broad implementation. |
| D04 | Existing recordings → optional offline MCAP; no second live recorder | Real client replay/seek/layout import, maximum-size memory/cap failure and exact clock/marker/derived semantics. This includes MCAP in proposed implementation scope; it is not an accepted installed feature. |
| D05 | Consumer-only structural raw/0x88-tail inspector | Review safe bounded framing adaptation without source decoder mutation or new meaning/validation claims. Unknown/truncated boundaries remain unknown. |

No new track/user choice is needed to submit this packet. These recommendations
are review targets; design readiness and later concrete implementation approval
are still required. Prometheus/Grafana/Marimo and LSL remain deferred/reference
only, and the broader battery header redesign remains separate.

## Cycle 001 focused source research — F01–F04 refinement

This section refines the initial proposal; all runtime compatibility/client/queue
properties remain **unexecuted**. No new version selection or installation.

- Re-read pinned [NiceGUI run_with](https://github.com/zauberzeug/nicegui/blob/8efe5e4bee83740f78be39782c5b11fac952c5d2/nicegui/ui_run_with.py): its wrapper is `async with _lifespan(app), main_app_lifespan(app)`. Contract §1.1 now installs a first-party root **inside** that wrapper, after existing A/H/V enter, and awaits cleanup before V/H exit. Framework startup-before-hub is allowed; first-party timers-before-hub are not. Current [app assembly](../../../backend/app.py) and [registry](../../../backend/visualization/workbench_bridge.py) are unchanged; registry close remains synchronous.
- [Pinned Client](https://github.com/zauberzeug/nicegui/blob/8efe5e4bee83740f78be39782c5b11fac952c5d2/nicegui/client.py) provides public disconnect/delete hooks and delete; deletion removes elements/stops outbox/resolves outstanding JavaScript requests. [Pinned outbox](https://github.com/zauberzeug/nicegui/blob/8efe5e4bee83740f78be39782c5b11fac952c5d2/nicegui/outbox.py) has **separate updates/messages/history plus transient coroutine/serialized batches**. Those observations identify cleanup/copy seams, not an executed boundedness proof. Hook callbacks request the sole owner's tracked async close, avoiding untracked async cleanup tasks.
- [Pinned NiceGUI server](https://github.com/zauberzeug/nicegui/blob/8efe5e4bee83740f78be39782c5b11fac952c5d2/nicegui/nicegui.py) constructs a Socket.IO server with permissive internal Origin configuration; run_with exposes no verified max_http_buffer_size argument. The design uses a public outer ASGI Host/Origin/body/receive guard, not private core.sio mutations, and keeps Engine.IO versions/options a resolver/spike gate.
- Context7 `/zauberzeug/nicegui` corroborates public lifecycle/ACK hooks but follows main; the pinned six-source receipt `.artifacts/doe91-cycle001-refinement/nicegui-pinned.json` is authoritative for this candidate. No public API configuration is invented from a newer snippet.
- Context7 `/kludex/uvicorn/0.54.0` and [0.54.0 settings](https://github.com/kludex/uvicorn/blob/0.54.0/docs/settings.md) confirm default16 MiB WebSocket message size and that ws_max_queue is not a sansio queue limit. Installed config/sansio source was read directly: fragment assembly/UTF-8 decoding and queue insertion precede the endpoint; read-pausing/resume is present, but coalesced parsed events require separate proof. Source hashes are recorded in the refinement receipt. Thus a16 KiB endpoint limit cannot be sold as preassembly16 KiB allocation.
- Shared Uvicorn listener/protocol/message-size/compression/loop settings are **not changed** in this design pass. Proposed first-party16 MiB charge and688 MiB adversarial-profile layer targets /768 MiB measured stop ceiling are distinct. The larger ceiling is an unexecuted, explicitly limited rejection-profile acceptance condition, not a new guaranteed server-wide memory bound or a relaxation of normal192 MiB client RSS / DOE-93 budgets. Any public shared-setting alternative needs a reviewed compatibility proposal and existing dashboard/Visualization traffic checks.
- [Existing service](../../../backend/acquisition/service.py) raw-arm cancellation calls _reconcile_failed_arm -> _send_disarm, which may itself await the existing2 s ACK window. The revised lifetime distinguishes <=1 s view/task/raw cleanup from a proposed <=5 s IDs-only root-command settlement gate. All settlement precedes H/A exit; no backend timeout is altered or reconciliation silently abandoned. These are future acceptance targets, not measured timings.
- [Saved report source](../../../backend/analysis/telemetry_review.py) stores immutable markers, capture/range IDs, elapsed/baseline origins, source_sha256s and partial_tails. It hashes whole samples and present imu/drl_ref/discontinuities files, not only range-selected rows; absent optional files have no key. The public saved loader verifies the report content ID excluding id/created_at under existing from_saved semantics. Its scope/marker snapshot, not current markers, now binds export origins.
- [Capture model](../../../backend/capture/models.py) exposes aware started_at, not a persisted *_utc_ns. Integer UTC timedelta conversion and exact stored binary64 offset-ratio rounding are specified in §7.1. Current manifest/report markers are separately represented, with eleven source iterators and explicit sort/head arenas replacing the initial ten-source shorthand.
- [Sample reader](../../../backend/capture/samples.py) validates a row but not cross-row elapsed order; [telemetry reader](../../../backend/capture/telemetry_readers.py) deliberately accepts loose dictionaries. The export must add per-stream typed/finite/nonnegative and nondecreasing checks. [Writer](../../../backend/capture/writer.py)/[manager](../../../backend/capture/manager.py) flatten persisted discontinuities without NativeEvent's EventBase/stream_name fields; a dedicated persisted-row model avoids fabricating them. No producer, writer, schema or reader implementation is changed.

D01–D05 candidate dispositions from the review are preserved. F01/F02 have concrete
lifecycle/charge/enforcement/spike rules; F03/F04 have normative origin/digest /
absence/typed/order/tie/publication rules. Only a reviewer resolves those findings.
All A01–A18 runtime cases, transitive dependencies and actual-client tests remain
future gates under separate concrete implementation approval. Literal arithmetic,
range-origin and merge walkthroughs are retained separately from application tests.


## Cycle004 focused research and proof boundary

Pinned dependency versions remain unchanged. Installed public Playwright route
peers are retained separately; one-sided fault is a rejected negative, and paired
requests record both intended legs. Actual public connect/disconnect observations
are distinct from an assertion of physical-network detection timing. Callback
failure/reconnect and root pending-state rules are tested in the new ignored
Cycle004 family, not promoted to source.

Scoped ownership uses public Darwin libproc PROC_PIDTBSDINFO=3 plus getsid,
following the installed SDK sys/proc_info.h. The observed BSD-info ABI is136B;
PID/UID/kernel birth microseconds/session/group form the lifetime identity.
Explicit guardian launchers hold session leaders until full session census and
release audit, covering worker exit and reparented same-session children. Chrome
uses the public Playwright executablePath wrapper, with the pinned actual browser
binary unchanged. Unknown/reused identity denies signal authority and clean
qualification. No names, private framework patches or PID-only kill fallback.
This is scoped disposable-launch supervision, not a general OS/process sandbox
or a replacement for future broader qualification. Platform header hash, real
orphan fixture and mock reuse/unknown cases are retained with the author response.
UD-04/DOE-94 and every original numeric gate remain unchanged.

## User-directed platform, automation and database research — 2026-12-10

The earlier sections retain historical pinned dependency/design research. Current
planning additions are [Windows and automated review](WINDOWS-AND-AUTOMATED-REVIEW.md)
and [database/search experiments](EXPERIMENTS-DATABASES-AND-SEARCH.md). No existing
package pin changed, no model/service/agent was started and no Windows host was
queried. Target HVH-02 specifications are user-reported: Windows Server 2025,
64 GB RAM, RTX 5090 and fast storage; CPU and actual installed runtime remain unknown.

Read-only local inventory found Hermes, Codex CLI, Claude Code, Gemini CLI,
Antigravity launcher, Aider and Cursor on the current Mac. Hermes source revision
bf0203a794a07aac3ff764972ab9087baa4e4f4e includes delegation/context/worktree
machinery; the wrapper/runtime/configuration/model route was not executed or
certified. Current documentation and Context7 establish candidate capabilities,
not that installed unattended review/restart behavior works. Separate-context
review, exact dirty-working-tree snapshots, finite budgets and safe interruption
need a disposable pilot; no current human-relayed skill is silently replaced.

Microsoft documents WSL on Server 2025. Recommend evaluating it for portable tests,
with actual Windows browser and Mac/device cases recorded separately. Current
Darwin process ownership code is a concrete cross-platform harness seam; its
limits must be retained in a verified equivalent, not skipped. No speed multiplier
or representative-hardware result is asserted without same-source measurements.

SQLite remains a valid first database; full-text search is the recommended baseline
before embeddings/RAG. PostgreSQL+pgvector is a future candidate when measured
shared-use/semantic retrieval value warrants it. No new database/model version,
service, index or migration is selected/installed here. Detailed primary-source
links, idea tables, value triggers and remaining proving work are in the two new
documents above; the [continuation contract](CONTINUATION-HANDOFF.md) carries the
user's table/progress/reporting instruction forward.

## Selected Windows harness — 2026-12-11

Latest user direction supersedes the earlier WSL-first suggestion above: native
Windows Server 2025 on HVH-02, operator access via SSH/Cursor, Hermes deployed
on that host, models/providers decided later. The conditional pre-approval to
select a harness with designed agent handoff is satisfied: Hermes native Kanban
review/change-request handlers and fresh-context delegation are documented and
present in pinned upstream source **a5b0384e34329858960853aeb510ac774006f449**.
Hermes is selected; this is source verification, not target runtime acceptance.

[HARNESS-DECISION](HARNESS-DECISION.md) contains primary references, actual handler
inspection and the Hermes/Aider-first comparison. [Hermes delegation](https://hermesagent.com/docs/user-guide/features/delegation)
remains an option; the recommended durable flow uses native Kanban. Aider's
architect/editor mode alone is not an independent durable reviewer loop.

The [required Windows checklist](WINDOWS-READINESS-CHECKLIST.md) makes replacement
of Darwin-specific supervision, descendant/Chrome ownership and unchanged cleanup
gates explicit blockers for unattended MuseBoard readiness. Native Server 2025
compatibility and Cursor remote editing are unverified. SSH operator access does
not mean Hermes should use its remote SSH terminal backend; use its local Windows
backend on HVH-02. The [implementation prompt](HERMES-WINDOWS-IMPLEMENTATION-PROMPT.md)
specifies staged setup, deferred inference, automatic rejection/correction/review,
finite execution, durable evidence and recovery. No host, model or agent was run.
