# Faster development and a largely hands-free reviewer loop

**Current decision supersedes the earlier evaluation default:** the user chose
native Windows on HVH-02, accessed over SSH/Cursor, and pre-approved locking a
harness with designed handoff. Hermes qualifies by primary docs/pinned source
and is selected; models will be chosen later. Read
[HARNESS-DECISION](HARNESS-DECISION.md), the required
[Windows readiness checklist](WINDOWS-READINESS-CHECKLIST.md) and complete
[implementation prompt](HERMES-WINDOWS-IMPLEMENTATION-PROMPT.md). Deployment/live
verification remain pending; this planning author has not contacted the host.

## Direct answer and recommendation

User-named target **HVH-02**, Windows Server 2025,64 GB RAM, RTX 5090 and fast
storage. These specifications are user-reported, not a new remote inventory;
CPU model, installed WSL/browser/tool versions and current services are unverified.

Recommend HVH-02 as a candidate for heavier portable checks and the future
orchestration controller, with the Mac retained for macOS/MS-03-specific checks.
Do not promise a speed multiplier. More RAM/CPU/storage can help local tests,
browser work and contention; cloud model latency, provider quotas and serialized
review do not become faster merely by moving the editor. The GPU matters most
if later local models/embeddings are actually used, not ordinary Python tests.

A largely hands-free loop is feasible in principle. **Start by evaluating the
already installed Hermes capability**, not installing another orchestration
framework. Keep Cursor if useful as an editor; it need not own the agent loop.
No harness has been enabled or agent started by this research/documentation pass.

## Where moving work can help

| Work | Expected benefit of stronger HVH-02 | Constraint / recommended placement | Finished evidence | Rough progress / work left |
| --- | --- | --- | --- | --- |
| Static docs/design review and cloud inference | Limited local-compute benefit; less human handoff delay may matter more | Automate bounded relay, preserve separate review context; model service/network still matters | Manual workflow works; no timed comparison | Research; measure complete task turnaround, not CPU alone |
| Python/frontend/browser tests | Plausible improvement from CPU/RAM/storage and less contention | Windows/WSL candidate after pins/paths/process cleanup are validated | User target specs only | Target preflight and same-source comparison pending |
| Memory/load/churn qualification | Better capacity headroom could allow schedules this slow Mac misses | Keep original limits; label host/OS/profile and preserve Mac results separately | DOE-94 slow-host caveat remains | No representative performance claim until measured |
| Actual Windows browser client | Gives distinct target-client evidence | Test native Windows browser explicitly; WSL Chromium is Linux evidence | Not executed | Record browser/runtime/graphics identity and real client outcome |
| Mac native/Bluetooth/LibMuse obligations | Stronger Windows hardware does not certify macOS behavior | Retain actual Mac/device validation; Linux/Windows acquisition needs its own evidence | Existing Mac duties remain | No platform substitution or hardware acceptance inferred |
| Local embeddings/LLM experiments later | RTX 5090 could make locally hosted models useful | Only after a defined retrieval experiment, model/runtime compatibility and GPU measurement | No GPU/model test in this task | See experiments document; not a prerequisite for the pages |

## OS path recommendation

Earlier research suggested evaluating WSL2 for this POSIX-heavy project.
The user's latest direction now selects **native Windows Server 2025 first**.
Hermes's native guide names Windows10/11; actual Server2025 compatibility is a
required check. Microsoft documents WSL availability on Server2025, but using it
would be a fallback decision after a concrete native blocker, not a silent
substitution or native Windows acceptance. No install/reboot/service change is
performed by this research author.

Critical porting seam: the current isolated guardian/ownership harness uses Darwin
libproc and POSIX session/process-group semantics. It cannot simply be copied to
native Windows or assumed to work in WSL. A reviewed Linux/Windows ownership
implementation or equivalent supervision proof must preserve kernel lifetime,
descendant census, safe signaling and full teardown gates. No failed cleanup is
reclassified as success to obtain a faster runner. This is harness/platform work,
not producer/capture remediation. The user now makes it explicitly required:
W04–W07 block unattended MuseBoard readiness until resolved with native evidence.

Keep a local checkout in the selected OS filesystem; do not share an actively
edited tree between operating systems over a network filesystem. The accepted
working tree contains uncommitted corrections: any transfer/snapshot must include
them and the agreed files, not just HEAD. Private recordings/databases are excluded
unless separately required/authorized. Do not relocate live services or sessions.

## What is actually installed / inspected

Read-only inspection on the **current Mac**, not HVH-02:

| Tool | Observed installation | What this proves / does not prove |
| --- | --- | --- |
| Hermes | `/Users/joshc/.local/bin/hermes` points to `~/.hermes/hermes-agent/.hermes/bin/hermes`; source revision `bf0203a794a07aac3ff764972ab9087baa4e4f4e` | Source contains fresh-context delegation and opt-in worktree machinery. Bootstrap/runtime/model access/Windows installation were not executed or certified. |
| Codex CLI | Executable found under existing Node20 bin directory | Potential worker/controller candidate; compatible Node24 invocation/version/auth/automation not tested here. |
| Claude Code | Executable found under existing Node20 bin directory | Potential separate coding/review worker; access, provider budget and headless operation unverified. |
| Gemini CLI / Antigravity launcher | `gemini` and `agy` found | Installation paths alone do not prove unattended persistent pairing; CLI Gemini is not proof of Antigravity support. |
| Aider / Cursor | Both executable entry points found | Editor/worker alternatives; no setup change needed just to write the plan. |
| Existing multiagents orchestration | No `multiagents` executable found on current PATH | Does not establish whether an MCP broker exists. This session has no verified working parent orchestration endpoint. Do not start a setup rabbit hole on that assumption. |

No auth/config secrets or model credentials were read. The Hermes bootstrap
contains environment/closure-repair code; even a CLI invocation may do more than
print a version, so the inventory used source/entry-point inspection instead.
No existing service, agent, scheduled job or editor window was changed.

## Recommended automation design to evaluate

Hermes controller coordinates **two distinct worker roles**, implementer and
reviewer, sequentially. The controller is a logical third role; do not imply that
exactly two model sessions incur all costs. Use existing configured provider/model
routes only after access and budget are checked, not a new provider-selection task.

| Step | Proposed automatic action | Evidence / stop rule |
| --- | --- | --- |
| 1. Freeze task | Select one reviewed bounded task from WORKSTREAMS-AND-PROGRESS; record allowed paths, snapshot hashes, commands, deadlines and remaining gates | No task without a concrete finish condition; no silent authority expansion |
| 2. Implement | One writer works on the approved snapshot, changes code/tests and updates affected ledger rows | Preserve unrelated dirt; do not create a worktree from HEAD and lose accepted uncommitted corrections |
| 3. Review | Fresh reviewer context receives the exact changed snapshot, raw evidence and task contract; independently runs permitted checks read-only | Separate terminal/context is not OS sandboxing; verify actual path restrictions and exact input hashes |
| 4. Correct | Return explicit findings to the writer and review the new submission | Suggested initial controller cap:3 correction rounds per task, then report blocker; never change product time/resource limits |
| 5. Finish/report | Accept only the reviewed slice; update finished/evidence/progress/work-left columns and produce a plain-language user update | No automatic merge/commit/push/issue closure/private replay or hardware start |
| 6. Resume/stop | Stop on repeated defect, uncertain ownership, missing snapshot, budget limit or required human choice; restart only after auditing last side effect | Prove interrupted-run behavior before unattended use; do not assume “background” means durable |

Current public Hermes documentation describes delegation, worker continuation and
worktrees; documentation references differ about background durability. Installed
source revision and an actual interruption/restart pilot must decide what this
installation guarantees. Worktrees are opt-in and may fall back to a shared tree
on unsupported backends. Independent validation needs enforced roles/snapshots,
not merely a prompt telling a second agent to approve the first.

The tool choice is now **selected under user pre-approval**, with a concrete
implementation brief; it is not yet an enabled autonomous loop. User direction
does not mean unbounded retries/spend or removing review gates.
The existing human-relayed skill remains the current workflow until an explicitly
scoped pilot proves automatic relay, artifact ownership, interruption recovery and
reporting. No multi-agent execution is performed in this turn.

## Expanded evaluation tracker

| ID | Recommendation / task | Ideas for MuseBoard | Finished work / evidence | Rough progress | Work left / next actor |
| --- | --- | --- | --- | --- | --- |
| H01 | HVH-02 target preflight | Faster tests; separate client validation; honest hardware comparison | User specs recorded | Research | Check actual CPU/OS/WSL/tools/storage without changing services; implementer |
| H02 | Same-source portable comparison | Quantify speed instead of guessing; identify baseline capacity; choose useful runner | No run | Not started | Agree identical disposable cases/pins and port supervision first |
| H03 | Selected Hermes capability/config check | Reuse tools; remove copy/paste; keep visible progress | Native handoff verified by primary docs/pinned source; old Mac versus newer source distinguished | Choice locked; target config pending | Implement native HVH-02 setup; keep model routes unset until selected |
| H04 | Small disposable implement-review pilot | Automatic feedback transfer; exact-snapshot review; bounded correction loop | Native Kanban review/change transition verified by source, no live run | Next directed implementation | Follow complete HERMES-WINDOWS-IMPLEMENTATION-PROMPT and R01–R08; persistent disposable workspace, no private data |
| H05 | Restart/budget/failure pilot | Resume overnight work safely; avoid endless loops; report real blockers | Not tested | Proposal | Fail/interrupt/restart tests, finite cost/round limits and durable status |
| H06 | Adopt automation for approved ledger tasks | Regular usable-feature updates; less manual relay; retained independent review | Human relay is current | Future | Only after pilot evidence and reviewed integration; do not replace current workflow by declaration |

## Sources and research boundary

Retrieved2026-12-10; these describe upstream capability, not installed-host tests:

- [Microsoft: WSL on Windows Server 2022/2025](https://learn.microsoft.com/en-us/windows/wsl/install-on-server).
- [Hermes: delegation](https://hermesagent.com/docs/user-guide/features/delegation),
  [WSL2 guide](https://hermesagent.com/docs/user-guide/windows-wsl-quickstart),
  [native Windows guide](https://hermesagent.com/docs/user-guide/windows-native).
- [Hermes upstream repository](https://github.com/NousResearch/hermes-agent);
  local inspected files include tools/delegate_tool.py, delegate_tool_config.py
  and delegate_tool_child_run.py at the revision above. Context7 corroborated
  documented context/worktree/limit behavior; it is not a version/runtime proof.

Following AI: update these evaluation rows and the main ledger, distinguish
installed-source evidence from tested unattended behavior, explain usable state
before handoffs, finish with work left/next actor/authority, and pass this rule on.
