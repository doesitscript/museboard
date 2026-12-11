# Harness decision: Hermes on HVH-02, accessed over SSH

## Decision and approval

**Selected: Hermes Agent**, deployed on **HVH-02 / Windows Server 2025**, accessed
from the user's workstation through SSH and, where verified, Cursor's remote
workspace/terminal. Models/providers will be chosen later. This is a harness
selection and implementation brief, not a claim that the deployment is running.

The user pre-approved locking the choice if agent communication/handoff is an
actual designed feature. That condition is met at the documentation/source level:
Hermes provides native delegation and a native durable implementer/reviewer task
flow. No repeat approval of this tool selection is needed. The next AI is asked
to implement and verify the selected solution; this AI only researches and writes
the requested handoff. Target-host tests and model-backed checks remain undone.

Recommend **Hermes Kanban's built-in review lane** as the initial durable workflow.
Keep [Hermes delegation](https://hermesagent.com/docs/user-guide/features/delegation)
as an explicitly available alternative for shorter parent/child tasks. The user
should not copy intermediate implementer/reviewer messages between chats. One
initial implementation prompt is a bootstrap, not the ongoing transport.

## Candidates, in requested evaluation order

“Aer” is provisionally interpreted as **Aider**, the tool found in the prior Mac
inventory. If the user meant a different product, correct that candidate label;
it does not undo the Hermes selection. Installations observed on the Mac do not
establish that any of these tools is installed/configured on HVH-02.

| Priority / tool | Relevant designed capability | Separate context / workspace | Automatic handoff fit | Decision / remaining check |
| --- | --- | --- | --- | --- |
| 1. Hermes Agent | Native delegation plus native task review/change-request transitions | Fresh child conversations/terminals; task workspaces and optional worktrees; these are not an OS sandbox | Native task state can route writer → reviewer → writer; no human relay required by design | **Selected under conditional pre-approval**; prove native Server 2025 deployment, exact snapshot and full loop |
| 2. Aider (“Aer”, assumed) | Architect/editor two-model mode; scriptable CLI | Architect/editor stages are not by themselves an independent verifier; separate processes need explicit workspace/role handling | Useful coding-worker/fallback option; cited features do not establish the durable independent review loop required here | Evaluate second if Hermes target checks fail or a worker comparison is useful; no installation/model choice implied |
| Codex CLI | Previously found on Mac; candidate coding/review worker | Actual selected runtime/session behavior must be verified | A worker option, not automatic proof of cross-client handoff | Optional later adapter; no provider/model selected |
| Claude Code | Previously found on Mac; candidate CLI worker | Fresh reviewer invocation and path policy need verification | Could serve as a worker through a proven controller | Optional; access/version/model unverified |
| Gemini CLI | Previously found on Mac | Process/session and snapshot policy need verification | Could serve as a worker through a proven controller | Optional; not proof of Antigravity automation |
| Antigravity (`agy`) | Launcher previously found on Mac | Separate UI alone does not relay tasks or enforce review ownership | No validated hands-free pairing in this task | Not selected as controller |
| Cursor | User-facing editor and SSH/terminal access | Cursor session is distinct from server-side Hermes workers | Interface to the selected workflow, not its agent-message transport | Keep as access/editor option; verify remote Windows editor support instead of assuming it |
| Existing multiagents broker | Earlier skill describes a possible orchestration endpoint | Endpoint/runtime availability remains unverified | Could be an alternative controller if actually deployed | Not required for the selected native Hermes approach; do not build another broker first |

## Capability verification: what is established

Primary references:

- [Hermes Kanban](https://hermesagent.com/docs/user-guide/features/kanban): native
  task board, reviewer transitions, dispatcher and durable task/run records.
- [Hermes delegation](https://hermesagent.com/docs/user-guide/features/delegation):
  fresh-context child tasks, completion return, steering and optional worktrees.
- [Aider chat modes](https://aider.chat/docs/usage/modes.html) and
  [scripting](https://aider.chat/docs/scripting.html): architect/editor and
  scriptable operations; not evidence of an independent acceptance loop.

Pinned source inspected at upstream revision
**a5b0384e34329858960853aeb510ac774006f449**:

- [tools/kanban_tools.py](https://github.com/NousResearch/hermes-agent/blob/a5b0384e34329858960853aeb510ac774006f449/tools/kanban_tools.py):
  registered `kanban_request_review` / `kanban_request_changes` handlers.
  The former calls the board's review transition with reviewer/summary/artifacts;
  the latter calls its change-request transition and returns implementer routing.
- [tests/tools/test_kanban_tools.py](https://github.com/NousResearch/hermes-agent/blob/a5b0384e34329858960853aeb510ac774006f449/tests/tools/test_kanban_tools.py):
  inspected reviewer-profile and worker-ownership cases. These upstream tests
  were read, not executed on HVH-02.
- [Pinned Kanban documentation](https://github.com/NousResearch/hermes-agent/blob/a5b0384e34329858960853aeb510ac774006f449/apps/docs/content/en/user-guide/features/kanban.md)
  and [Windows installer](https://github.com/NousResearch/hermes-agent/blob/a5b0384e34329858960853aeb510ac774006f449/scripts/install.ps1)
  were retrieved read-only. Capture actual installation revision/artifact hashes
  in the target receipt; do not install a moving `main` silently.

This revision is the researched source candidate, not a claim that all its
features have passed our Windows tests or that the current stable release is
identical. If the implementer chooses a packaged release, prove it contains the
required handlers/review lane and pin its version/hash. Hermes is locked as the
tool; pinning/verifying an appropriate artifact is implementation work, not a new
tool-selection question for the user.

Important version distinction: the Mac installation inspected earlier is revision
**bf0203a794a07aac3ff764972ab9087baa4e4f4e**. Its delegation control action set
contains list/steer/stop; it does not establish newer documented `continue`
behavior. Do not use current online docs as proof of that older installation.
Do not upgrade or repair the Mac instance as part of deploying to Windows.

## Recommended server-side flow

Native handoff capability does not itself prove that every task must receive an
independent review. Enforcing/validating that policy and rejecting writer-only
completion is part of the implementation/pilot contract. The source-backed
selection is not a claim that this complete policy already runs on HVH-02.

```text
User at Cursor / SSH terminal
  → HVH-02 native Windows Hermes dispatcher + persistent task board
    → implementer role, explicit task + approved snapshot + writable work area
    → native request-review transition + preserved artifacts/test receipt
    → fresh reviewer role, exact submitted snapshot + permitted verification
       → request changes: routed back to the implementer automatically
       → accept: verified task outcome + progress update, then stop
```

Use one writer at a time and a separate reviewer context/run. A dispatcher is a
control role, not necessarily a third model; record actual model calls/cost if
the implementation uses an additional AI coordinator. Separate agents may later
use the same or different selected models. Model choice is not required to record
this architecture; it is required before any live model-backed pilot can pass.

Named roles/profiles and a dedicated persistent pilot directory are recommended.
Do not use a scratch workspace whose automatic cleanup discards review evidence.
Do not assume a worktree from HEAD contains accepted uncommitted MuseBoard work.
Do not adopt automatic commit/archive behavior without reconciling the no-commit
boundary. Explicit snapshot/copy + preservation is an acceptable initial workspace
strategy if the selected built-in worktree path cannot satisfy that boundary.

## SSH and Cursor: important distinction

SSH is the user's remote access transport. **Hermes itself runs on HVH-02 with
its local terminal backend.** Do not accidentally configure Hermes's own terminal
backend as `ssh` merely because the user connected over SSH: that is a different
architecture, and some documented worktree support is local-backend-only.

Microsoft lists OpenSSH support for Windows Server 2025. Verify existing host
configuration, account, default shell and allowed paths; do not print keys or
replace the site's SSH policy. Verify the actual Cursor Remote SSH extension/
version can edit this Windows target. If it cannot, report the limitation and use
the working SSH terminal path while proposing a concrete editor alternative;
do not claim that terminal access is a tested remote editor workspace.

A disconnectable SSH session is not itself a durable service. The implementation
must provide a scoped, inspectable start/status/stop mechanism and prove its
behavior when the SSH client disconnects and reconnects. A dedicated Windows
Scheduled Task is a candidate; select the least intrusive mechanism that works.
No unrelated services, firewall exposure, login profiles or existing windows are
changed by this document. Optional dashboard access stays loopback/tunneled.

## Native Windows is now the target, not a silent WSL substitution

The user specifically wants this attempt on Windows. Start with **native Windows
Server 2025**. The Hermes native guide describes Windows10/11; Server 2025 runtime
compatibility remains a required target check, not a presumed supported result.
WSL remains a documented fallback option only if a concrete blocker is reported
and the user directs that alternative; WSL results are Linux results, not native
Windows acceptance.

The macOS-specific MuseBoard supervisor is now a **required blocking readiness
item**, not a footnote. Resolve all applicable items in
[WINDOWS-READINESS-CHECKLIST](WINDOWS-READINESS-CHECKLIST.md) before claiming the
workflow ready for unattended MuseBoard work. Preserve F05–F09 behavior and limits;
do not repair portability by skipping ownership/cleanup verification.

## Decision and implementation status

| Item | Finished / evidence | Rough progress | Work left / next actor |
| --- | --- | --- | --- |
| Required communication capability | Primary docs + pinned native handler source inspected | Selection condition verified by design/source | No need to ask again whether to select Hermes |
| Selected harness / workflow | Hermes locked; Kanban review flow recommended; delegation option retained | Decision recorded | Implementer uses dedicated installation/workspace on HVH-02 |
| Aider comparison | Official architect/editor/script docs assessed | Secondary candidate evaluated at feature level | Optional worker evaluation; clarify “Aer” only if it meant another product |
| Windows access/platform | User target and SSH/Cursor arrangement recorded | Target runtime unverified | W01–W10 preflight/port/cleanup evidence required |
| Model routes | User explicitly deferred choice | Pending later model selection | Do setup/static checks without inference; do not silently inherit a model or select a paid route |
| Live automatic review | No agents launched and no host deployment in this pass | Not run | Writer → reviewer → changes → writer → fresh review → accepted, without manual relay |
| Unattended readiness | Requirements specified | Not accepted | SSH disconnect, interruption, budget and ownership gates; exact receipt before claiming hands-free |

The [implementation prompt](HERMES-WINDOWS-IMPLEMENTATION-PROMPT.md) is the complete
handoff to the next AI. Harness implementation is now the immediate priority;
C01–C06 remains directed but follows the Windows/harness readiness work. No model,
GPU runtime or database is selected by the harness decision.

Following AI: update this decision/status table and required checklist; explain
usable state, actual progress, work left, next actor and authority before handoffs,
then pass the same reporting discipline to its successor.
