# Terminology and naming conventions

The author's series uses labels for supervised targets and features for inputs,
but we found no formal naming-convention guide in the reviewed articles or pinned
repository. The conventions below are MuseBoard decisions informed by the study,
not rules attributed to the author. Existing public fields remain compatible.

## Words to use consistently

| Term | Meaning here | Example / existing contract |
| --- | --- | --- |
| Recording / capture | A stored run of signal data, distinct from merely being connected. | `Capture`, `capture_id`, private `samples.ndjson`. |
| Sample frame | One decoded time position containing values for the available channels. | “3,048 frames across four channels,” not 3,048 electrodes. Current UI says samples. |
| Channel | One named measurement stream, not proof of good electrode contact. | TP9, AF7, AF8, TP10. |
| Event marker / point marker | A timestamped annotation identifying an interesting moment. | `kind: "point"`; **Mark point**. |
| Activity label | The primary name assigned to a marker or paired range. It describes the observation; it is not an inferred result. | `label: "invisible_light_manipulation"`. |
| Additional tag / context tag | Another descriptor attached to that same marker. Tags can describe context or another simultaneous observation. | `tags: ["incantation_observation", "self_reported_exhaustion"]`. |
| Time range / interval | A start and end joined by one identity. An open range lacks an end. | `range_start`, `range_end`, shared `range_id`. |
| Annotation | Umbrella term for the marker, its time, labels/tags and revisions. | Corrected point plus preserved original click time. |
| Preset | A reusable suggested label and description. Selecting it only changes a draft. | `config/observation-activities.json`. |
| Feature | A calculated input/summary derived from signal data. | Per-channel relative alpha; not a raw electrode reading. |
| Class / target | The outcome a future supervised classifier is trained to predict. | Left/right/neither in the article. Our observation tags are not automatically valid training classes. |
| Classifier / model | A trained predictor. | The article's random forest; no such predictor is installed in this first pass. |
| Review / derived report | Saved exploratory calculations tied to source and marker snapshots. | `algorithm_version`, `source_sha256`, immutable report ID. |
| Relative alpha | 8–13 Hz power divided by 1–40 Hz power in our configured method. | Frequency-content fraction, not a calmness score. |

“Put a tag at this moment” is understandable conversationally. In the API, the
precise operation is **create a point marker with a label and optional tags**.
“Label this activity from beginning to end” means **create a labeled range**.
Neither requires changing your chosen activity names.

## Identifiers and files

- Stable activity/tag IDs use lower-case `snake_case`: `incantation_observation`.
  Keep the preset ID identical in configuration, exports and observation filenames.
- Use the existing API names `capture_id`, `range_id`, `at_seconds`, `clicked_at`,
  `received_at` and `tags`. Do not silently rename legacy fields to improve wording.
- Preserve original click time and revision history; a correction is not a new
  physical measurement. `at_seconds` is relative to recording start.
- Continue Python `snake_case` modules and React `PascalCase` components. Group
  analysis in `backend/analysis/` and review UI in `frontend/src/observations/`.
- Private manual notes may use
  `recordings/<capture-id>/observations/incantation_observation.md`; these are not
  automatically created. Public label pages contain definitions, not real EEG.
- Source reuse comments say **dependency call**, **adapted pattern**, or
  **research reference**, with URL/revision where relevant. Numbered upstream
  experiment scripts are historical names, not our product architecture.

## Representation and timing

Always distinguish raw samples, processed/log-band fields, PSD and relative-power
fractions. Their rates/units are not interchangeable. State nominal sample rate
separately from measured clock accuracy; event receipt time differs from the
user's click and from the physical event. Never call a preview line a validated
contact measurement or an activity detector.

[Workflow diagrams](WORKFLOWS.md) · [Operator guide](../../observations/README.md) ·
[Existing code standards](../../CODE_STANDARDS.md).
