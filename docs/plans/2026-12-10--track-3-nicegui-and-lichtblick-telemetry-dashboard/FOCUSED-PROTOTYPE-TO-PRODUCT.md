# Focused prototype: what it proved and what it could become

“Focused prototype” means a deliberately small isolated implementation used to
answer a particular engineering question. Here it tested browser connection,
old-lease sealing, cancellation, deletion and process cleanup around NiceGUI.
It did not deliver the full EEG dashboard. Accepted F05–F09 outcomes stay accepted;
they do not imply every NiceGUI feature or full DOE-91 is finished.

Read [workstreams](WORKSTREAMS-AND-PROGRESS.md) for implementation tracking.
The ideas below are recommendations to help the user picture useful screens,
not claims that these capabilities exist. Routine reviewed engineering work can
proceed under the user's direction; a new feature gets a concrete design before
application coding, without asking the user to invent an SDK or schema.

| Entry | What it means now | Ideas for use with MuseBoard | Recommendation beyond the prototype | Finished work / evidence | Rough progress | Work left |
| --- | --- | --- | --- | --- | --- | --- |
| P01 Page lifecycle | A page owns bounded resources and releases them when it closes/fails | Open waveform/status in separate tabs; reopen without duplicate readers; leave recording independent of a closed view | Reuse the proven ownership pattern in opt-in product consumers, not the whole test harness | Focused lifecycle outcomes independently verified | Pattern verified; product integration not started | I01/Q02/Q03; repeated factories and churn still required |
| P02 Reconnect sealing | Reconnecting the same document cannot revive its old subscription | Clear “view reconnected” banner; explain view gap; attach to current service without auto-starting another recording | Display a generation/reset state with explicit existing-service recovery | Same-document focused nonrevival accepted | Focused subset verified | Fresh-document and product preference/consent cases remain |
| P03 Chart application | A ready label alone does not show that EEG was drawn | Four stacked EEG traces; channel toggles; frozen-source warning | Build the real ECharts waveform next and assert applied sequence/value acknowledgment | No real waveform milestone accepted | C02 proposed | Actual chart + wrong-value/suppressed-render negatives |
| P04 Decoded inspector | Inspect typed values and metadata without granting broad raw access | Click a sample for units/source time; battery freshness card; expandable protocol details | Put a readable summary first and technical details beneath it | Source contracts exist; new inspector not delivered | Design | Full projection/state tests; keep raw opt-in separate |
| P05 Companion workbench | Lichtblick is the actual configurable visualization client | Saved EEG/status layout; deeper multi-stream plots; State Transitions beside notes | Use the existing local pinned web build; prove actual client and layout before integration | Asset/pin preparation only | C03/C04 proposed | Protocol/schema/value/layout evidence; no client-availability claim |
| P06 Failure isolation | One unhealthy viewer must not harm the other viewer or capture | “This view paused” rather than a whole-app failure; per-view drop counts; troubleshooting panel | Implement joint-view C06, then full isolation qualification | Focused cleanup does not prove joint throughput | Not started | Real sibling-progress and later acquisition/persistence comparisons |
| P07 Guided versus advanced screens | Two interfaces serve different jobs over one data owner | NiceGUI guided status/session screen; Lichtblick advanced plots; consistent person/session heading | Keep both; do not replace the existing React dashboard or build another acquisition pipeline | User selected BOTH; no integrated screens | Design | I02/I03/I09; show concrete screenshots and recommended defaults |
| P08 Person/session context | A view must make clear whose session it represents | Person dropdown; “Recording for…” header; one-click history filter | Add simple high-trust identity binding after design review, not passwords/roles | New user requirement recorded | Design required | PEOPLE-AND-RECORDING-ATTRIBUTION and I04/I05 |
| P09 Replay workspace | The same visualization tools could inspect saved sessions | Jump to a bookmark; reopen yesterday's layout; compare separate named ranges later | First implement reviewed single-recording export/replay; cross-session comparison is a later idea | Existing saved observations precede this work; MCAP path not built | Design | E rows; do not imply new comparison algorithms or activity inference |
| P10 Reusable test signal | Known values make rendering mistakes observable | Clearly labeled development/demo page; onboarding tutorial; reproducible bug report fixture | Keep synthetic input an engineering fixture initially; a persistent product demo mode is a separately designed idea | Source is proposed for C01, not a product mode | Proposed | C01–C06; retain synthetic badge and never mix with real-person recordings |

## How these ideas become usable features

1. Finish the directed C01–C06 isolated demonstration and review its actual output.
2. Use successful patterns as references for reviewed production components;
   freeze provenance, preserve contracts and default-off integration.
3. Build the recommended first screen: stacked four-channel EEG, compact
   connection/freshness header and clear person/session context. This layout is
   a proposed default to evaluate, not a finished screenshot or user obligation.
4. Add the remaining source/control/export workflows in the ledger, then perform
   software and separately authorized real-headband acceptance.

No prototype is silently promoted. Existing raw data, capture/marker history,
single hardware ownership and accepted telemetry semantics must survive removal
of the new views. No new diagnosis, activity classification or trained model is
implied by a plotting idea.

Every following AI must update finished work/evidence, rough progress and work
left for affected entries; explain usable state and practical progress before
handoff snippets, then end with next actor/authority and pass that instruction on.
