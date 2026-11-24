/** First-party observation naming; one preset source shared across labeling UI.
 * Source: user-defined activities in config/observation-activities.json.
 * Related: ActivityLabels, useCaptureController and backend/capture/models.py.
 */
import catalog from "../../../config/observation-activities.json";

export const OBSERVATION_CATALOG = catalog;
export const OBSERVATION_PRESETS = catalog.map((item) => item.id);
export const DEFAULT_ACTIVITY = "Interesting";
export { observationTags, formatObservationTags } from "./tag-input";
