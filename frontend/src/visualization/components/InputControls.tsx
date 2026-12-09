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
  readonly startSeconds?: number | null;
  readonly endSeconds?: number | null;
}

interface InputControlsProps {
  readonly paneId: string;
  readonly inventory: VisualizationSourcesInventory | null;
  readonly sourceValue: string;
  readonly channelModeId: string;
  readonly startSeconds?: number | null;
  readonly endSeconds?: number | null;
  readonly allowSpectralPowerMean: boolean;
  readonly incompatibleError: IncompatibleInputError | string | null;
  readonly primarySlotLabel?: string;
  readonly secondarySlots?: readonly SecondarySlotControl[];
  readonly onSourceChange: (value: string) => void;
  readonly onChannelModeChange: (modeId: string) => void;
  readonly onWindowChange?: (patch: {
    readonly startSeconds?: number | null;
    readonly endSeconds?: number | null;
  }) => void;
  readonly onSecondarySlotChange?: (
    slotId: string,
    patch: Partial<PaneSlotSelection>,
  ) => void;
  readonly onSwapSlots?: () => void;
}

function parseOptionalSeconds(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const num = Number(trimmed);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function WindowBoundsInputs(
  props: Readonly<{
    readonly startTestId: string;
    readonly endTestId: string;
    readonly startLabel: string;
    readonly endLabel: string;
    readonly startAria: string;
    readonly endAria: string;
    readonly startSeconds?: number | null;
    readonly endSeconds?: number | null;
    readonly onChange: (patch: {
      readonly startSeconds?: number | null;
      readonly endSeconds?: number | null;
    }) => void;
  }>,
) {
  return (
    <>
      <label className="viz-compact-label">
        <span>{props.startLabel}</span>
        <input
          type="number"
          min={0}
          step={0.5}
          placeholder="0"
          aria-label={props.startAria}
          data-testid={props.startTestId}
          value={props.startSeconds ?? ""}
          onChange={(ev) => {
            props.onChange({
              startSeconds: parseOptionalSeconds(ev.target.value),
            });
          }}
        />
      </label>
      <label className="viz-compact-label">
        <span>{props.endLabel}</span>
        <input
          type="number"
          min={0}
          step={0.5}
          placeholder="end"
          aria-label={props.endAria}
          data-testid={props.endTestId}
          value={props.endSeconds ?? ""}
          onChange={(ev) => {
            props.onChange({
              endSeconds: parseOptionalSeconds(ev.target.value),
            });
          }}
        />
      </label>
    </>
  );
}

function formatInputError(
  incompatibleError: IncompatibleInputError | string | null,
): string | null {
  if (incompatibleError === null) return null;
  if (typeof incompatibleError === "string") return incompatibleError;
  return `${incompatibleError.code}: ${incompatibleError.message} (expected ${incompatibleError.expected}, got ${incompatibleError.actual})`;
}

function SecondarySlotRow({
  paneId,
  slot,
  modes,
  sourceOptions,
  onSecondarySlotChange,
}: Readonly<{
  paneId: string;
  slot: SecondarySlotControl;
  modes: readonly { readonly id: string; readonly label: string }[];
  sourceOptions: React.ReactNode;
  onSecondarySlotChange?: (
    slotId: string,
    patch: Partial<PaneSlotSelection>,
  ) => void;
}>) {
  return (
    <div className="viz-inline-actions">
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
      {slot.sourceValue.startsWith("capture:") && (
        <WindowBoundsInputs
          startTestId={`pane-slot-start-${paneId}-${slot.slotId}`}
          endTestId={`pane-slot-end-${paneId}-${slot.slotId}`}
          startLabel={`${slot.label} Start`}
          endLabel={`${slot.label} End`}
          startAria={`${slot.label} start seconds`}
          endAria={`${slot.label} end seconds`}
          startSeconds={slot.startSeconds}
          endSeconds={slot.endSeconds}
          onChange={(patch) => {
            onSecondarySlotChange?.(slot.slotId, patch);
          }}
        />
      )}
    </div>
  );
}

function SourceOptions({
  inventory,
  currentSourceValue,
}: Readonly<{
  inventory: VisualizationSourcesInventory | null;
  currentSourceValue?: string;
}>) {
  const derivedOutputs = (inventory?.active_outputs ?? []).filter(
    (o) => o.resource_kind === "transform",
  );
  const derivedValues = new Set(
    derivedOutputs.flatMap((out) =>
      Object.keys(out.output_ids).map(
        (outId) => `derived:${out.stream_output_key}|${outId}`,
      ),
    ),
  );
  const hasDetachedOwnedDerived =
    Boolean(currentSourceValue?.startsWith("derived:")) &&
    !derivedValues.has(currentSourceValue ?? "");
  const detachedOutId = hasDetachedOwnedDerived
    ? (currentSourceValue?.split("|")[1] ?? "derived")
    : "";
  return (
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
      {hasDetachedOwnedDerived && currentSourceValue && (
        <option value={currentSourceValue}>
          Derived: {detachedOutId} (pane-owned)
        </option>
      )}
    </>
  );
}

export function InputControls({
  paneId,
  inventory,
  sourceValue,
  channelModeId,
  startSeconds,
  endSeconds,
  allowSpectralPowerMean,
  incompatibleError,
  primarySlotLabel,
  secondarySlots,
  onSourceChange,
  onChannelModeChange,
  onWindowChange,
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

  const errorText = formatInputError(incompatibleError);
  const sourceOptions = (
    <SourceOptions inventory={inventory} currentSourceValue={sourceValue} />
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

      {sourceValue.startsWith("capture:") && onWindowChange && (
        <div className="viz-inline-actions">
          <WindowBoundsInputs
            startTestId={`pane-start-${paneId}`}
            endTestId={`pane-end-${paneId}`}
            startLabel="Start (s)"
            endLabel="End (s)"
            startAria={`${primarySlotLabel ?? "Source"} start seconds`}
            endAria={`${primarySlotLabel ?? "Source"} end seconds`}
            startSeconds={startSeconds}
            endSeconds={endSeconds}
            onChange={onWindowChange}
          />
        </div>
      )}

      {secondarySlots?.map((slot) => (
        <SecondarySlotRow
          key={slot.slotId}
          paneId={paneId}
          slot={slot}
          modes={modes}
          sourceOptions={sourceOptions}
          onSecondarySlotChange={onSecondarySlotChange}
        />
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
