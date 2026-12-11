# Telemetry foundation: reusable capabilities and app ideas

“Telemetry foundation” is the existing acquisition/capture contracts and shared
bounded telemetry hub. It gives consumers a consistent way to observe data and
status without creating a second headband owner. DOE-90 functional software is
accepted with explicit DOE-93/87 deferrals; physical DOE-92 duties remain open.
The foundation is useful infrastructure, not a finished NiceGUI/Lichtblick UI.

The ideas column is for concrete user feedback about what a screen could do.
Keep implemented foundation facts separate from proposed consumer features.
Follow [workstreams and progress](WORKSTREAMS-AND-PROGRESS.md) for execution.

| Entry | Meaning / existing seam | Ideas for use with MuseBoard | Recommendation | Finished work / evidence | Rough progress | Work left |
| --- | --- | --- | --- | --- | --- | --- |
| T01 One acquisition owner | Existing service owns the device; consumers observe its app-owned hub | Same EEG on both screens; connection state shared with React; open/close views without reconnecting hardware | Reuse the existing service/hub; never add a BLE owner per view | Functional foundation accepted | Foundation accepted; new consumers open | C01/I01 and single-owner regressions |
| T02 Bounded subscriptions | Independent consumers have finite poll/retention limits | Multiple inspection windows; per-view “missed updates”; pause a chart without stopping recording | Reuse fixed quotas, bounded FIFO and explicit gaps | Accepted hub bounds; new consumer bounds not qualified | Core accepted; consumer work open | Q04/Q07/Q08; retain original limits |
| T03 Source clocks and units | Preserve original metadata separately from display-time aliases | Hover details for source time; visible unit labels; distinguish actual gap from display downsampling | Full field-preserving projection; no invented calibrated timing | Source/hub projection accepted within DOE-90 | Foundation accepted | I07/E03 and physical N13 duties |
| T04 Stream freshness and availability | Clock-only age/stale/end/unknown must survive quiet periods | Battery-age card; clear stale EEG banner; explain missing AUX versus unavailable sensor | Display real states and zero-versus-null values, not a universal green light | Foundation freshness contracts exist | UI design | C02/C03/I07; no inferred headband power or contact quality |
| T05 Multiple decoded streams | Typed EEG/AUX/optics/IMU/battery/CONTROL/DRL families retain source meaning | Combined signal dashboard; motion context beside EEG; technical device-status panel | Add existing source families incrementally with units/layout/source tags preserved | Producer/hub contracts accepted; full display not delivered | Foundation accepted; views open | I02/I03/full A04; no invented pose, HR/SpO2 or unsupported DRL samples |
| T06 Derived analytics | Existing band/artifact/contact outputs retain algorithm and scope | Five-band summary; baseline progress; compare selected activity ranges later | Show existing exploratory results with scope/baseline/freshness; no new DSP initially | Existing analytics and complete hub projection precede these views | Foundation accepted; UI/export open | Full typed projection, saved-report binding and unvalidated contact labels |
| T07 Generation and raw epochs | Old source/view generations cannot be treated as current | Explicit reconnect separator; clear old chart history; explain consent reset | Reuse generation identity in both interfaces and reject late old-view results | Accepted foundation identity/reset behavior | Focused prototype subset verified | C04/I08 and complete product raw-revocation tests |
| T08 Recording and marker history | Canonical recordings and corrected markers have identities/revisions | Jump to bookmarks; inspect labeled ranges; show what was saved versus selected as a draft | Preserve existing capture/marker contracts and add views over saved state | Existing capture/observation features implemented before DOE-91 | Existing capability; new replay open | E01–E05 and real-client replay; no silent analysis recomputation |
| T09 Person attribution | Current Capture model does not identify a participant | Person-specific history; person/session heading on charts; exports with unambiguous owner | Stable internal person ID plus editable display name and visible unknown legacy attribution | User requirement recorded; no schema implemented | New design | PEOPLE-AND-RECORDING-ATTRIBUTION; migration/API/UI review before coding |
| T10 Export compatibility | Existing files can feed additive downstream tools | CSV for familiar analysis; MCAP for visual replay; reproducible session bundles | Keep originals/CSV and add reviewed bounded MCAP conversion | CSV exists; MCAP remains proposed | Design | E rows; exact source/marker/time/identity binding and actual replay |
| T11 Health and diagnostics | Counters/source failures differ from view-specific dropped updates | “Recording healthy, view behind”; practical troubleshooting summary; compare host performance | Summarize fixed counters and receipts without logging biosignal payloads | Core diagnostics exist; full dashboard not built | Partial foundation | Q06/Q08 and UI source/persistence honesty; no zero-impact claim without measurements |
| T12 Search and retrieval | Stable recording/report/document identities make derived indexes removable | Find related notes; cited research answers; jump from search to exact marker/source | Follow keyword baseline then value-tested semantic retrieval in EXPERIMENTS-DATABASES-AND-SEARCH | No index/model feature implemented | Future experiment | X01–X05; do not treat similar text as interpreted EEG |
| T13 Storage evolution | Keep canonical source contracts independent of optional metadata/index storage | Shared experiment catalog; centralized metadata later; compare actual database needs | Keep SQLite now; assess PostgreSQL/pgvector only for concrete value | Current SQLite exists; no migration | Future option | X06 and reversible ID/source-preserving design |

## Recommended first useful combination

One guided screen with person/session context, four EEG traces and a compact
connection/freshness/battery strip; a linked Lichtblick layout for deeper plots;
existing bookmark/history workflows remain the recording authority. Add decoded
stream sections and replay only after their ledger entries have real evidence.
Multi-session/person comparisons and configurable dashboards are ideas to design
later, not features smuggled into the initial compatibility milestone.

Following AI: keep the ideas column, finished-work evidence, rough progress and
work-left columns current. Explain actual usable state before handoffs and end
with remaining work, next actor and authority; instruct the next AI to do likewise.
