# Proposed consumer, bridge and export contract 1.0.0

**Scope planning update (UD-12, 2026-12-18):** read the
[scope split](SCOPE-SPLIT-AND-BRANCH-CLOSEOUT.md) before implementation.
Original obligations and open gates remain intact; proposed allocation is not
a pass, waiver or implementation instruction.

**Design only.** Review alongside [PLAN](PLAN.md), [research](RESEARCH.md) and
[acceptance gates](ACCEPTANCE-MATRIX.md). Producer/hub contracts stay 1.0.0;
this version identifies the new translation, not a replacement producer schema.

## 1. Ownership, admission and scheduling

Disabled/missing dependencies are component states, not acquisition failures.
Off surface routes are absent (404). A requested surface with hub off returns
HTTP 503 / `disabled_by_default` and allocates no consumer; requested NiceGUI with
its package missing returns 503 / `dependency_missing`. Main UI/API and independent
sibling surfaces still start. Never turn hub on implicitly.

One existing `AcquisitionService` owns hardware; one accepted `TelemetryAdminHub`
is attached by its existing lifespan. Neither surface creates another observer,
BLE adapter, signal engine, live recorder or hub. Use async endpoint/timer handlers
on the hub's loop. FastAPI synchronous handlers normally execute in a threadpool:
**no `def` endpoint or executor callback may call the hub**. The same rule applies
to `subscribe`, `snapshot`, `poll`, raw permission, unsubscribe and teardown.

Admit at most **two NiceGUI clients and two bridge sockets**, each at most one independent
hub subscription for its ring topics. Snapshot-only clients hold no ring handle,
but still consume one of the four client slots; never call subscribe with an
empty topics collection. A fifth surface client gets a visible capacity error without
opening a handle. Hub capacity errors from other legitimate consumers are also
surfaced; do not increase its eight-subscriber ceiling or evict someone else's
handle. Reserve no handles when a surface has no clients. Replacing a subscription
for topic/raw changes releases the old one first; carry forward client drop totals
and report the new cursor/reset identity. No temporary ninth handle.

A loop-local scheduler rotates across at most four handles, one poll per eligible
handle per **50 ms**, requesting **128 records / 65,536 charged bytes**. It never
loops until `has_more` becomes false. Snapshot status/derived is checked at **4 Hz**
even without new data, so clock-only stale/end transitions render. NiceGUI chart
flushes at **10 Hz**, structured status/derived at **4 Hz**; bridge drains at most
20 batches/s and emits numeric records individually (no packed array requiring a
client extension). Subscription filters map only the fixed seven ring topics;
status subscriptions need no invented ring. No unbounded catch-up timer/task list.

| Per-client application retention | Limit / policy |
| --- | --- |
| Display model | 1 MiB charged total: waveform storage <=512 KiB, selected full derived source <=256 KiB, raw history <=128 KiB / 16 records, safe latest/status <=64 KiB, remaining fixed metadata within total. Reject/evict oldest display items before crossing cap. |
| Waveforms | 2 seconds nominal; hard 512 points/channel, max 32 displayed channels. Missing values stay null/gaps; never join across run/continuity/layout/drop breaks. Ring/display downsampling is labeled separately from acquisition loss. |
| Outgoing FIFO | 64 messages AND 1 MiB encoded bytes, whichever first. Drop oldest data; count by fixed topic, emit a priority gap/status before subsequent data. No unbounded retry. |
| Priority control | One coalesced status/reset slot <=64 KiB; lifecycle revocation outranks data. It is included in the whole-consumer charge. If a required noncoalescible lifecycle operation cannot fit, close that client. |
| Message / in-flight | <=262,144 encoded bytes, one send in flight. Frames that cannot encode within this bound produce `projection_oversize`, not silent truncation of required source fields. |
| Rate / incoming | <=2 MiB/s output per client, 1 MiB burst; <=16 KiB incoming control frame, <=32 catalog subscriptions, <=10 control messages/s **after ASGI assembly** (transport limits §1.3). Reject oversize/malformed/binary publication or duplicate active subscription IDs. |
| Send / cleanup | 250 ms send or browser draw-ack deadline; disconnect unhealthy client and release resources within 1 s. Never await a network write in acquisition or the polling scheduler. |

Whole new consumer **logical charged retention <=16 MiB** covers first-party
owned/borrowed storage, not every server/parser/framework allocation. The complete
ledger, layers and unexecuted compatibility ceilings are normative in §§1.2–1.3.
A per-client FIFO cap alone never proves upstream or framework boundedness.

There are at most32 first-party owned task/future slots (including two reserved
cleanup completions), each charged within the 64 KiB task-metadata partition.
No new task when its slot is unavailable. Each client has bounded sender/receive/poll tasks. Pause stops data polling only;
status freshness still updates. Normal disconnect unsubscribes immediately, not
at the 60-second hub lease expiry. Async cleanup follows §1.1 before hub teardown.

### 1.1 Normative lifetime nesting and close ownership (F01)

Pinned NiceGUI 4.1.0 `run_with` enters its `_lifespan` **before** the lifespan it
wraps, and exits after it. Framework readiness is not consumer readiness. The
assembly order below is normative pseudocode, **not executable implementation**:

```text
factory, before startup:
  build existing acquisition app; attach existing hub wrapper
  if visualization enabled: attach existing visualization wrapper/routes
  # do not return early when visualization is disabled
  existing = app.router.lifespan_context  # acquisition -> hub -> optional viz
  app.router.lifespan_context = consumer_lifetime(existing)
  attach component 404/503 routes and lazy optional resources
  if NiceGUI requested + hub enabled + package available:
      public ui.run_with(app, mount_path=..., message_history_length=0, ...)
  return app

consumer_lifetime(existing):
  async with existing(app):              # hub and optional viz now exist
    owner = new per-app ConsumerOwner()  # fixed task/client/command slots
    try:
      acquire app.state.acquisition_service and app.state.telemetry_hub
      choose viz.workbench_bridges OR one owner-held headless registry
      start requested available components; register bridge exactly once
      publish owner.ready lifecycle gate plus independent per-component ready/503 states
      yield                             # requests may now access ready owner
    finally:
      owner.ready = false
      synchronously seal ingress/revoke grants/detach every hub lease
      await owner.aclose()               # return only when owned work is quiescent
      unregister bridge (sync close now a no-op); release headless registry
  # only now may existing viz.close(), hub.close(), acquisition close execute
# only after those exits does NiceGUI framework _shutdown run
```

| Phase / entry order | Owner / work | Exit in reverse order |
| --- | --- | --- |
| N: NiceGUI framework, only when mounted | Public run_with wrapper; framework tasks/globals, **no first-party hub timer** in on_startup | Framework shutdown last; not relied on for consumer/hub cleanup. |
| A: existing acquisition lifetime | Existing service/store, no page-triggered hardware start | After H; owned service commands already resolved/cancelled safely. |
| H: existing hub lifetime | Existing observer and maintenance, one hub | After V/C; no consumer task can access hub. |
| V: optional existing visualization | Existing service/registry; skipped entirely with viz off | After C; registry must already have no active telemetry bridge entry. |
| C: first-party ConsumerOwner | Acquire existing references, register bridge, admit clients and start only bounded owned pumps/senders | First: seal, async quiesce/join, clear all raw/view/pending references, unregister. |

owner.ready denotes a live owner; component readiness is separate. One failed
component cannot turn a healthy sibling into503, and component close seals only
its own admission/token until root shutdown seals all.

The root ConsumerOwner is the **sole asynchronous cleanup owner**. The existing
registry remains synchronous: bridge `close() -> None` is an idempotent **logical
close request**, never a claim tasks have been awaited. On-loop it seals new
`offer_*`/poll/send/control admission, invalidates the lease/generation token,
unsubscribes its handles, clears queued raw/data/consent and cancels owned tasks.
It signals the owner's one tracked close completion per component (max two),
not a fire-and-forget queue or a second closer. Any already-running sender checks
the sealed token before further hub work; sender awaits contain encoded bytes and
no usable hub lease. Foreign-thread registry/consumer close is rejected, not
marshaled to the hub loop.

Cycle003 F05 correction clarifies the public-client seam: disconnect/delete
callbacks seal/notify only and **never call client.delete**, even by scheduling
it one loop turn later. Framework natural-disconnect deletion owns that path;
on_delete is an early notification, not completed deletion. Observe public
is_deleted after the callback returns and zero remaining elements, separately
from awaited first-party completion. Root-close may request natural browser
navigation/disconnection through a public API and await that same completion;
it cannot abandon pending work or patch framework deletion tasks/globals.
Any sealed-document reconnect cannot revive its old hub lease; fresh admission
requires a new client/epoch. These remain gates: the corrected prototype observed
reload/deletion but failed its250ms roundtrip in reconnect and is not accepted.

`owner.aclose()` requests those same closes, awaits the tracked send/receive/pump /
draw-ACK/consent tasks and socket-close operations, releases NiceGUI client view
elements through public delete/lifecycle hooks, and verifies task/raw-reference
counters before unregistering. `unregister()`/later `close_all()` may call `close`
again; it cannot recreate work. If a registry unregister occurs **during a send**,
the same owner drains the cancelled send while still inside C. An empty registry
alone is not evidence of quiescence. The headless registry follows the same order.

A page callback before owner.ready (including a framework/global reconnect left
from another app epoch) gets component unavailable and allocates no lease/timer.
Attach callbacks to this owner/app epoch; disconnect/delete hooks only request
that owner's close. All first-party timers/tasks/handlers are tracked, idempotent
and removed at C exit, even though framework shutdown happens later. Repeated
app creation must prove old global clients/hooks cannot target the next hub; no
private NiceGUI-global reset is assumed or preapproved.

Partial initialization enters the owner's `try/finally` **before** registration or
task creation; record each acquired item before the next await. Failure after the
first client/task closes and awaits that component's acquired resources before
publishing its safe 503; a healthy sibling may remain. Registration failure closes
the unregistered instance through the same owner. A base A/H/V entry failure
starts no C work; framework entry failure precedes A. Unexpected fatal startup
failure propagates only after C unwind, then the existing lifetimes unwind. Missing
package/hub cases remain the explicit 503 branches, not fatal startup exceptions.

Closing admission also cancels the at-most-four pending consumer command tasks
using the existing service cancellation/reconciliation contract; no new commands
are issued to fake cleanup. They carry target IDs/results, not closed view buffers.
Await their completion and discard late results for the closed epoch before H/A
exit. Existing raw-arm cancellation can itself await a disarm reconciliation
(`service.py` _reconcile_failed_arm -> _send_disarm), so do not pretend all command
settlement fits a 250 ms draw or1 s client-data deadline. Data/view/handle cleanup
remains <=1 s; IDs-only service-command settlement has a separate proposed
**<=5 s root-shutdown acceptance deadline**, covering the existing2 s ACK and
possible2 s reconciliation plus bounded metadata I/O. This is an unexecuted
consumer-root gate, not a change to backend timeouts or DOE-93's1 s hub close.
Page close may leave only those bounded IDs-only command records until settlement;
no new admission or old-view update. Record both milestones separately; if the
existing public method cannot settle within the gate, stop/review rather than
cutting off its reconciliation or claiming success.

One-second data cleanup and five-second already-issued command settlement are
**acceptance deadlines**, not permission to abandon pending work and call it released. Owner cleanup is shielded from a caller's
cancellation until its tracked work settles; ordinary/fault paths must settle
within their respective deadlines before H closes. A noncooperative framework task or command
that misses it is a `cleanup_incomplete` failure: synchronous sealing has already
removed all hub access/grants, the receipt retains outstanding task/reference
counts, and no successful cleanup/compatibility claim is allowed. Such a candidate
fails the bounded spike; it cannot proceed to enabled product code without a new
reviewed solution. `aclose` must not raise/return into the outer lifetime merely
because its deadline expired: while owned work is not quiescent C remains
closing_incomplete, with no further admission/hub access, and does not reach
normal V/H/A exit. The isolated spike supervisor terminates that failed process
at its stop ceiling; that is **failed nongraceful termination**, not a passing
close trace. A product candidate without a proven public cooperative cancellation
path is not enabled. No production termination is authorized by this document.
Do not count framework shutdown-after-H as satisfying C's gate.

### 1.2 Complete first-party charge ledger and rejection points (F02)

Charge is a **logical ownership reservation**, not `sys.getsizeof`/RSS. For retained
UTF-8/bytes, charge encoded length; for retained Unicode intermediates reserve
4 bytes/codepoint; for a projected object graph charge 64 B/container, 16 B/entry
or scalar/reference plus bounded string content. Charge each simultaneous owned
copy/arena separately even if CPython currently shares its backing bytes. Borrowed
immutable hub records/snapshots occupy the input lease allocation below, not zero
because “only references.” No arbitrary recursive object: fixed DTO schemas,
<=8 nesting levels, <=32 channels, <=512 points/channel and fixed mapping keys.
Reject shape/string/count expansion before building its projected copy. Measured
heap/RSS still includes real object headers, fragmentation and library code.

| First-party allocation, all clients combined | Fixed maximum B | Enforcement / release |
| --- | ---: | --- |
| Four display models, 1,048,576 each | 4,194,304 | Per-model nested allocation ledger; sublimits below. |
| Four data FIFOs, 1,048,576 each | 4,194,304 | Reserve before enqueue; <=64 messages/client; evict oldest before replacement. |
| Four coalesced priority slots, 65,536 each | 262,144 | Replacement reserves new bytes before releasing old; any temporary overlap uses scratch below. |
| Four application sends in flight, 262,144 each | 1,048,576 | One/client; debit FIFO only on accounted transfer. Framework copies are separate below. |
| Schema catalog, including serialized cache | 131,072 | <=32 channels, <=8 KiB/schema AND total cap; no second unlimited schema cache. |
| Shared input leases | 1,048,576 | One current snapshot <=512 KiB + one poll <=64 KiB + <=448 KiB fixed wrappers/bookkeeping; serialize one projection at a time, no saved poll-history list. Reserve before snapshot/poll; validate actual charge before traversal/copy. |
| One projection working arena | 1,048,576 | One graph being assembled across clients; no await/network write while arena retained. Bound source schema first; counted inserts reject before exceeding arena. |
| One encoding arena | 2,097,152 | Worst Unicode intermediate <=1 MiB, final bytes <=256 KiB, bounded encoder chunks/escape/temporary overlap within remaining 768 KiB. Incremental encoder stops before a growing chunk exceeds reservation; never unrestricted dumps then check length. |
| Accepted control/HTTP body and parse arenas | 1,048,576 | Four accepted 16 KiB bodies, each parsed graph <=64 KiB, bounded precheck/token scan and consent/control working copies; charge together under this arena before retaining. No waiter queue. |
| Client/lease/catalog indices, commands and owned task metadata | 262,144 | Four client metadata slots <=32 KiB each; four command records <=8 KiB each; fixed index tables <=32 KiB; <=64 KiB task/lifecycle bookkeeping. Never retain request bodies/views in a task closure after transfer. |
| Fixed counters, revocations and safe error metadata | 65,536 | Fixed topic/client keys; coalesce notices, no per-run/error string history. |
| **Total allocatable maxima** | **15,400,960** | **<=16,777,216 B (16 MiB)**. |
| **Unallocatable margin** | **1,376,256** | Not an unnamed scratch budget; any new allocation category needs a reviewed ledger change. |

Per-model 1 MiB subdivides into waveform 512 KiB, selected derived 256 KiB,
raw 128 KiB and safe latest/status 64 KiB, **plus metadata charged within those
same partitions**; no extra “remaining metadata” outside the sum. Four model/FIFO/
priority/send maxima alone are **9,699,328 B**, agreeing with the reviewer.

Only one projection/encoding operation owns the shared arenas at once. If busy,
a timer coalesces/skips this draw rather than spawning a waiter/second arena.
A full wire record (>256 KiB including framing), source graph or schema must be
rejected before queueing/copying the excess, with `projection_oversize` and bounded
metadata; no partial source-field truncation. A very large scalar/string chunk
must be length-checked before encoding; input DTO caps and incremental escaping
bound the chunk. Raw inspection uses the projection arena, not extra scratch.
Cleanup releases arenas only after tasks stop using them; an overlapping close
cannot admit a replacement client into a still-charged slot.

### 1.3 Transport/framework layers and bounded compatibility spike (F02)

**The 16 KiB accepted application message is not a WebSocket preassembly cap.**
Retain the shared listener's existing `websockets-sansio` selection and public
`ws_max_size=16,777,216` for this candidate; do not silently reduce it or change
existing dashboard/visualization traffic. Installed Uvicorn 0.54.0 joins fragmented
frames, UTF-8 decodes text and queues an ASGI event **before** endpoint checks.
It pauses reading on queued data and resumes when the ASGI queue empties; multiple
coalesced frames in an already-parsed read still need investigation. Its sansio
path does not apply `ws_max_queue`; that knob is **not** a 32-message proof here.
Compression/loop defaults also remain unchanged until separately reviewed.

The following are distinct enforcing layers; `target` means unexecuted spike
acceptance, not a public hard-cap API or an allocation theorem:

| Layer | Selected public control / retained work | Overflow and remaining proof |
| --- | --- | --- |
| Listener/parser/ASGI WebSocket ingress, shared | Uvicorn sansio + unchanged 16 MiB max message; actual read-pausing behavior. Up to four admitted surface sockets in the defined profile plus one rejected-handshake attempt; application admission closes excess sessions before creating consumer state. | >16 MiB message should close1009 in protocol; <=16 MiB but >16 KiB reaches ASGI and is rejected without JSON parse. **Target <=128 MiB parser/ASGI/transport peak per tested connection**, including fragment/join/Unicode/coalesced data; not guaranteed by ws_max_size alone. Unbounded bursts/unadmitted connections are not covered by a 16 MiB app claim. |
| Bridge accepted controls | At most 16 KiB encoded text, depth<=8, <=32 subscriptions, ten controls/s token bucket; reserve parse arena before decoding. Outer guard checks Host/Origin and admission before handshake; reject binary publishing. | First excess/rate/shape violation closes client with safe reason; check len(text)<=16,384 before bounded UTF-8 encoding/counting, and only then decode JSON. Do not allocate an oversized encoded copy to reject it or drain/parse an accumulated burst. Upstream already-allocated frames remain in the preceding layer's accounting. |
| First-party outbound bridge | 1 MiB/64 FIFO +64 KiB priority +256 KiB in flight/client, 2 MiB/s with1 MiB burst, 250 ms send deadline. | On-loop copy/admission reservation, drop counts/gap before next data, cancel/close stalled sender; TLS/socket/ASGI copies are outside first-party charge. Source/revoke identity rechecked before send. |
| NiceGUI outbox | Public run_with history length0, binding refresh disabled where supported, one acknowledged data draw; <=256 static UI elements/client and total initial serialized properties <=256 KiB; no per-tick element creation. | updates, messages, coroutine batches and replay deque are different stores. History0 only bounds replay. One draw gate also covers status updates; no callback bypass. Target bounded actual copies/cleanup through public client.delete/on_disconnect/on_delete; no private deque patch. |
| Socket.IO/Engine.IO (resolved versions must be pinned) | Pinned NiceGUI constructs AsyncServer itself; run_with exposes **no verified max_http_buffer_size argument**. Outer pure-ASGI guard applies receive/body/admission/origin rules at the NiceGUI mount before Engine.IO handlers. Do not claim an unconfigured Engine.IO limit is16 KiB. | **Target <=8 MiB retained framework state/copies per NiceGUI client**, including outbox construction, awaiting JavaScript IDs, serialization, Engine.IO packets, ping/pong and transport copies. Any public parser limit found during resolution is documented separately; if no bounded public cleanup/admission solution exists, stop/review. |
| New consent/control HTTP and NiceGUI polling POSTs | Pure ASGI streaming body guard, only new surface paths: reject declared >16 KiB Content-Length, count chunks to16 KiB+one indication, <=4 active body/parse requests, depth8 and strict request models. No full request.body()/json() before guard. Existing API/uploads are not globally restricted. | 413/429 before endpoint/schema retention; an individual ASGI chunk and Uvicorn HTTP receive buffer already exist upstream. **Target <=16 MiB aggregate HTTP parsing/transport delta** for four guarded requests; prove declared/chunked/burst cases. Reject unsupported polling if the chosen public client configuration cannot meet the same bounds; no guessed transport setting. |
| Socket/kernel and rejected attempts | One existing listener; no new relay/thread queue or silent global concurrency/receive-limit change. OS socket buffers are kernel memory, not Python charge; source/read flow-control and connection count recorded. | No fixed server-wide RSS guarantee for arbitrary hostile connections. Test four admitted sessions plus one admission attempt; wider concurrency needs its own review. Do not infer bounded parser-event count from a post-dispatch rate check. |

NiceGUI's pinned server uses a permissive internal Origin setting; the outer
ASGI Host/Origin guard is therefore required on the full mount/socket paths, not
an assumption that the framework rejects cross-origin. Use public ASGI wrapping,
not mutation of core.sio/Engine.IO private settings. Record the actual resolved
transport versions, routes, polling/websocket selection and ping behavior before
making any enforcement claim.

Separate **stress allowance**, for the declared four-session + one rejected
attempt profile: 5*128 MiB parser/transport target +16 MiB HTTP target +2*8 MiB
NiceGUI framework target +16 MiB first-party charge = **688 MiB**, below a
**768 MiB incremental peak RSS stop ceiling** (80 MiB nonallocatable guard margin).
These deliberately conservative *acceptance ceilings* are not proved hard parser
bounds, not the normal retained heap budget, and not a change to the unchanged
<=192 MiB ordinary-client RSS / <=32 MiB warm heap / <=1 MiB tail gates. Report
both; a smaller accepted application body cannot disguise a larger rejection
peak. Fixed library/startup overhead must fit measured ceilings too.

A future **separately approved isolated compatibility spike** is limited to:
exact dependency lock/wheels, disposable app/factories/storage, <=4 admitted
synthetic clients +one rejection attempt, <=2 MiB/s normal output/client and
sequential adversarial inputs. Per case <=60 s; <=30 s source plus<=5 s teardown,
100 churn cycles separately with no data at start. Inputs: 16 KiB boundary and
16 MiB boundary/one-byte excess, fragments, <=16 MiB on-wire coalesced/control
bursts (including compressed expansion), stalled draws/pings and revoke during
send. External supervisor stops the disposable process at 768 MiB delta or missed
cleanup; no production server is involved. Source/config/hash/peak traces retain
failure before a narrower rerun. Compare existing dashboard/Visualization/NiceGUI
traffic on the **same listener**, including legitimate large messages, before
proposing any public server setting change. No installation or spike runs now.

**Stop/review** on unknown aggregate queue growth, unmeasurable copies, premature
buffer release, per-layer/peak breach, main-client regression, cleanup timeout or
need for a private patch/second listener. Passing a bounded case is evidence only
for its declared conditions, not arbitrary-connection memory safety. Until public
layer ownership and actual bounds are demonstrated, D03/A02 remain unexecuted
compatibility gates and the surface stays disabled; design numbers are not fake
measurements. A candidate public setting change needs an explicit revised shared-
listener compatibility proposal, not an automatic fallback in the spike.

## 2. Explicit source projection and clocks

Define a frozen `TelemetryWireMessage` family with `schema_version=1`,
`consumer_contract_version=1.0.0`, topic, source kind (`live`/`synthetic`/`offline`/`unknown`),
producer/hub versions, `run_id`, `admitted_capture_id` for ring records,
`source_capture_id` for explicitly capture-scoped payloads, separate snapshot
`current_capture_id`, original membership status, `hub_generation`,
`raw_epoch` where relevant, source `wire_sequence`, per-topic `hub_seq`, source
clock fields, `view_drop_count`, validation flags, and typed payload. A no-capture
live message never becomes persisted/capture-aligned merely because a capture
exists. Never copy snapshot current_capture_id into an older ring record. An
offline message has no invented live hub cursor (null); its known file capture
identity and `persistence_evidence=validated_export_source` are separate export
metadata, not a fabricated original hub membership enum.

Source kind comes from explicit assembly/adapter provenance, not `transport=openmuse`,
received samples or a device name. Synthetic test factories must inject synthetic
provenance; an unclassified custom adapter is unknown. Only the configured real
runtime factory may assert live, without implying physical validation. This adds
consumer assembly metadata, not a new user-facing demo or producer schema.

Project fields explicitly per DTO; do not serialize arbitrary Python objects,
error text or a `NativeEvent` passed as `StreamEnvelope`. Preserve all 20 timing
metadata fields and source channel order. Original derived schema/contract,
freshness/age, baseline limits, scopes, algorithms, mapping keys, gaps/drop/parity
provenance and values survive separately from effective view freshness.
Tuple-backed maps reconstruct their original keys; labels are never used as a
substitute for distinct producer map keys. Add a convenience `values_by_channel`
for client plots without removing the exact source payload/units.

Wire JSON uses finite numbers and null (never NaN/Infinity or a fake zero).
Potentially unbounded source/cursor/time integers (`timestamp_us`, wire/hub
sequences, nanoseconds and accumulated counters) are **decimal strings** in this
new JSON schema, explicitly documented encoding aliases; source DTO integer
values are unchanged. Fixed bounded byte counters/tags/indices, schema versions
and protocol subscription IDs remain JSON integers. This avoids JavaScript's
53-bit integer loss; plotting time is separate from original exact clock values.

For live bridge timestamps, capture `(anchor_monotonic_sec, anchor_utc_ns)` once
per bridge instance. `log_time_ns = anchor_utc_ns + round((observed_monotonic_sec -
anchor_monotonic_sec) * 1e9)`, packed as uint64; reject negative/overflow instead of
wrapping. This is a **host observation display axis**, not an N13-calibrated clock.
Do not reinterpret source `timestamp_us`, a 256 kHz packet counter or nominal
sample offsets as Unix time. Preserve source timestamp/source, host observation,
packet counters/continuity epoch and `clock_basis=host_observation_anchor` in the
message. Data and any protocol time tick share that anchor. No interpolation of
missing physical samples or counter-stride inference.

Offline clocks and saved-report binding follow **§7.1**: integer conversion of
the actual aware Capture.started_at, canonical window-center timestamp and saved
report marker origin. Current markers cannot realign a historical derived report.
Typed/order validation and the total merge key are normative in §7.2.

| Family | Projection and interpretation |
| --- | --- |
| EEG / AUX | Preserve primary/AUX separation, 1–4 channels, source timing and nominal rate; uV only where hub says uV. Legacy unknown units/rate remain unknown, never filled from a newer packet. |
| Optics | Exact 0x34/0x35/0x36 layouts, 4/8/16 channels; optical_au, not oxygenation or pulse/HR/HRV. |
| IMU | Six vectors; first three g, last three deg/s. Schema carries per-channel units. No quaternion, orientation, pose or 3D head model. |
| DRL/REF | Stage 3A presence/status and payload length, no zero traces; only actual decoded_unvalidated values use neutral raw_u16_adc. No polarity/voltage calibration. |
| Battery | Percent (real 0 is valid), source tag, observation age, length and trailing-undecoded flag. 15-second stale threshold; show stale value with age/ended state. CONTROL bp remains CONTROL provenance, not a freshly received 0x88 event. |
| CONTROL | Only existing allowlist fw/hw/rc/bp/preset/ps and parse/query status. No raw response or identifiers. Event-driven age, no invented periodic “fresh” threshold. |
| Derived | Five bands, per-channel/mean absolute/log/relative/session score, 20/240 baseline, candidate states/unknown reasons/contact flags and both source/effective freshness. Native live/capture scopes stay distinct; no recomputation in UI. |
| Discontinuity / health | Diagnostic occurrence ID and source fields, fixed counters and safe error summary. Source counter hypotheses, analytics loss, hub overrun, bridge/view loss and display coalescing are different fields/categories. |

## 3. Honest state and resets

Use existing hub stream freshness: EEG/AUX/optics/IMU/DRL stale after 2 s, battery
15 s; CONTROL is event-driven. Render unknown/no-data, source-unavailable,
source-stale, ended, producer-error, view-paused and client-disconnected separately.
Presence of data can mean “observed live,” never “physically verified.” Synthetic
and offline are visible source badges. Include permanent unavailable pressure /
consumer calmness, vendor-only LibMuse HSI/artifacts/score, Athena QUANTIZATION
not-applicable, and unimplemented HR/HRV/pose without normalizing them to zero.
N13/N14/counter semantics/Stage 3B flags stay false; N17/N18 disclosure remains.

On run/hub-generation change, clear per-client buffers before new-run data.
Bridge closes/reopens with a new protocol `sessionId` containing bridge-instance
identity and hub generation; Lichtblick source resets cached session state on
sessionId change. Actual client behavior must be proven. Reconnect reattaches to
existing hub/service only and starts at latest; any missed history is explicit.
No page/sock reconnect starts or silently concatenates hardware recordings.

Raw epoch changes revoke raw buffers, not fictitious numeric samples. Layout or
source-tag changes break plotted traces at the boundary; subscriber overruns emit
typed gaps and fixed drop counts before resumed samples. A full consumer queue
may aggregate diagnostics (count + bounded last record), but exact source counts
remain distinguishable and an export from persisted files is not reconstructed
from that lossy view. Old-generation/epoch queued frames cannot be sent later.
Capture stop/finalizing/disconnect are independent states; do not fix or hide the
DOE-92 finalization backlog by changing a UI label to “stopped.”

## 4. Commands and raw inspection

NiceGUI callbacks call the existing service authority on-loop, using the same
validated request models and error mapping as existing routes:

- Raw capture: `POST /api/captures/{capture_id}/debug-raw`, bool enabled,
  `AcquisitionService.set_capture_raw_debug`; requires an existing recording.
- Read-only CONTROL: `POST /api/sessions/{run_id}/query-control-status`, existing
  OpenMuse-only `v6`/`s` command and 1-per-5-second service limit.
- Existing export/read endpoints only for recorded data; no page-load writes.

Use one outstanding UI request per client; disable duplicates, display pending,
then applied/rejected/timeout. For raw toggle, render the **returned persisted
Capture** and current hub state, not optimistic switch state. On timeout, re-read
current capture/session before displaying the final state. Capture/run change
invalidates the draft operation; late ACK for A never applies to B. Disarm remains
available during pending/stale states through the existing authority. A failed
command never becomes a successful save or changes another client's draft.
Closing a client releases its display/transport state within 1 s; an already
issued service-owned command may still complete within the existing bounded ACK
window. It must not retain the closed view buffers, replay a command or update a
new client/run. Bound pending consumer command bookkeeping to four entries and
reject duplicates/busy targets rather than accumulating a request queue.
No arbitrary preset writes, start/stop/reconnect controls or writable CONTROL tree
are added to this page. Existing dashboard controls remain available.

Raw bytes require all six hub gates **plus** explicit current-client display
consent. NiceGUI raw viewer defaults closed; producer raw capture and view consent
are separate actions. For Lichtblick, an already connected socket is listed by an
ephemeral connection ID; an explicit NiceGUI action grants raw viewing to that
specific connection/capture/generation/epoch. A proposed async local-only
`POST /api/telemetry-admin/bridge-clients/{client_id}/raw-view` exposes that same
consumer-permission action when the bridge runs without NiceGUI; strict JSON body
includes enabled, run/capture ID, hub generation and raw epoch. Same-origin browser
checks or a loopback CLI request with an explicit intent header are required;
this is consent/CSRF protection, not a new authentication system. Only then advertise its raw topic
and replace its hub subscription with raw privilege. Bridge-only mode remains independently usable; an operator may use the explicit
local consent API after separately arming the existing capture. Raw capture/view
is never enabled by subscribing to a channel ID or importing a layout. Consent
changes only this consumer, never producer raw capture or another connection.

Raw consent is memory-only, never in URL/query logs, layout/localStorage, cookie
payload, shared JSON or export metadata. Same-origin loopback Host/Origin checks
apply to NiceGUI/Socket.IO, WebSocket and state-changing actions; no wildcard CORS,
external hosted client, cloud account or remote listener is introduced. Existing
local application identity is not represented as production authentication.

On disarm, capture/run/generation/epoch change, end/error, view opt-out or page
close, purge every retained raw application buffer and withdraw permission at the
next loop observation (50 ms poll plus measured jitter). Recheck identity and
consent immediately before each send. Bridge raw-enabled sockets close/reconnect
with a new sessionId and **no raw consent**; UI clears its raw element. Normal
sockets need not lose their numeric views. In-flight/already delivered bytes or
screenshots **cannot be recalled**. Failed sends close within 1 s. No raw bytes in
error text, metric labels, logs, traces, snapshots, browser preferences or tests
using real recordings. General CSV and MCAP exclude raw debug.

The hub battery summary has no trailing hex, only length/undecoded status. The
opt-in consumer inspector therefore operates on an authorized bounded raw
notification (<=4096 hex chars), with byte offsets and a structural framing-only
projection. Proposed `raw_inspection.py` adapts the existing first-party packet /
subpacket bounds pattern in `openmuse_framing.py`; do not import its private helpers
or create a second decoder/clock tracker. For a structurally valid 0x88 subpacket,
show the first two SOC bytes separately and the remaining bounded suffix as
**undecoded tail**. Unknown/truncated framing yields “boundary unavailable” and
whole hex, not a guessed offset/value. No temperature/voltage/CONTROL framing or
Stage 3B meaning is inferred. Pure synthetic malformed/variable-length tests and
parity against existing framing rules are required before implementing that view.

## 5. NiceGUI mount and bounded browser delivery

Candidate `nicegui==4.1.0` public `ui.run_with` mounts at `/telemetry-admin`;
`message_history_length=0`, short reconnect timeout and no native/air/cloud extras.
It wraps the existing lifespan **outside** the first-party consumer root as
shown in §1.1; NiceGUI framework enters first/exits last, while first-party
consumers enter after H/V and fully quiesce before V/H exit. Call run_with once at
factory composition, not inside an on_startup hook. Framework hooks do not start
hub timers before owner.ready. Missing-package 503 and viz-disabled assembly
still reach the common final consumer attachment; no paused-core change.

Create the five source-plan sections with text as well as color. Prefer read-only
CONTROL/code tree, bounded tables and ECharts. A selected full source inspector
preserves exact fields; plotted convenience values never replace it. No JSON
editor may send arbitrary control mutations.

Each client has **one pending browser update/draw acknowledgment**. Do not enqueue
the next data update until the browser acknowledges applying the previous bounded
batch; while pending, coalesce within the model caps. Use the framework's public
JavaScript/event acknowledgment mechanisms with static rendering code, never
evaluate raw text. At 250 ms timeout, stop data updates and disconnect/clean up.
Framework history is off. Status polls can update the coalesced server model but
cannot bypass the one-update-in-flight rule to accumulate transport messages.

**Unexecuted compatibility gate:** history length0 only bounds replay, not
outbox updates/messages, Socket.IO/Engine.IO or parser copies. Follow §1.3's
public-layer inventory, per-layer targets, bounded spike scope and stop/review
rules. No installation, private queue patch or executable spike is authorized by
this design refinement. Origin protection is an outer ASGI rule, not assumed
from NiceGUI's internal permissive server configuration.

Preferences: versioned browser-local JSON <=32 KiB; only section order/collapse,
channel selection, plot window <=2 s, units display and chosen derived scope.
Validate keys/counts and reset unsupported versions visibly. No biosignals, raw
bytes, capture/session IDs, machine paths or permission state. Clear restores the
shared default without touching recordings or operator observations.

## 6. Foxglove v1 and Lichtblick contract

Propose first-party ASGI route `/api/telemetry-admin/foxglove`, same server/loop.
Use the existing FastAPI/Starlette WebSocket stack and Uvicorn sansio backend,
not deprecated foxglove-websocket or Foxglove SDK runtime. Declare the source
protocol revision and multiline legacy-library caution at the future capability
entry point; the protocol document is a reference, not copied server code.

Handshake selects **foxglove.websocket.v1**, otherwise reject. Send serverInfo
(name, sessionId, metadata contract versions, capabilities `["time"]`) followed
by bounded advertise messages. Each fixed channel uses `encoding=json`,
`schemaEncoding=jsonschema`, concrete versioned schemaName and embedded schema.
Accept subscribe/unsubscribe only with uint32 IDs, unique active ID/channel pairs
and fixed catalog limits. No clientPublish/parameters/services/assets capability;
reject unadvertised operations without executing anything. No ROS/SDK protocol
emulation is implied. All binary integers use little-endian.

Data frame: opcode 0x01 + uint32 client subscription ID + uint64 anchored
log_time_ns + UTF-8 JSON. Protocol time: opcode 0x02 + uint64 same clock, <=4 Hz.
Safe protocol status messages report subscription/projection/rate errors without
source dumps. A schema change requires new schema/channel identity; IDs are never
reused for a different schema on a connection. Graceful unsubscribe drops queued
frames for that ID; reconnect has independent cursors and explicit history loss.

Fixed topics under `/muse/v1/`: `eeg`, `aux_eeg`, `optics`, `imu`, `drl_ref`,
`battery`, `control`, `derived`, `artifacts`, `contact`, `discontinuity`, `status`,
`gates`, and privileged `debug_raw_ble`. Artifact/contact messages are projections
of the same derived snapshot/window identity, not extra DSP. Status includes clock
and drop categories, command result metadata and capture-finalization honesty.
Use schema-declared numeric convenience fields for Plot/Gauge and enums for
State Transitions; Raw Messages exposes complete typed source fields. Existing
signal-envelope ingress, if used explicitly, gets a separate versioned signal
topic/schema without overwriting any hub-native source field. Limit that ingress
to already-valid TimeSeriesFrame (<=32 channels, <=64 samples) and typed status /
reset/end; reject unsupported PSD/relational kinds with a bounded safe error.
No new Visualization Workspace subscription is created by registering it.

Ship a synthetic-only `museboard-telemetry-v1.json` Lichtblick layout and sidecar
version/protocol/schema/client manifest. Layout panes: EEG/AUX/optics grouped
plots, six IMU vectors, battery gauge, candidate transitions, full derived view,
protocol/status/gates messages and opt-in raw placeholder. No 3D pose pane. Layout
reopen must reconnect through the operator's selected local endpoint; no embedded
private paths, capture IDs or raw permissions. Private user-edited layouts remain
outside Git and do not auto-arm capture. Actual schema paths/panel keys must be
verified in the pinned client before shipping, not guessed into a JSON fixture.

Current desktop Lichtblick 1.31.0 requires Electron 45/macOS13. Propose its release
**web build** hosted locally at `/telemetry-workbench` using the installed macOS12
browser as the first compatibility target. Provisioning assets requires later
approval; do not vendor the distribution into source. No native older-client
fallback or OS upgrade is implicit. Verify local-only network use, schemas,
plots/messages/states, generation/raw reset, pause and layout import/export in the
real client. Neither source inspection nor a generic WebSocket test certifies it.

## 7. Recording, exports and MCAP replay

**Canonical recording remains CaptureManager's opt-in private NDJSON.** No bridge
or UI recording is automatically started. Preserve all existing samples.csv,
range CSV, markers.csv/revisions, manifest, seven decoded stream CSV endpoints,
v1 review digests and v2 report JSON. Admin supplies links to these existing
endpoints for a selected stopped/exportable capture, with unavailable vs absent
stream distinguished. No private recording is opened in this design pass.

Add a derived bands/candidates CSV export over an explicitly selected immutable
saved v2 telemetry report. Proposed route:
`GET /api/captures/{capture_id}/telemetry-reviews/{report_id}/bands.csv`.
Mount this additive route only when a surface is explicitly requested and the
hub is enabled; default-off app has no new route. The offline CLI remains an
explicit optional tool, independent of surface flags. Rows contain capture/report/range IDs, scope, window start/end/center, elapsed and
baseline origin/policy, channel+map identity, band, absolute_uv2/log10/relative/
score/status, source/effective freshness, analytics drops/parity, algorithm
versions and validation flags. Candidate/contact fields and marker history are
included in companion JSON/MCAP, not squeezed into ambiguous numeric CSV cells.
Nulls stay blank with explicit status columns; source report/content IDs do not
change. Bounded 16 MiB report reader, no recomputation on GET, no fresh live
session baseline substituted for capture/range baseline.

Propose optional **offline CLI** MCAP conversion for a selected stopped finalized
exportable capture, plus an optional explicit saved v2 report ID. Admin explains
this flow and can copy the CLI invocation; no new background HTTP job/database or
server-side live recorder. Converter reads public safe NDJSON/marker/manifest /
report interfaces only; never private capture-writer internals or a hub handle.
Refuse active/finalizing/incomplete captures unless a separately reviewed partial
export mode is added. No silent “best effort complete” export.

MCAP candidate `mcap==1.7.0`, profile `museboard.telemetry.v1`, message encoding
json, schemas jsonschema, same typed topics/units as the bridge and explicit
offline clock basis. Include markers (original click time, corrected relative
offset and revision history), source manifest/provenance and validation/gap state.
Do not export raw debug or any new raw CONTROL. No recomputed live_session
history: optional derived messages come from the selected saved report, with its
original algorithm/causal baseline and divergence warnings. Without that report,
manifest marks derived absent instead of fabricating it.

Detailed binding/order/resource/publication rules below supersede any assumption
that current readers already validate complete typed, monotonic export streams.
The two distinct marker snapshots require eleven bounded source iterators.

### 7.1 Immutable report/source/marker binding and origins (F03)

An explicit saved report is optional; **no report** means no derived topics and an
`absent_by_request` receipt entry, never an implicit recomputation or auto-selection
of the latest report. For selected report R, all steps below precede publication;
preflight completes before creating the owned output temporary file where possible:

1. Validate the capture ID, approved private root, no-symlink paths, typed Capture
   and finalized on-disk manifest schema2. Require status stopped, ended_at present,
   no incomplete streams, and matching capture/run/started_at identity between
   metadata and manifest. Every optional stream must agree with finalized manifest
   presence/count/completeness: absent and zero/unobserved is allowed and labeled;
   missing with claimed stored rows/present status, or an unaccounted file, rejects.
   An active owner, failed idle check, failed/interrupted /
   finalizing capture, partial row or incomplete stream rejects this full export.
   There is no new partial-export mode.
2. Require R's requested ID to be 64 lowercase hex; use the existing public saved-
   report loader's size, schema, capture-ID, requested-ID and content-address checks
   (`get_telemetry_review`, including its from_saved digest semantics). Do not
   reimplement ID hashing with an arbitrary JSON dump or call report generation.
   Record the exact report-file SHA-256 too: its whole-file hash and content ID
   have different meanings (`id`/`created_at` are excluded from content identity).
3. Require R.capture_id == selected Capture.id; report capture_status stopped;
   no true R.partial_tails entries. Request range_id must equal R.range_id (or is
   omitted and inherited **from R**, not the current UI selection). Require
   source and partial-tail key sets consistent with the implemented saved schema:
   mandatory samples and optional imu/drl_ref/discontinuities, all declared digests
   well-formed. Current supported export rejects unknown report schema/keys rather
   than guessing their origin. N13/N14 warnings are retained, not grounds to mark
   a complete recording physically validated.
4. Build the present/absent map for those **four analytic input files**. The report
   hashes whole source-file bytes, even for a limited range; compute the same
   whole-file SHA-256 without dropping tails or restricting to the range. Every
   recorded digest must match the current file before export starts. A missing
   optional key means that input was absent at report creation: require it still
   absent. An empty-but-present file is SHA256(empty), distinct from absent.
   Previously present -> missing, previously absent -> present, or changed bytes
   before export are `report_source_mismatch`, not “stable now.” No silent fallback
   to a raw-only export on failure; caller can separately request no report.
5. Auxiliary EEG/optics/battery/CONTROL were not hashed as analytic inputs by this
   report version. Inventory/hash/validate them for the current raw export and
   record that separate provenance; never claim their hashes came from R. Inspect
   current finalized manifest/marker snapshot under its 16 MiB/10,000-marker caps.
   Saved R.markers is a **separate immutable snapshot**, covered by R's content ID.
   Never replace it with current manifest markers, even if both are stable.
6. Capture each source/report/manifest file's identity, byte length and digest with
   no-follow guarded opens; validate its descriptor and path identity after reads.
   Read/merge from those validated sources and recompute/check the streaming bytes.
   Recheck paths, presence, hashes, capture state and export request binding before
   exclusive publication. Before-start mismatch and during-export mutation are
   distinct failures. A fixed snapshot cannot promise atomic exclusion of an
   external writer after final validation; preserve the existing idle-window and
   source-change limits, not a new producer lock. Any observed mutation aborts.

Origin derivation is exact and independent of later marker edits:

| R policy / origin | Authoritative capture offset added to every source window start/center/end |
| --- | --- |
| Full capture, elapsed_origin=capture_start | 0; baseline_origin capture_start and range_id null. |
| capture_causal range, elapsed_origin=capture_start | 0; R's complete saved range pair selects support only. Its window coordinates already reference capture start. |
| range_local, elapsed_origin=range_start | Saved R.markers' unique matching range_start.at_seconds; never current marker, original_at_seconds or first selected sample time. Require baseline_origin range_start. |

For a range, find exactly one range_start and one range_end with **R.range_id**
and matching capture IDs inside **R.markers**. Both offsets must be finite,
nonnegative, start<=end<=capture extent; duplicates/missing/inconsistent pair
reject `report_origin_unavailable`. Validate every window's scope/origin/baseline
labels and finite start<=center<=end; converted full support must fit the saved
range/capture limits. No shift is inferred from current labels/marker revisions.
The selected saved report's range snapshot can differ legitimately from current
markers. Export current and report markers in distinct MCAP-only topics
`/muse/v1/markers/current` and `/muse/v1/markers/report`, retaining IDs, original
click/offset, selected offset, revision and full history. Receipt binds both
snapshots by hash and explicitly marks `marker_snapshots_differ`; do not imply
new markers were used to compute old derived values. No baseline recomputation.

Counterexample now has one result: saved start10 + range-local center1 = capture
center11 seconds. Current start12 stays a separate current marker and **cannot**
move that window to13. A capture_causal center11 receives no second +10 shift.
Canonical MCAP timestamp for **all derived window projections is window center**;
retain original start/center/end, converted capture offsets and the origin binding
in each message. Artifact/contact projections use that same window center and
window identity; no assertion about a more precise event peak is invented.

`started_at_utc_ns` is **not a Capture field**. Derive export alias `anchor_utc_ns`
from the actual aware `Capture.started_at`:

```text
u = started_at.astimezone(UTC)  # reject missing/naive/undefined offset
D = u - datetime(1970, 1, 1, tzinfo=UTC)
anchor_utc_ns = ((D.days*86400 + D.seconds)*1000000 + D.microseconds)*1000
```

Use integer arithmetic, never `int(datetime.timestamp()*1e9)`. Preserve the stored
ISO offset/microseconds and report alias resolution=1000 ns; do not invent extra
precision. For each finite nonnegative binary64 offset, use its integer ratio and
round its rational seconds*1e9 **once, ties-to-even**. For range-local, rationally
add the saved start and window offset **before** that rounding. Keep original
coordinates untouched. `log_time_ns = publish_time_ns = anchor_utc_ns + offset_ns`;
require anchor, each offset and final result in uint64 range. Timestamp overflow,
invalid datetime, missing binding or unsupported origin rejects, never clamps.
UTC display is based on validated current finalized capture metadata; no historic
UTC field absent from R is fabricated. File/input bytes, saved report and markers
are never changed by this binding.

### 7.2 Typed and ordered bounded merge (F04)

The public readers are safe **starting interfaces**, not a proof of sorting or
complete export validation. Add bounded validation in the new export family;
do not alter readers/producers/capture files or silently reorder up to2 GiB.
Read bytes with the existing line bound and complete newline requirement, reject
invalid UTF-8/JSON, duplicate keys, NaN/Infinity (including nested values), missing
elapsed, numeric strings/bools where numbers are required, and excessive nesting
before creating a large object graph. All elapsed values must be finite and >=0,
and fit the capture extent. JSON number/shape/count prechecks precede typed graph
allocation under the worker caps. Reject unknown envelope/schema versions.

| Input | Required typed row / identity |
| --- | --- |
| samples.ndjson | Primary SampleRow with validated EegEvent and finite/nonnegative elapsed; primary 1–4-channel limits and source timing retained. No source field/schema upgrade. |
| aux_eeg/optics/imu/battery/control/drl_ref | stream_schema_version1 + finite/nonnegative elapsed + the matching actual producer model (AuxEegEvent, OpticsEvent, ImuEvent, BatteryEvent, ControlEvent, DrlRefEvent). Reject cross-topic event.type, channel/value/unit/tag mismatches and invalid optional numbers. Do not rely on TelemetryEnvelopeRow's loose event dictionary. |
| discontinuities.ndjson | Dedicated persisted-discontinuity schema1, **not** a fabricated DiscontinuityEvent: current file is flattened and lacks EventBase/stream_name/wire sequence. Validate kind enum, UUID/details bounded strings, pkt_index byte, optional tag/index bytes, continuity_epoch/nonnegative optional notification/packet occurrence IDs and finite elapsed. Preserve legitimate nulls/absent legacy optional metadata; no invented sequence/stream name. |
| Current/saved-report markers | Typed Marker plus explicit finite/nonnegative checks on every original/current/history offset (history's existing model alone is insufficient), aware datetimes, IDs/pair/revision consistency and <=256 KiB per encoded marker. Current<=10,000 and report snapshot<=10,000, each within its parent's16 MiB cap. |
| Selected saved report windows | Validated immutable TelemetryReview/DerivedAnalyticsSnapshot, <=15,618 windows and16 MiB report, correct capture/scope/origin, finite ordered window bounds, source binding §7.1 and complete optional-source policy. |

For **each of eight NDJSON iterators**, keep only its previous source elapsed,
previous key, row ordinal and one typed lookahead. On the next row, validate
`new_elapsed >= previous_elapsed` **before nanosecond rounding**; even a regression
that rounds to the same ns rejects. Never `max(previous, new)`, skip, average or
sort the canonical signal/diagnostic file. Equal elapsed and repeated source
sequence values are allowed and kept as separate occurrences; source counters
are not a uniqueness or sort assumption. Structural model validity is separate
from the unvalidated physical counter semantics.

Bounded metadata is sorted separately: current marker array <=10,000 and saved
report marker array <=10,000 are sorted by capture offset then original array
ordinal; windows <=15,618 sorted by converted center then original array ordinal.
Sort indices/references, not duplicated full arrays; reserve fixed scratch first
under the offline worker budget. Preserve original ordering index in the record.
No external sort/spill, SQLite schema change or source-file rewrite is included.

Use this canonical total key for merge and emission:
`(capture_offset_ns, source_rank, source_ordinal, projection_rank)`.
Fixed source ranks: export-summary0; EEG1; AUX2; optics3; IMU4; DRL5; battery6;
CONTROL7; discontinuities8; current markers9; report markers10; saved windows11.
NDJSON source_ordinal is zero-based physical row index (including equal times),
not wire sequence; sorted metadata gets its stable sorted position and retains
original ordinal separately. For one source window, projection ranks derived0 /
artifacts1 / contact2 are consecutive; all share window identity/center. This
handles equal centers without sorting per-window projections ahead of a preceding
window. No deduplication by repeated sequence, timestamp or diagnostic occurrence.

At most **eleven** source iterators: eight NDJSON +two separate marker snapshots
+one saved-window iterator. This explicitly replaces the initial ten-iterator
proposal so marker snapshots cannot be conflated. At most one <=256 KiB typed
lookahead per source (<=2,883,584 B); row bytes still <=MAX_EVENT_BYTES+1024 for
NDJSON. Project a saved window into derived/artifacts/contact **one at a time**, retaining
only its projection-rank cursor; never hold a fan-out list. Eleven heads +one
current projection +one encoded frame +11 heap records at256 B reserve
13*262,144 +11*256 = **3,410,688 B**, within the explicit **4 MiB head/merge arena**.
A separate <=2 MiB encoding arena uses §1.2's bounded encoding convention.
Both are inside the offline worker RSS gate, not extra live-app storage. One fixed <=64 KiB export-summary record at time0
contains hashes/counts/origin/exclusion metadata, **not** an unbounded duplicate
of the16 MiB source manifest or marker arrays. Catalog remains <=32 topics.

The merge validates each newly fetched row before placing it in the heap, and
checks final emission key nondecrease. A late regression may be found after
owned temporary MCAP bytes exist; abort/close/delete only that owned temp and do
not publish final MCAP or a complete receipt. Example A=[10,3], B=[2] reaches
2,10 in a temp, then rejects at A row1=3; **no [2,10,3] complete export exists**.
A genuine primary/secondary regression is not repaired under DOE-91. No missing
diagnostic or partial source is silently dropped to make replay look complete.

### 7.3 Offline storage/resource/publication boundaries

Original file-only CLI, private/no-overwrite and idle-window requirements remain.
Inputs total<=2 GiB; each report and finalized source manifest<=16 MiB; each
marker<=256 KiB; output<=512 MiB; data message<=256 KiB. Writer chunk target1 MiB
(maximum target plus one bounded record), compression NONE; output cap bounds
retained chunk-index count. Worker peak RSS<=256 MiB at maximum declared fixture
is unexecuted acceptance, not derived from chunk_size alone. The two marker
snapshot sort/index arrays and window sort indices share a separately reserved
**8 MiB metadata-index arena**: at most35,618 entries, <=192 B logical charge each,
three64 B containers and <=17,809 temporary sort references at16 B =
**7,123,792 B**. Pre-scan bounded JSON before typed loading; each report/manifest
also has a **16 MiB decoded logical-graph admission cap**, in addition to its
16 MiB encoded cap. Over-quota shape rejects before typed graph construction;
current public loading/ID semantics must be reused only after this preflight and
source identity check. Graph charge is not a CPython heap theorem; actual peak
RSS remains a separate required test. No materialized signal-file arrays.

Source/manifest/report capture metadata is validated and checksummed before,
while and after reading; unchanged **current** bytes alone do not satisfy a
selected report's **historical analytic** digests. Receipt records report content
ID/file hash, analytic presence/digest match, current raw-file identities, separate
marker hashes/difference, exact anchor/origin/rounding, time range/counts, raw
exclusion and completeness policy. Failure at validation/order/cap/mutation or
finish/fsync leaves no published complete artifact. Source hashes and histories
remain byte-identical; reuse the existing exclusive-publication/owned-temp pattern.

Actual acceptance still requires a disposable synthetic capture -> selected
report/edits -> conversion -> independent reader **and real pinned Lichtblick**
seek/replay/layout reopen with expected timestamps, source values and both marker
snapshots. Saved-report origin counterexamples and invalid sorted-input cases in
A10–A12 are literal design walkthroughs now, not an implemented converter/spike.

Source/destination guards remain normative: existing private-root/tracked-path
and no-symlink checks, 0700 directory, owned O_EXCL/0600 temp, finish/footer/fsync,
exclusive no-overwrite publication and owned-temp-only cleanup. No raw debug or
new raw CONTROL output; no source/report/marker mutation. Proposed bands.csv uses
the same saved report identity/origin checks. Its report coordinates and marker
snapshot remain historical even when current markers differ; when combining it
with current raw files, the full digest/presence checks of §7.1 are mandatory.

Heavy saved-report parsing/conversion, including the new bands.csv stream, belongs
to the file-only export worker, not the live loop/16 MiB consumer model. At most
one such worker per app, zero pending-job queue; a simultaneous request is busy.
The GET facade streams one <=64 KiB chunk (reserved in the shared input arena),
never a full report/CSV, and cancels/joins its child on disconnect/shutdown. This
is an ephemeral streaming response, no background job API/history/database.
CLI and facade share the offline input/sort/graph/RSS limits and idle-window
checks; no worker calls a hub/BLE API or initializes an acquisition owner. Its
read-only report adapter must preserve the public saved-loader validation/ID
semantics without constructing a mutating capture/service manager. A failure
cannot complete a CSV/download or publish MCAP/receipt as successful.


## Cycle004 scoped lifecycle/verdict clarification

For §1.1, an initial connected() or in-flight JS failure seals/revokes/unsubscribes
that view immediately and tracks completion while preserving the original error;
self-cancellation must not mask it. A repeated public connect callback also seals
that document's old lease, even if the first disconnect callback was not observed.
Disconnect/delete callbacks still notify/seal only, never call/defer client.delete.

Normal paired route closure is separate from a deliberately asymmetric stranded
request negative. Both public peers and request/document/client/lease identities
are recorded. One-second seal-to-release remains unchanged; framework automatic
retry/backoff is observed under existing case/source ceilings, not assigned a
new one-second SLA. Fresh-document admission and old-document nonrevival differ.

Pending-root acceptance requires a browser-executed request still awaiting before
its deadline at root seal, the same request's cancellation/settlement by that
close, zero owned view/task/lease/data/pending counts, and C completion before
existing hub/service exit. A prior pending flag or green browser case cannot
replace those postconditions. Semantic time/order/identity/count predicates reject
missing, duplicated, malformed, forged or late evidence. Focused passing cases
remain author evidence pending independent review; all broader gates stay open.

## New user direction: simple people attribution (design addendum, not schema change)

The latest user request selects a high-trust dropdown/Add person experience so
collected recordings remain attributable. This is not an accounts/roles/password
requirement. See [people and recording attribution](PEOPLE-AND-RECORDING-ATTRIBUTION.md)
for the concrete proposed workflow and separate implementation/evaluation rows.

Recommended identity seam: stable internal person ID, editable bounded display
name, recording-time binding/name snapshot, explicit attribution corrections and
unknown legacy attribution. Do not silently rename raw files, infer participant
from a selected browser label, switch an open recording's person, or collapse
two same-name people. A reviewed additive Capture/API/storage/export migration
must specify the actual schema/version/compatibility behavior before coding.

No existing producer/hub/capture schema is changed by this addendum. Existing
single hardware ownership, saved-state command acknowledgment, raw-debug opt-in,
source clock/unit/history and immutable report/source binding contracts survive.
These are implementation/data integrity requirements, not a request to add a
permission-management product. The user should see a simple identity workflow.

The [working ledger](WORKSTREAMS-AND-PROGRESS.md) tracks reviewed implementation,
finished evidence, rough progress and work left. Database/search experiments
may later index stable IDs but cannot replace canonical recording/report identity.
