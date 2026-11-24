# Observation labels and notes

The authoritative selectable preset list is
[`config/observation-activities.json`](../../../config/observation-activities.json).
The UI renders these IDs/descriptions in its editable dropdown and additional-label
checkboxes. Custom labels are also permitted. Additional labels are bounded to 12;
quote a label containing a comma, for example `"movement, uncertain"`.

| Preset / definition and notes | Purpose |
| --- | --- |
| [invisible_light_manipulation](invisible_light_manipulation.md) | The user's named activity; no mechanism/outcome is assumed. |
| [incantation_observation](incantation_observation.md) | The user's reported vocalization pattern and subjective experience. |
| [self_reported_exhaustion](self_reported_exhaustion.md) | Self-described context that may accompany another activity. |
| [movement_observed](movement_observed.md) | An observed signal-confound/context annotation. |

These pages retain general definitions and follow-up questions. Keep actual
capture-specific observations private under
`recordings/<capture-id>/observations/<preset-id>.md`; this is a manual naming
convention, not automatic note creation or an inference feature.

Suggested note fields: capture ID, range/marker ID and revision, observation time,
label(s), what was directly observed or reported, source (self-report/observer),
context/movement, saved review ID, and any later interpretation with method/version
and uncertainty. Separate the observation from an analysis-derived hypothesis.
No real biosignal values belong in these tracked pages. [Workflow](../README.md).
