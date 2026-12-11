# Simple people selection and unambiguous recordings

## User direction and proposed experience

The user described a high-trust group: choose a person from a dropdown or enter
a name when a new person tries MuseBoard. The purpose is identifying whose
collected data belongs to whom. Do not turn this into an accounts, passwords,
roles or granular-permissions project. This is a new product requirement and a
design proposal, not an implemented database/API change or a reviewed migration.

Recommended flow:

1. A compact **Person: [name] [Add person]** selector beside session controls.
2. New person: enter a display name; the app creates a stable internal identity.
3. Start a recording with a visible **Recording for [name]** banner. Bind that
   recording to the selected person rather than consulting a mutable global name.
4. While recording, person changes apply to the next recording; do not silently
   relabel the open one. A later explicit attribution correction retains history.
5. History defaults to the selected person, with a clear **All people** option.
   Existing recordings with no binding appear as **Unassigned**, not guessed.

Names are labels, not database identity. A renamed person must retain the same
recordings. Two people may share a name; show a short distinguishing label or
explicit duplicate-name prompt without forcing emails, passwords or real names.
Operator identity and recorded participant are separate concepts; this first
design adds the latter, not an authentication system.

## Proposed attribution contract to review before coding

Read-only source inspection: current `backend/capture/models.py` Capture model
has no person/participant field. Its current schema must not be silently expanded.

Recommended design: stable opaque person ID, editable bounded display name,
capture-to-person binding and explicit attribution revision history. The concrete
tables/API/version/migration need a reviewed additive design; no schema DDL is
inferred here. Keep original signal files and existing marker histories intact.
Use a recording-time name snapshot for historical display, with current profile
name available separately. Exports bind stable ID, recording identity and the
applicable attribution revision; profile rename alone does not rewrite old files.

Selection must be explicit in each client and recording command; a dropdown in
one tab must not change the participant of another tab's recording. Existing
single hardware owner/session rules remain authoritative. If a new recording
has no selected person, recommend a small **Choose or add a person** prompt rather
than silently assigning the last person from another browser. This is identity
accuracy, not a password/permission gate.

## Expanded tasks and evaluation

| ID | Recommended implementation | Ideas for MuseBoard | Finished work / evidence | Rough progress | Work left / evaluation |
| --- | --- | --- | --- | --- | --- |
| U01 | Stable ID and editable display name, no login | Rename without losing history; use nickname; distinguish same-name people | User requirement/design captured only | Design | Review data model and additive migration; verify stable binding after rename |
| U02 | Dropdown/Add person in session header | Quick handover between family/friends; visible participant context; fewer ambiguous session cards | No UI built | Proposed | Build evaluated UI after design review; keyboard navigation/clear empty state |
| U03 | Pin participant when recording starts | “Recording for…” banner; prevent accidental reassignment; separate next-session choice | No binding implemented | Design | Start/switch/reload/concurrent-tab tests preserve open recording owner |
| U04 | Explicit historical attribution correction with audit | Fix an unassigned session; correct wrong selection; explain changes later | Proposed | Design | Version correction independently from EEG and marker edits; retain prior binding |
| U05 | Person filter and All people/Unassigned views | Personal recording list; shared lab history; find older experiments | No filter built | Proposed | Backend/query/UI agreement, no hidden legacy sessions or guessed ownership |
| U06 | Propagate recording/person context to review and exports | Unambiguous reports; reliable filenames/manifests; source-linked analysis | No new export binding | Design | Specify contract alongside E02/E06; keep unknown and historical names honest |
| U07 | Keep simple identity separate from existing data safeguards | Easy trusted use; raw debug stays deliberate; no automatic device/capture start | Existing recording/raw contracts unchanged | Existing safeguards; new UI open | Do not add RBAC; preserve source/clock/capture/raw opt-in invariants while simplifying UX |
| U08 | Backward compatibility and failure cases | Old recordings still visible; interrupted session keeps its person; predictable restore | No migration run | Not started | Test missing person/duplicate label/rename/correction/restore without real private data |

## First screen recommendation

Top row: selected person, connection state, current recording acknowledgment.
Main area: four stacked EEG traces with freshness indicators. Secondary area:
bookmarks/recording history filtered by person. Advanced inspection opens the
NiceGUI/Lichtblick surfaces using the same session context. This is a proposed
layout to show the user, not a requirement for them to design from scratch.

## Storage and future direction

Use the current database for the first reviewed implementation. Multiple named
participants do not by themselves require PostgreSQL or a vector database.
See [experiments and search](EXPERIMENTS-DATABASES-AND-SEARCH.md) for explicit
criteria before adding those systems. Preserve stable IDs if storage later moves.

Next actor: design author/reviewer for the additive binding/API/migration design,
then implementer for its reviewed slice. The user already chose the simple UX;
do not ask them to choose IDs, tables or libraries. Following AI: update rows,
explain usable state/progress before handoffs, finish with work left/next actor/
authority, and instruct its successor to do the same.
