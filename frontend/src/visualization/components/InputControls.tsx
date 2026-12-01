/**
 * Per-pane input source & quick-cycle channel/aggregation picker (C3-A, UD-01a).
 */

import { CHANNEL_MODE_PRESETS } from "../channel-modes";
import type {
  IncompatibleInputError,
  VisualizationSourcesInventory,
} from "../contracts";
import type { PaneSlotSelection } from "../experiment-serializer";

export interface SecondarySlotControl {
  readonly slotId: string;
  readonly label: string;
  readonly sourceValue: string;
  readonly channelModeId: string;
}

interface InputControlsProps {
  readonly paneId: string;
  readonly inventory: VisualizationSourcesInventory | null;
  readonly sourceValue: string;
  readonly channelModeId: string;
  readonly allowSpectralPowerMean: boolean;
  readonly incompatibleError: IncompatibleInputError | string | null;
  readonly primarySlotLabel?: string;
  readonly secondarySlots?: readonly SecondarySlotControl[];
  readonly onSourceChange: (value: string) => void;
  readonly onChannelModeChange: (modeId: string) => void;
  readonly onSecondarySlotChange?: (
    slotId: string,
    patch: Partial<PaneSlotSelection>,
  ) => void;
  readonly onSwapSlots?: () => void;
}

function formatInputError(
  incompatibleError: IncompatibleInputError | string | null,
): string | null {
  if (incompatibleError === null) return null;
  if (typeof incompatibleError === "string") return incompatibleError;
  return `${incompatibleError.code}: ${incompatibleError.message} (expected ${incompatibleError.expected}, got ${incompatibleError.actual})`;
}

export function InputControls({
  paneId,
  inventory,
  sourceValue,
  channelModeId,
  allowSpectralPowerMean,
  incompatibleError,
  primarySlotLabel,
  secondarySlots,
  onSourceChange,
  onChannelModeChange,
  onSecondarySlotChange,
  onSwapSlots,
}: Readonly<InputControlsProps>) {
  const modes = allowSpectralPowerMean
    ? CHANNEL_MODE_PRESETS
    : CHANNEL_MODE_PRESETS.filter((m) => m.id !== "spectral_power_mean");

  function cycleNextChannel() {
    const idx = modes.findIndex((m) => m.id === channelModeId);
    const next = modes[(idx + 1) % modes.length];
    onChannelModeChange(next.id);
  }

  const derivedOutputs = (inventory?.active_outputs ?? []).filter(
    (o) => o.resource_kind === "transform",
  );
  const errorText = formatInputError(incompatibleError);
  const sourceOptions = (
    <>
      <option value="live">
        {inventory?.live
          ? `Live EEG (${inventory.live.run_id})`
          : "Live EEG (inactive)"}
      </option>
      {(inventory?.captures ?? []).map((cap) => (
        <option key={cap.capture_id} value={`capture:${cap.capture_id}`}>
          Capture: {cap.capture_id} ({cap.sample_count} samples)
        </option>
      ))}
      {derivedOutputs.flatMap((out) =>
        Object.keys(out.output_ids).map((outId) => (
          <option
            key={`${out.stream_output_key}:${outId}`}
            value={`derived:${out.stream_output_key}|${outId}`}
          >
            Derived: {out.label} ({outId})
          </option>
        )),
      )}
    </>
  );

  return (
    <div className="viz-input-bar">
      <label className="viz-compact-label">
        <span>{primarySlotLabel ?? "Source"}</span>
        <select
          aria-label="Pane input source"
          data-testid={`pane-source-${paneId}`}
          value={sourceValue}
          onChange={(ev) => {
            onSourceChange(ev.target.value);
          }}
        >
          {sourceOptions}
        </select>
      </label>

      <label className="viz-compact-label">
        <span>Channel / Mix</span>
        <div className="viz-inline-actions">
          <select
            aria-label="Channel or aggregation mode"
            data-testid={`pane-channel-${paneId}`}
            value={channelModeId}
            onChange={(ev) => {
              onChannelModeChange(ev.target.value);
            }}
          >
            {modes.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="viz-icon-btn"
            aria-label="Quick-cycle channel"
            title="Cycle channel/mode"
            data-testid={`pane-cycle-${paneId}`}
            onClick={cycleNextChannel}
          >
            ↻
          </button>
          {onSwapSlots && secondarySlots && secondarySlots.length > 0 && (
            <button
              type="button"
              className="viz-icon-btn"
              aria-label="Swap left and right slots"
              title="Swap left and right slots"
              data-testid={`pane-swap-slots-${paneId}`}
              onClick={onSwapSlots}
            >
              ⇄
            </button>
          )}
        </div>
      </label>

      {secondarySlots?.map((slot) => (
        <div key={slot.slotId} className="viz-inline-actions">
          <label className="viz-compact-label">
            <span>{slot.label}</span>
            <select
              aria-label={`${slot.label} source`}
              data-testid={`pane-slot-source-${paneId}-${slot.slotId}`}
              value={slot.sourceValue}
              onChange={(ev) => {
                onSecondarySlotChange?.(slot.slotId, {
                  sourceValue: ev.target.value,
                });
              }}
            >
              {sourceOptions}
            </select>
          </label>
          <label className="viz-compact-label">
            <span>{slot.label} Ch</span>
            <select
              aria-label={`${slot.label} channel`}
              data-testid={`pane-slot-channel-${paneId}-${slot.slotId}`}
              value={slot.channelModeId}
              onChange={(ev) => {
                onSecondarySlotChange?.(slot.slotId, {
                  channelModeId: ev.target.value,
                });
              }}
            >
              {modes.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      ))}

      {errorText && (
        <p
          role="alert"
          className="viz-error-banner"
          data-testid={`pane-incompatible-${paneId}`}
        >
          {errorText}
        </p>
      )}
    </div>
  );
}
