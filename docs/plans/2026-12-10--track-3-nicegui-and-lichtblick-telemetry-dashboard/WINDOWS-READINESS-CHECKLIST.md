# Required Windows readiness work — HVH-02

This is a required checklist, not optional background research. The user chose
Windows for the next attempt and pre-approved Hermes if native agent handoff is
a designed capability. That selection condition is documented in
[HARNESS-DECISION](HARNESS-DECISION.md). The deployment and operational results
below remain unverified. Models are deliberately undecided.

Native Server 2025 is the initial target. Do not silently run WSL/Linux cases and
mark these Windows rows complete. Keep the old Mac artifacts unchanged and retain
Mac-only native/device obligations separately. A new Windows implementation must
prove equivalent ownership and fail-closed behavior before using it for unattended
MuseBoard runtime work; accepted Mac findings are not reopened just because the
target is different.

| ID / required work | Recommended resolution / what to verify | Finished work / evidence | Rough progress | Completion condition / next actor |
| --- | --- | --- | --- | --- |
| W01 Host/SSH/Cursor identity | Verify HVH-02 OS/build, CPU/RAM, actual Windows account, existing SSH route, default shell and local writable workspace; verify Cursor remote editor separately from its SSH terminal | User reports Server 2025/64 GB/RTX 5090; no connection made here | Not run | Recorded target inventory and working SSH, honest editor result, no credential disclosure or unrelated SSH changes; implementer |
| W02 Hermes native installation/pin | Dedicated home/install path; verify actual artifact revision and native board/delegation/review handlers; protect other agents' settings | Built-in capability verified from docs/pinned source only | Setup pending | Native startup/static diagnostics, exact version/hash/paths; no Mac instance upgrade; implementer |
| W03 Exact source and workspace preservation | Copy approved code/untracked corrections via explicit allowlist/hash manifest; exclude private DB/recordings/secrets; no HEAD-only worktree or broad mirror | Current source is dirty and accepted corrections are uncommitted | Not run | Reviewer and writer see the intended exact snapshot; unrelated dirt and private files unchanged; no automatic commit/push/archive |
| W04 Replace Darwin process ownership | Review native Windows Job Objects or an equivalently proven Windows mechanism; bind process handle/PID/creation identity and actual browser-role launch record; track all owned descendants | Current supervisor uses macOS libproc/POSIX sessions | **Blocking before unattended runtime** | New Windows-specific adapter and proving fixtures; no Darwin import, broad name-based killing or PID-only authority |
| W05 Ownership/teardown negative cases | Prove parent exits before discovery, child remains owned, PID/handle identity mismatch, unknown ownership, blocked exit, Chrome descendants and no remaining owned worker | No Windows equivalent tested | **Blocking before unattended runtime** | Actual Windows OS fixtures + fail-closed verdicts, safe owned-only termination and unchanged5s teardown gate; forced cleanup never passes |
| W06 Native paths/shell/storage/ports | Adapt quoting, encoding, working directory, symlink/reparse-point checks, monotonic clocks, loopback origins, DB/recordings/NiceGUI/browser roots and executable paths | Mac path assumptions known | Not run | Explicit disposable native Windows paths, no private-default fallback and pinned native browser/runtime behavior |
| W07 Measurement/deadline parity | Define actual Windows memory metrics and clock/reference collection; retain original thresholds/profiles rather than relabeling working set/private bytes as old RSS measurements | No Windows resource receipts | Not run | Reviewed metric interpretation and fail-closed source/case/cleanup/memory samples; host identity/caveat retained |
| W08 Dispatcher/SSH lifecycle | Dedicated inspectable start/status/stop mechanism; reconnect to the same task state; no duplicate writer or blind rerun after disconnect/crash | Durable task capability documented; target behavior untested | Not run | Actual SSH disconnect/reconnect and dispatcher restart fixture; preserved task/run/artifact identity and no lost cleanup evidence |
| W09 Model and execution gates | Leave provider/model slots explicitly unset until selected; block live dispatch when route/budget absent; no silent parent-model inheritance | User says models decided later | Pending later choice | Setup/static stage can finish; live inference waits for explicit selected routes and finite budget; no credential values in receipts |
| W10 Native automatic review proof | Use built-in request-review/request-changes, separate role runs and exact snapshots; seed one controlled defect in a disposable public-data task | Native transitions/source verified, no pilot | Not run | Implement → automatic reviewer rejection → automatic return/fix → independent re-review/accept, no user copy/paste; then all failure/recovery checks below |

## Ownership implementation notes to review

[Windows Job Objects](https://learn.microsoft.com/en-us/windows/win32/procthread/job-objects)
are a candidate for grouping and managing owned processes. The implementer must
verify assignment/inheritance/breakaway/nested-job behavior for the actual Python,
Node and Chrome launches before treating that as ownership proof. Consider
assignment before child execution where required to close launch races, creation
identity to reject PID reuse, and an auditable owned group/handle lifetime.
Do not claim that a PID list, a process name or a parent that already exited
establishes sufficient authority. Unknown or escaped ownership is failure, not
permission for a wider kill command. This is scoped process supervision, not a
claim of a hostile-process security sandbox.

Keep Hermes-worker supervision separate from MuseBoard's test-harness adapter.
Both need actual native cleanup evidence; installing Hermes does not port the
Mac prototype's ownership code. An isolated handoff-only pilot may be tested
before the full MuseBoard adapter is complete if it has its own proven bounded
owned-process cleanup. Full unattended MuseBoard readiness still requires W04–W07.

## Required pilot acceptance cases

| Case | Must happen / failure condition | Finished / progress | Evidence needed |
| --- | --- | --- | --- |
| R01 Routing | Writer's native review request schedules a different reviewer role/run; findings automatically return to the writer | Not run | Board transitions, run IDs/roles, task/artifact hashes and no manual relay |
| R02 Independent review | Reviewer reads exact submitted files/tests; writer is inactive during review; verdict uses real permitted checks | Not run | Review input hash, commands/results and unchanged review snapshot; do not infer isolation solely from different names |
| R03 Controlled rejection/correction | Deliberately faulty pilot implementation is rejected, fixed after routed findings and accepted only after recheck | Not run | Retained initial failure and corrected result; no boolean-only or self-reported acceptance |
| R04 Finite execution | Missing model/budget, invalid result, crashed worker or repeated failure stops/parks visibly | Not run | Initial cap:3 correction rounds per task; explicit finite worker/runtime/model budgets before live dispatch; no product timeout tuning |
| R05 SSH/restart | SSH disconnect does not silently lose or duplicate task work; restart audits last side effects before resuming | Not run | Durable board/run records, preserved artifacts, idempotent claims and actual cleanup; no exactly-once claim without proof |
| R06 Snapshot/data boundaries | Wrong snapshot, protected-path write attempt or stale/foreign verdict cannot be accepted | Not run | Negative controls, before/after hashes, no private data copied and no writer self-approval |
| R07 Stop/rollback | Operator can inspect/stop only pilot workers and disable the pilot without harming existing services/sessions | Not run | Start/status/stop receipt, owned process cleanup and preserved evidence/config rollback |
| R08 User-readable result | Report accurately says what ran, what is usable and what remains; ledger rows updated | Not run | Actual finished/evidence/rough-progress/work-left entries and next-actor/authority handoff |

Preserve MuseBoard limits where exercised: source30s, case60s, draw250ms,
view release1s, full owned teardown5s and original byte/rate/memory profiles.
These are distinct from finite Hermes task/model budgets. If Windows cannot meet
the unchanged gates, stop with evidence; do not relabel a weaker result a pass.
Keep all full A01–A18 gates open; a working handoff loop is not completed EEG pages.

## Required evidence and next actor

The implementer records host/runtime/pins; install/config paths and safe rollback;
source/workspace manifest; board/agent schemas and actual commands; role/task/run
identities; raw permitted test outputs; failures/reruns; budgets; cleanup; model
selection status; and each checklist disposition. Keep receipts in a new dedicated
ignored/output location with source links from the packet. Never log secrets or
private biosignal content. No broad service restart, host reboot or unrelated
agent configuration change is implied by this checklist.

Next actor: the AI receiving [the implementation prompt](HERMES-WINDOWS-IMPLEMENTATION-PROMPT.md).
Following AI must update these rows, distinguish design/source verification from
actual target tests, explain usable state/progress before snippets and end with
work left/next actor/authority; pass the same rule onward.
