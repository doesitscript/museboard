/** First-party CSV-style observation metadata editor; preserves comma-bearing labels.
 * Related: ActivityLabels, MarkerEditor and backend/capture/models.py.
 */
export function formatObservationTags(tags: string[]): string {
  return tags
    .map((tag) =>
      tag.includes(",") || tag.includes('"')
        ? `"${tag.replaceAll('"', '""')}"`
        : tag,
    )
    .join(", ");
}

interface FieldState {
  current: string;
  quoted: boolean;
  closed: boolean;
}

function readQuote(value: string, index: number, state: FieldState): number {
  if (state.quoted && value[index + 1] === '"') {
    state.current += '"';
    return 1;
  }
  if (state.quoted) {
    state.quoted = false;
    state.closed = true;
    return 0;
  }
  if (state.current.trim() || state.closed)
    throw new Error(
      "Use quotes around an observation label containing quotes.",
    );
  state.quoted = true;
  state.current = "";
  return 0;
}

function fields(value: string): string[] {
  const result: string[] = [];
  const state: FieldState = { current: "", quoted: false, closed: false };
  for (let index = 0; index < value.length; index++) {
    const char = value[index];
    if (char === '"') index += readQuote(value, index, state);
    else if (char === "," && !state.quoted) {
      result.push(state.current.trim());
      state.current = "";
      state.closed = false;
    } else if (state.closed && char.trim())
      throw new Error("Use a comma after a quoted observation label.");
    else if (!state.closed) state.current += char;
  }
  if (state.quoted)
    throw new Error("Close the quote around the observation label.");
  result.push(state.current.trim());
  return result.filter(Boolean);
}

export function observationTags(value: string): string[] {
  const tags = [...new Set(fields(value))];
  if (tags.length > 12)
    throw new Error("Use at most 12 additional observation labels.");
  if (tags.some((tag) => tag.length > 200))
    throw new Error("Each observation label is limited to 200 characters.");
  return tags;
}
