# Handoff templates

Use the matching template and fill every field from current evidence before
presenting a fenced prompt. Adapt commands to the target repo; don't hard-code
MuseBoard's runtime versions or checks. Keep enough bootstrap rules in each
prompt that a fresh counterpart can operate, while linking detailed instructions.

## Reviewer → implementer: first handoff

```text
Work on [feature] in [absolute repository]; feature packet: [absolute folder].
You are the implementer; [reviewer harness] is the independent reviewer.
The user carries prompts between us. Read [absolute SKILL.md path], its handoff
reference, repo AGENTS/instructions, [plan/spec paths], standing instructions in
[feedback log], and reviewer Cycle [NNN] at [exact timestamped section].

Current authority: [design refinement OR exact approved implementation slice,
with approval source]. Binding user decisions: [IDs/meaning or none].
Do: [concrete work/findings, required outcomes and relevant paths].
Preserve: [accepted behavior, unrelated edits and protected resources].
Verify: [appropriate proving checks and allowed environment; deferred checks].
Excluded from this handoff: [only actual scope/permission boundaries].

Append a timestamped response to Cycle [NNN] in [implementer response log].
For each finding report addressed/partially_addressed/disputed_with_evidence/
blocked, actual changed files, checks/results, skipped work and remaining gaps.
Do not edit the reviewer log or declare reviewer acceptance. Work only within
the user's existing authority; neither AI's approval expands it.

End your chat response with one fenced, ready-to-copy prompt for the reviewer.
It must name your exact response section, IDs, changes, evidence, unresolved
items and decisions; ask for independent inspection and scoped verification,
an appended Cycle [next NNN] review, and the next implementer handoff.
```

## Reviewer → implementer: subsequent correction

```text
Continue [feature] in [repo], packet [folder], as implementer.
Read [SKILL.md], repo instructions, binding decisions, current plan/specs,
reviewer Cycle [NNN] at [exact feedback log section], and your prior response
at [exact response log section]. Existing authority: [scope + approval source].

Reviewer dispositions: [resolved IDs / remaining IDs and reasons].
Correct [remaining IDs + concise concrete corrections]. Preserve [accepted
invariants]. Independently reproduce/check [specific behavioral cases].
Do not repeat obsolete work or broaden the authorized scope.

Run [scoped checks], retain failed attempts and evidence limitations, and
reconcile plan/status text honestly. Append your per-ID response to [log].
Do not edit reviewer history. End with a filled reviewer return prompt naming
the new response section and requesting Cycle [next NNN] review/handoff.
```

## Implementer → reviewer: report and verification request

```text
Independently review [feature / exact phase] in [repo], packet [folder].
Read [SKILL.md], repo instructions, reviewer Cycle [NNN] at [feedback section],
current [plan/spec paths], and my response at [response log + exact section].

I addressed [IDs]. Changed: [files and concise behavior changes].
Checks: [commands, outcomes, evidence paths; skipped checks and reasons].
Open/disputed items: [IDs and concrete gaps, or none claimed by author].
Binding decisions/current authority: [IDs + scope/approval source].
User decisions needed: [genuine outstanding choices, or none].

Inspect actual current files/diffs/production behavior and independently run
[appropriate proving checks]. Preserve [protected state] and distinguish
mocked/portable/live evidence. Do not change application code as reviewer.
Append Cycle [next NNN] with per-ID dispositions to [feedback log], preserving
history, then end with the next copyable implementer prompt. If the reviewed
scope is ready, identify remaining gates; acceptance is not user authorization
for the next phase. Do not start unapproved work.
```

## Reviewer → counterpart: approval gate or closeout

```text
Read reviewer Cycle [NNN] at [feedback log + exact section] for [feature/repo].
Disposition: [design ready for user implementation approval OR explicit scope
accepted, with the actual remaining gates]. [Next scope] has no user approval
recorded; this handoff does not grant it. [If approval already exists, name its
source and give a bounded next-slice handoff instead of asking again.]

[Authorized documentation closeout, if needed: exact status/receipt updates.]
Preserve reviewer history and accepted decisions. Report any closeout edits
in [response log]. Wait for the user's explicit decision before dependent work.
```

For a genuinely finished authorized feature, state `accepted`, list any real
residual limitations, and set next actor to `user` (or `none` if no action is
needed). Don't manufacture another implementation task merely to continue the
loop. Human relay is optional at closeout; the final prompt may be an explicit
"no further changes; wait for the next user request" handoff.
