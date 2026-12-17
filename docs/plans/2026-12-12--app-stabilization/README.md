# App stabilization — scan and saved history

User request2026-12-12: small direct stabilization pass, then one independent
review with reciprocal copyable prompts. Separate from DOE-91/Hermes delivery.

## Accepted correction and current roles

S01–S04 are **accepted for the bounded software correction**, per independent
review2026-12-12T22:56:52-06:00 in REVIEW-FEEDBACK.md. Independent results:
31/31 component tests,7/7 synthetic browser cases, frontend checks/build passed;
all23 recordings preserved. This is not whole-app or physical acceptance.

Latest user clarification: **this conversation is reviewer/coordinator; the other
agent is implementer**. Dispatch by those roles and return reciprocal filled
prompts; do not address this conversation as the worker. Earlier entries retain
the roles actually performed at the time. This conversation authored the earlier
fixes; checking the counterpart's evidence is not a second independent acceptance
of its own application code.

## Current usable state

Main-checkout services at **http://127.0.0.1:5175** (API8002) were deliberately
**stopped after independent verification**. That URL is not a currently running
app claim. Review receipts confirm23 saved recordings and23 existing sample files. Use Acquisition & Capture →
Recording and markers → Saved recording; headband connection is unnecessary to
review saved history. Actual private waveform rendering was not inspected.
The separate5173/8000 instance belonged to museboard-doe-83 and exposed zero
recordings at review; it was preserved. No service state was rechecked in this
documentation-only pass. Do not mistake that address for the current source/data.

First live scan returned zero devices while Bluetooth reported on. After the user
reset Bluetooth and confirmed headband power, the authorized retry discovered
**one Muse headband** in8.88s. This is a historical discovery receipt, not a fresh
scan or a guarantee of current availability; connection/decoded EEG were
not exercised. No recordings/markers were created or edited. No automatic
reconnect policy added.

## Small software corrections

- Independent startup reads: a failed run-history request no longer discards
  successful runtime readiness and disables Scan. Errors remain visible.
- Visible scan progress and actionable empty-result guidance.
- Saved-recording count and explicit wrong-checkout/database hint for empty history.
- Vite strictPort avoids silently shifting to another frontend port on collision.

No acquisition/parser, storage schema, visualization, NiceGUI or Lichtblick changes.
No dependency installs/upgrades, agents, commits or pushes. Preserve prior dirty
DOE-91 documentation and all private data/active sessions.

## Resume / process ownership

Historical service PIDs/logs are in ignored `.artifacts/app-stabilization-2026-12-12/`.
Verify PID executable/start identity before stopping anything; old server instances
are outside this pass. PIDs are evidence, not current ownership authority. For a
future user-directed start, first check ports/ownership, then use the explicit
paths below from /Users/joshc/develop/museboard in two terminals. These commands
are retained instructions; no service is started by this documentation closeout:

```bash
MUSEBOARD_DB="$PWD/data/museboard.sqlite" MUSEBOARD_RECORDINGS_ROOT="$PWD/recordings" uv run uvicorn backend.main:app --host 127.0.0.1 --port 8002 --ws websockets-sansio
```

```bash
nvm use
MUSEBOARD_API=http://127.0.0.1:8002 npm run dev:frontend -- --port 5175 --strictPort
```

Read [author response](IMPLEMENTER-RESPONSES.md), then independently review the
exact submitted files/results. Follow repository instructions and the
[review skill](../2026-12-08--human-relayed-feature-review-skill/draft-skill/human-relayed-feature-review-alpha/SKILL.md)
and its handoffs reference. Append findings to [reviewer log](REVIEW-FEEDBACK.md).
Do not invent an accepted whole-app reliability claim from this small correction.

The broader9/10 browser failure remains recorded at
`e2e/visualization-phase5.spec.ts:188` (expected AF8-AF7); focused7/7 does not
supersede it. Connection/decoded EEG and earlier validation gates remain open.

Next: implementer checks this documentation closeout only and returns one filled
prompt to this reviewer/coordinator. No corrective application work or runtime
rerun is requested. After documentation verification, this bounded correction is
closed; further start/live testing or visualization work requires its applicable
user direction. Both roles explain usable state, actual progress, work left and
next actor/authority before their single reciprocal prompt. Acceptance grants no
broader authority.
