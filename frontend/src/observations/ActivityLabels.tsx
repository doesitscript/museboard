/** Activity observations: editable presets plus additional labels; no automatic classification.
 * Source: user request; related config/observation-activities.json and capture marker tags.
 * Run/contract: docs/brain-model-research/FIRST-PASS-IMPLEMENTATION.md.
 */
import "./observations.css";
import {
  OBSERVATION_CATALOG,
  observationTags,
  formatObservationTags,
} from "./activities";

export default function ActivityLabels({
  label,
  tags,
  setLabel,
  setTags,
}: Readonly<{
  label: string;
  tags: string;
  setLabel: (value: string) => void;
  setTags: (value: string) => void;
}>) {
  const parsed = parseInput(tags);
  return (
    <>
      <label>
        Activity preset
        <select
          value={
            OBSERVATION_CATALOG.some(
              (item) => item.category === "activity" && item.id === label,
            )
              ? label
              : ""
          }
          onChange={(event) => {
            setLabel(event.target.value || "Interesting");
          }}
        >
          <option value="">Custom / neutral observation</option>
          {OBSERVATION_CATALOG.filter(
            (item) => item.category === "activity",
          ).map((item) => (
            <option key={item.id} value={item.id}>
              {item.id}
            </option>
          ))}
        </select>
      </label>
      <label>
        Marker label
        <input
          list="observation-label-presets"
          value={label}
          maxLength={200}
          onChange={(event) => {
            setLabel(event.target.value);
          }}
        />
      </label>
      <label>
        Additional observation labels
        <input
          list="observation-label-presets"
          value={tags}
          maxLength={2400}
          placeholder="incantation_observation, self_reported_exhaustion"
          onChange={(event) => {
            setTags(event.target.value);
          }}
        />
      </label>
      <datalist id="observation-label-presets">
        {OBSERVATION_CATALOG.map((item) => (
          <option key={item.id} value={item.id} label={item.description} />
        ))}
      </datalist>
      <small>
        Choose or type an activity. Additional labels are comma-separated (up to
        12).
      </small>
      {parsed.error && <p aria-live="polite">{parsed.error}</p>}
      <fieldset className="observation-presets">
        <legend>Available additional observation labels</legend>
        {OBSERVATION_CATALOG.map((item) => (
          <label key={item.id}>
            <input
              type="checkbox"
              aria-label={`Add label ${item.id}`}
              disabled={parsed.error !== null}
              checked={parsed.tags.includes(item.id)}
              onChange={(event) => {
                const next = event.target.checked
                  ? [...parsed.tags, item.id]
                  : parsed.tags.filter((tag) => tag !== item.id);
                setTags(formatObservationTags(next));
              }}
            />
            <span>
              <strong>{item.id}</strong>
              <small>{item.description}</small>
            </span>
          </label>
        ))}
      </fieldset>
    </>
  );
}

function parseInput(value: string): { tags: string[]; error: string | null } {
  try {
    return { tags: observationTags(value), error: null };
  } catch (error) {
    return {
      tags: [],
      error:
        error instanceof Error ? error.message : "Invalid observation labels",
    };
  }
}
