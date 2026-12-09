# Recording and daily context notes — scoping and design notes

Status: **draft / planning only (implementation not yet selected or approved)**.

## Origin and references

Tracked in [UPCOMING_FIXES.md](../../../UPCOMING_FIXES.md#L37-L38) under
*Proposed features and UX spikes*:

> Recording and daily context notes: evaluate and design a lightweight way to
> capture free-form context notes (e.g., sleep state, mood, cognitive style)
> that can apply to an entire recording session, to the day as a whole, or both,
> without drifting into a full journaling app.

## Problem description and motivating example

Existing capture markers handle **point-in-time** and **paired start/end range**
observations inside a recording. However, some useful context applies much more
broadly—either to an **entire recording session** or across **the whole day**:

- **Day-level context example:** *"Today I am sleep-deprived on my second day,
  and my thinking/expression feels very free-flowing and LLM-friendly rather
  than standard conversational English—fast-moving, heavily punctuated, and
  functional for my own mind."*
- **Session-level context example:** A specific mood, focus, or mental state
  that characterizes *this* recording window, even though it may shift later in
  the same day.

### Attached reference artifact & planned capture note (`2026-12-08 ~06:39 CST`)

- **Reference file:** [ChatGPT_Explaining-Vector-Dimensions_20261208-0600.pdf](ChatGPT_Explaining-Vector-Dimensions_20261208-0600.pdf)
- **Timestamped note (`2026-12-08 06:39 CST`):** Captured as an example of the
  free-flowing, LLM-friendly prompt style described above. An earlier recording
  was not possible because the headband needed recharging (also reinforcing why
  the [headband battery indicator](../2026-12-08--headband-battery-indicator/PLAN.md)
  is useful). A follow-up recording is planned close to this date/time
  (`2026-12-08 ~06:39 CST`) once the headband is charged, rereading one or more
  of the enjoyable prompts from this PDF to see whether similar cognitive
  states/brainwave patterns can be recreated and captured.

### Scope guardrail

- Keep the capture experience lightweight and fast during or around recording.
- Do **not** lock into a specific UI or data model yet.
- Avoid over-building a full standalone journaling application unless a later,
  reviewed design explicitly calls for it.

## Candidate patterns to evaluate (concise suggestions)

1. **Single note box with scope checkboxes (session and/or day)**
   - Provide one quick note input with explicit scope checkboxes such as
     `Apply to this recording` and `Apply to today`.
   - Keeps the UI minimal while letting a single note cover a session, the
     whole day, or both—without forcing the user to decide between two separate
     screens.

2. **Two lightweight fields: Session note + optional Daily context**
   - Give every recording an editable **session note** (usable before, during,
     or retrospectively after capture, consistent with existing marker editing).
   - Pair it with an optional, collapsible **"Today's context"** note keyed by
     local date (`YYYY-MM-DD`) so recurring day-level factors (like sleep
     deprivation) do not have to be retyped for every recording that day.

3. **Timestamped entries vs. snapshot-on-recording (key data-contract question)**
   - Mood and energy can change between a morning recording and an evening
     recording on the same day.
   - If a day-level note is edited later, decide whether each recording keeps a
     **snapshot** of the day context at capture time (or links to timestamped
     note entries) rather than silently mutating what was recorded earlier.

## Guardrails and compatibility

- **Privacy & storage:** Personal context notes stay strictly in ignored local
  storage alongside captures/markers and must never enter Git, fixtures, or
  shared mirrors.
- **Backward compatibility:** Preserve existing capture, marker, and export
  contracts; treat context notes as an additive, optional layer (with edit
  history or timestamps if later modified).

## Next steps

- [ ] Compare the candidate scoping patterns above (checkbox-scoped notes vs.
      session + daily fields, and snapshot vs. live-linked day context).
- [ ] Decide how notes surface during capture, in reopened observation reports,
      and in offline exports.
- [ ] Review and approve the chosen design before implementation.
