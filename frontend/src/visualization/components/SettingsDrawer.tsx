/**
 * Pure generic schema-driven SettingsDrawer (C2-A, UD-01a).
 *
 * Renders ONLY descriptor.configFields + read-only capabilities.engineInternalEffects.
 * Zero hardcoded plugin branches; zero dynamic-norm/smoothing/onset toggles.
 */

import type { ConfigFieldSpec, RendererCapabilities } from "../contracts";

interface SettingsDrawerProps {
  readonly paneId: string;
  readonly configFields: readonly ConfigFieldSpec[];
  readonly config: Readonly<Record<string, unknown>>;
  readonly capabilities: RendererCapabilities;
  readonly onChange: (nextConfig: Record<string, unknown>) => void;
}

export function SettingsDrawer({
  paneId,
  configFields,
  config,
  capabilities,
  onChange,
}: Readonly<SettingsDrawerProps>) {
  function updateKey(key: string, value: unknown) {
    onChange({ ...config, [key]: value });
  }

  return (
    <section
      className="viz-settings-drawer"
      aria-label="Renderer settings"
      data-testid={`settings-drawer-${paneId}`}
    >
      {configFields.length === 0 && (
        <p className="muted">This renderer exposes no configurable settings.</p>
      )}
      {configFields.map((field) => {
        const inputId = `viz-cfg-${paneId}-${field.key}`;
        if (field.type === "boolean") {
          const checked = Boolean(config[field.key]);
          return (
            <label key={field.key} htmlFor={inputId} className="viz-cfg-row">
              <span>{field.label}</span>
              <input
                id={inputId}
                type="checkbox"
                checked={checked}
                onChange={(ev) => {
                  updateKey(field.key, ev.target.checked);
                }}
              />
            </label>
          );
        }
        if (field.type === "enum") {
          const current =
            typeof config[field.key] === "string"
              ? String(config[field.key])
              : (field.options[0]?.value ?? "");
          return (
            <label key={field.key} htmlFor={inputId} className="viz-cfg-row">
              <span>{field.label}</span>
              <select
                id={inputId}
                value={current}
                onChange={(ev) => {
                  updateKey(field.key, ev.target.value);
                }}
              >
                {field.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          );
        }
        const numVal =
          typeof config[field.key] === "number"
            ? Number(config[field.key])
            : field.min;
        return (
          <label key={field.key} htmlFor={inputId} className="viz-cfg-row">
            <span>
              {field.label}
              {field.unit ? ` (${field.unit})` : ""}
            </span>
            <input
              id={inputId}
              type="number"
              min={field.min}
              max={field.max}
              step={field.step}
              value={numVal}
              onChange={(ev) => {
                const parsed = Number(ev.target.value);
                if (Number.isFinite(parsed)) {
                  updateKey(
                    field.key,
                    Math.min(field.max, Math.max(field.min, parsed)),
                  );
                }
              }}
              onBlur={(ev) => {
                const parsed = Number(ev.target.value);
                const safe = Number.isFinite(parsed)
                  ? Math.min(field.max, Math.max(field.min, parsed))
                  : field.min;
                updateKey(field.key, safe);
              }}
            />
          </label>
        );
      })}

      {capabilities.engineInternalEffects.length > 0 && (
        <div className="viz-engine-disclosures">
          <strong>Engine-internal behavior (read-only):</strong>
          <ul>
            {capabilities.engineInternalEffects.map((effect) => (
              <li key={effect} className="viz-caveat">
                {effect}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
