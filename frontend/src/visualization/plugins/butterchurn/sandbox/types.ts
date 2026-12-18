/**
 * Shared types for the Route A production Butterchurn EEG sandbox (W07/W08).
 *
 * Capability: visualization workspace (DOE-104 / DOE-102).
 * Origin: derived from verified sandbox proof experiments/butterchurn-eeg-sandbox/.
 */

export type PresetComplianceDisposition =
  | "compliant_closure_adapted"
  | "shader_adapted_with_provenance"
  | "unsupported_excluded";

export type ColorPaletteMode = "default" | "inverted";

export type EngineLifecycleStatus =
  "waiting_for_first_input" | "active" | "missing_input";

export interface PresetStaticAuditResult {
  readonly presetName: string;
  readonly hasCustomWarp: boolean;
  readonly hasCustomComp: boolean;
  readonly forbiddenShaderTokens: readonly string[];
  readonly shaderClean: boolean;
}

export interface PresetAuditRecord {
  readonly presetName: string;
  readonly presetPackage: string;
  readonly engineVersion: string;
  readonly disposition: PresetComplianceDisposition;
  readonly controlAccessRoute: string;
  readonly structuralSummary: string;
  readonly defaultMappingId: string;
  readonly allowedMappingIds: readonly string[];
  readonly retainedControls: readonly string[];
  readonly mutedInfluences: readonly string[];
  readonly notes: string;
}

export interface SandboxMappingContract {
  readonly mappingSchemaVersion: "1.0.0";
  readonly mappingId: string;
  readonly displayLabel: string;
  readonly presetName: string;
  readonly summaryFormula: string;
  readonly windowSamples: 64;
  readonly hopSamples: 64;
  readonly defaultSampleRateHz: number;
  readonly defaultDeadbandUv: number;
  readonly defaultVRefUv: number;
  readonly spectralPowerFloorUv2: number;
  readonly spectralEnergyScaleUv2: number;
  readonly bandPowerRefUv2: number;
  readonly q1Decay: number;
  readonly q1Gain: number;
  readonly zoomBase: number;
  readonly zoomScale: number;
  readonly gapTimestampFactor: number;
  readonly defaultGapTimeoutMs: number;
  readonly propertyKeys: readonly string[];
}

export interface SandboxEngineConfig {
  readonly vRefUv: number;
  readonly deadbandUv: number;
  readonly phaseGain: number;
  readonly colorPaletteMode: ColorPaletteMode;
}

export interface SandboxFeatureVector {
  readonly sampleCount: number;
  readonly meanUv: number;
  readonly acRmsUv: number;
  readonly effectiveRmsUv: number;
  readonly rmsNorm: number;
  readonly rmsSaturated: boolean;
  readonly effectiveMeanUv: number;
  readonly meanNorm: number;
  readonly meanSaturated: boolean;
  readonly alphaBandPowerUv2: number;
  readonly alphaBandNorm: number;
  readonly betaBandPowerUv2: number;
  readonly betaBandNorm: number;
  readonly spectralTotalPowerUv2: number;
  readonly spectralValid: boolean;
  readonly spectralCentroidHz: number | null;
  readonly centroidNorm: number;
}

export interface Mig085Properties extends Record<string, number> {
  readonly q1: number;
  readonly q8: number;
  readonly zoom: number;
  readonly t1: number;
  readonly t2: number;
  readonly t3: number;
  readonly t4: number;
  readonly t5: number;
  readonly t6: number;
}

export interface StarOrnamentProperties extends Record<string, number> {
  readonly orbitAngle: number;
  readonly shapeRad: number;
  readonly orbitRadius: number;
  readonly satRad: number;
  readonly centerShiftX: number;
  readonly centerShiftY: number;
  readonly vertexRot: number;
  readonly vertexZoomDelta: number;
  readonly borderAlpha: number;
  readonly r1: number;
  readonly g1: number;
  readonly b1: number;
  readonly r2: number;
  readonly g2: number;
  readonly b2: number;
}

export interface ArchetypePresetProperties extends Record<string, number> {
  readonly phase: number;
  readonly primaryRad: number;
  readonly secondaryRad: number;
  readonly shiftX: number;
  readonly shiftY: number;
  readonly vertexRot: number;
  readonly vertexZoomDelta: number;
  readonly zoom: number;
  readonly winding: number;
  readonly r1: number;
  readonly g1: number;
  readonly b1: number;
  readonly r2: number;
  readonly g2: number;
  readonly b2: number;
}

export type SandboxProperties =
  Mig085Properties | StarOrnamentProperties | ArchetypePresetProperties;

export type SandboxTraceEvent =
  | {
      readonly eventIndex: number;
      readonly kind: "config_change";
      readonly sourceTimeSec: number;
      readonly hostTimeMs: number;
      readonly config: SandboxEngineConfig;
    }
  | {
      readonly eventIndex: number;
      readonly kind: "mapping_change";
      readonly sourceTimeSec: number;
      readonly hostTimeMs: number;
      readonly mappingId: string;
      readonly presetName: string;
    }
  | {
      readonly eventIndex: number;
      readonly kind: "gap_start";
      readonly sourceTimeSec: number;
      readonly hostTimeMs: number;
      readonly reason: string;
    }
  | {
      readonly eventIndex: number;
      readonly kind: "gap_end";
      readonly sourceTimeSec: number;
      readonly hostTimeMs: number;
    }
  | {
      readonly eventIndex: number;
      readonly kind: "reset";
      readonly sourceTimeSec: number;
      readonly hostTimeMs: number;
      readonly reason: string;
    }
  | {
      readonly eventIndex: number;
      readonly kind: "marker";
      readonly sourceTimeSec: number;
      readonly hostTimeMs: number;
      readonly label: string;
      readonly markerKind: "point" | "range_start" | "range_end";
    };

export interface SandboxStepRecord {
  readonly stepIndex: number;
  readonly mappingId: string;
  readonly presetName: string;
  readonly startSourceTimeSec: number;
  readonly endSourceTimeSec: number;
  readonly features: SandboxFeatureVector;
  readonly properties: SandboxProperties;
}

export interface SandboxEngineState {
  readonly instanceId: string;
  readonly stepIndex: number;
  readonly eventIndex: number;
  readonly signalRenderCount: number;
  readonly lastSourceTimeSec: number | null;
  readonly lastWindowRange: readonly [number, number] | null;
  readonly inGap: boolean;
  readonly status: EngineLifecycleStatus;
  readonly presetName: string;
  readonly mappingId: string;
  readonly config: SandboxEngineConfig;
  readonly lastFeatures: SandboxFeatureVector | null;
  readonly properties: SandboxProperties;
}

export interface SandboxLineageSnapshot {
  readonly schemaVersion: "1.0.0";
  readonly exportedAt: string;
  readonly instanceId: string;
  readonly presetName: string;
  readonly mappingId: string;
  readonly complianceDisposition: PresetComplianceDisposition;
  readonly contract: SandboxMappingContract;
  readonly config: SandboxEngineConfig;
  readonly currentState: SandboxEngineState;
  readonly recentSteps: readonly SandboxStepRecord[];
  readonly recentEvents: readonly SandboxTraceEvent[];
  readonly boundaries: {
    readonly rawEegSamplesIncluded: false;
    readonly pixelDataIncluded: false;
    readonly stepRingCapacity: number;
    readonly eventRingCapacity: number;
  };
}

export type StockPresetRecord = Readonly<Record<string, unknown>>;
