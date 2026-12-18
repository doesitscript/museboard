/**
 * Configuration schema, v1->v2 migration, validation, truthful read-only
 * capabilities, and W08 ⓘ mapping/lineage disclosures for Plugin 02
 * (Route A EEG-driven Butterchurn Sandbox).
 */

import type {
  ConfigFieldSpec,
  DriverMappingEntry,
  RendererCapabilities,
  ResolvedSlotMeta,
} from "../../contracts";
import type { InputTraceDetail } from "../../pane-traceability";
import {
  DEFAULT_AUDITED_PRESET_NAME,
  DEFAULT_MAPPING_ID,
  getAuditedPresetRecord,
  getMappingContract,
  isAuditedPreset,
  resolveMappingForPreset,
} from "./sandbox/registry";
import type {
  ColorPaletteMode,
  PresetComplianceDisposition,
  SandboxEngineState,
  SandboxTraceEvent,
} from "./sandbox/types";

export interface ButterchurnConfig extends Record<string, unknown> {
  readonly presetName: string;
  readonly mappingId: string;
  readonly vRefUv: number;
  readonly deadbandUv: number;
  readonly phaseGain: number;
  readonly colorPaletteMode: ColorPaletteMode;
  readonly migratedFromPreset?: string;
}

export const DEFAULT_BUTTERCHURN_CONFIG: ButterchurnConfig = {
  presetName: DEFAULT_AUDITED_PRESET_NAME,
  mappingId: DEFAULT_MAPPING_ID,
  vRefUv: 50,
  deadbandUv: 0.25,
  phaseGain: 1.0,
  colorPaletteMode: "default",
};

export const BUTTERCHURN_CONFIG_FIELDS: readonly ConfigFieldSpec[] = [
  {
    key: "vRefUv",
    label: "Fixed Scale V_ref",
    type: "number",
    min: 10,
    max: 500,
    step: 5,
    unit: "µV",
  },
  {
    key: "deadbandUv",
    label: "Deadband Threshold",
    type: "number",
    min: 0,
    max: 5,
    step: 0.05,
    unit: "µV",
  },
  {
    key: "phaseGain",
    label: "Phase Gain",
    type: "number",
    min: 0,
    max: 10,
    step: 0.25,
  },
  {
    key: "colorPaletteMode",
    label: "Palette Mode",
    type: "enum",
    options: [
      { value: "default", label: "Default Palette" },
      { value: "inverted", label: "Inverted Palette" },
    ],
  },
];

export const BUTTERCHURN_CAPABILITIES: RendererCapabilities = {
  gpuContextKind: "webgl2",
  gpuContextsRequired: 1,
  supportsFixedScaling: true,
  supportsDetrend: true,
  supportsDynamicNormalizationToggle: false,
  supportsSmoothingToggle: false,
  supportsPresetCatalog: true,
  supportsSeed: false,
  engineInternalEffects: [
    "Route A closure injection (butterchurn@2.6.7): neutral 128 audio buffers bypass stock Engine AGC (longAvg) & FFT buckets",
    "Source-time/event-driven stepping: zero Math.random() or FPS-clock evolution (blendTime=0, warp=0, wave_a=0)",
    "Preset compliance gate active: only audited noise/time-free presets may run; exploratory visuals remain non-clinical",
  ],
};

function clampFinite(
  val: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof val !== "number" || !Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

function normalizeAuditedPreset(rawName: unknown): {
  readonly presetName: string;
  readonly migratedFromPreset?: string;
} {
  if (typeof rawName !== "string" || rawName.trim().length === 0) {
    return { presetName: DEFAULT_AUDITED_PRESET_NAME };
  }
  if (isAuditedPreset(rawName)) {
    return { presetName: rawName };
  }
  return {
    presetName: DEFAULT_AUDITED_PRESET_NAME,
    migratedFromPreset: rawName,
  };
}

export function migrateButterchurnConfig(
  _fromVersion: number,
  raw: unknown,
): ButterchurnConfig {
  const o =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const { presetName, migratedFromPreset } = normalizeAuditedPreset(
    o.presetName,
  );
  const requestedMapping =
    typeof o.mappingId === "string" ? o.mappingId : undefined;
  const mappingId = resolveMappingForPreset(
    presetName,
    requestedMapping,
  ).mappingId;
  const colorPaletteMode: ColorPaletteMode =
    o.colorPaletteMode === "inverted" ? "inverted" : "default";
  const preservedMigration =
    migratedFromPreset ??
    (typeof o.migratedFromPreset === "string" && o.migratedFromPreset.length > 0
      ? o.migratedFromPreset
      : undefined);

  return {
    presetName,
    mappingId,
    vRefUv: clampFinite(o.vRefUv, DEFAULT_BUTTERCHURN_CONFIG.vRefUv, 10, 500),
    deadbandUv: clampFinite(
      o.deadbandUv,
      DEFAULT_BUTTERCHURN_CONFIG.deadbandUv,
      0,
      5,
    ),
    phaseGain: clampFinite(
      o.phaseGain,
      DEFAULT_BUTTERCHURN_CONFIG.phaseGain,
      0,
      10,
    ),
    colorPaletteMode,
    ...(preservedMigration ? { migratedFromPreset: preservedMigration } : {}),
  };
}

export function validateButterchurnConfig(raw: unknown): ButterchurnConfig {
  return migrateButterchurnConfig(2, raw);
}

function slotChannelName(
  meta: ResolvedSlotMeta | null | undefined,
  fallback: string,
): string {
  if (!meta) return fallback;
  return meta.projection.channels === "ALL"
    ? "ALL"
    : meta.projection.channels.join(",");
}

export function describeButterchurnMapping(opts: {
  readonly config: ButterchurnConfig;
  readonly bindings: Readonly<Record<string, ResolvedSlotMeta | null>>;
  readonly state: SandboxEngineState;
  readonly disposition: PresetComplianceDisposition;
  readonly recentEventCount: number;
}): readonly DriverMappingEntry[] {
  const { config, bindings, state, disposition, recentEventCount } = opts;
  const contract = getMappingContract(state.mappingId);
  const leftCh = slotChannelName(bindings.left, "AF7");
  const entries: DriverMappingEntry[] = [
    {
      id: "bc-preset",
      line: `Preset → ${state.presetName} (${disposition}, Route A closures)`,
      severity: "normal",
      compatibilityClass: "DIRECT",
      activeLayer: "mapping",
    },
    {
      id: "bc-mapping",
      line: `Mapping → ${contract.mappingId}: ${contract.displayLabel}`,
      severity: "normal",
      compatibilityClass: "DIRECT",
      activeLayer: "mapping",
    },
    {
      id: "bc-input",
      line: `Input (${leftCh}) → 64-sample Float64 + Hann DFT (V_ref=${String(config.vRefUv)} µV, deadband=${String(config.deadbandUv)} µV, gain=${String(config.phaseGain)}, palette=${config.colorPaletteMode})`,
      severity: "normal",
      compatibilityClass: "MECHANICAL",
      activeLayer: "mapping",
    },
    {
      id: "bc-state",
      line: `Sandbox Stepper → ${state.status} (steps=${String(state.stepIndex)}, renders=${String(state.signalRenderCount)}, events=${String(recentEventCount)})`,
      severity: "normal",
      compatibilityClass: "MECHANICAL",
      activeLayer: "mapping",
    },
    {
      id: "bc-agc",
      line: "Route A closures + neutral 128 buffers bypass stock engine AGC (longAvg), Math.random(), & FPS clock",
      severity: "caveat",
      compatibilityClass: "ENGINE_INTERNAL",
      activeLayer: "engine_internal",
    },
  ];

  if (config.migratedFromPreset) {
    entries.push({
      id: "bc-migrated",
      line: `Legacy preset "${config.migratedFromPreset}" excluded by shader-noise gate; migrated to ${state.presetName}`,
      severity: "caveat",
      compatibilityClass: "NO_DIRECT_EQUIVALENT",
      activeLayer: "engine_internal",
    });
  }
  if (bindings.right) {
    const rightCh = slotChannelName(bindings.right, "AF8");
    entries.push({
      id: "bc-right-unused",
      line: `Right slot (${rightCh}) currently unused by single-channel mapping ${contract.mappingId}`,
      severity: "caveat",
      compatibilityClass: "NO_DIRECT_EQUIVALENT",
      activeLayer: "mapping",
    });
  }
  entries.push({
    id: "bc-gates",
    line: "Exploratory synthetic/replay visualization only · Contact quality unverified (N14) · Clock uncalibrated (N13)",
    severity: "caveat",
    compatibilityClass: "NO_DIRECT_EQUIVALENT",
    activeLayer: "telemetry",
  });
  return entries;
}

function formatEventLine(ev: SandboxTraceEvent): string {
  const t = ev.sourceTimeSec.toFixed(3);
  switch (ev.kind) {
    case "mapping_change":
      return `#${String(ev.eventIndex)} mapping_change @ ${t}s -> ${ev.mappingId}`;
    case "config_change":
      return `#${String(ev.eventIndex)} config_change @ ${t}s (V_ref=${String(ev.config.vRefUv)}, deadband=${String(ev.config.deadbandUv)}, gain=${String(ev.config.phaseGain)}, palette=${ev.config.colorPaletteMode})`;
    case "gap_start":
      return `#${String(ev.eventIndex)} gap_start @ ${t}s (${ev.reason})`;
    case "gap_end":
      return `#${String(ev.eventIndex)} gap_end @ ${t}s`;
    case "reset":
      return `#${String(ev.eventIndex)} reset @ ${t}s (${ev.reason})`;
    case "marker":
      return `#${String(ev.eventIndex)} marker(${ev.markerKind}) "${ev.label}" @ ${t}s`;
  }
}

export function buildButterchurnTraceDetails(opts: {
  readonly state: SandboxEngineState;
  readonly disposition: PresetComplianceDisposition;
  readonly recentEvents: readonly SandboxTraceEvent[];
  readonly migratedFromPreset?: string;
}): readonly InputTraceDetail[] {
  const { state, disposition, recentEvents, migratedFromPreset } = opts;
  const contract = getMappingContract(state.mappingId);
  const audit = getAuditedPresetRecord(state.presetName);
  const propSummary = Object.entries(state.properties)
    .slice(0, 5)
    .map(([k, v]) => `${k}=${v.toFixed(4)}`)
    .join(", ");
  const feat = state.lastFeatures;
  const centroidStr =
    feat && feat.spectralCentroidHz !== null
      ? `${feat.spectralCentroidHz.toFixed(1)} Hz`
      : "null";
  const featLine = feat
    ? `Latest features: mean=${feat.meanUv.toFixed(2)} µV, acRms=${feat.acRmsUv.toFixed(2)} µV, rmsNorm=${feat.rmsNorm.toFixed(3)}, centroid=${centroidStr}`
    : "Latest features: waiting for first 64-sample window";

  const eventLines =
    recentEvents.length > 0
      ? recentEvents.slice(-8).map(formatEventLine)
      : ["No replayable events recorded yet."];

  const complianceLines = [
    `Disposition: ${disposition} (${audit?.controlAccessRoute ?? "closure"})`,
    `Retained controls: ${audit ? audit.retainedControls.join(", ") : "none"}`,
    `Muted influences: ${audit ? audit.mutedInfluences.join(", ") : "none"}`,
    "Privacy bound: bounded 256-step / 500-event ring in memory; zero raw EEG or pixels stored in ExperimentStore.",
  ];
  if (migratedFromPreset) {
    complianceLines.unshift(
      `v1 Migration note: excluded legacy preset "${migratedFromPreset}" replaced with audited "${state.presetName}".`,
    );
  }

  return [
    {
      id: "sandbox-equations",
      heading: "Sandbox Mapping & Equations",
      lines: [
        `Preset / Mapping: ${state.presetName} -> ${contract.mappingId} (schema ${contract.mappingSchemaVersion})`,
        `Equations: ${contract.summaryFormula}`,
        featLine,
        `Current properties: ${propSummary}`,
      ],
    },
    {
      id: "sandbox-events",
      heading: "Recent Replayable Events",
      lines: eventLines,
    },
    {
      id: "sandbox-compliance",
      heading: "Compliance & Privacy Boundaries",
      lines: complianceLines,
    },
  ];
}
