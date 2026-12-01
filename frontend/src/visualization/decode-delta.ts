/**
 * Runtime decoders for SignedSpectralDeltaFrame and RelationalMetricsFrame.
 */

import type {
  AlignmentMode,
  NumericValidityStatus,
  RelationalMetricsFrame,
  SignedSpectralDeltaFrame,
} from "./contracts";
import {
  asEnum,
  asFiniteArray,
  asInt,
  asObj,
  asOptFinite,
  asOptInt,
  asStr,
  type Obj,
} from "./decode-primitives";
import type { DerivationProvenance, WindowCoordinate } from "./contracts";

const VALIDITY_STATUSES: readonly NumericValidityStatus[] = [
  "valid",
  "warming_up",
  "flat",
  "insufficient_data",
  "gapped",
  "viz_queue_drop",
  "zero_denominator",
  "blocked_independent_clocks",
  "blocked_independent_streams",
];
const ALIGNMENT_MODES: readonly AlignmentMode[] = [
  "shared_clock",
  "linked_playback_offset",
  "independent_streams",
];

function decodeNullableNumberMap(
  raw: unknown,
  label: string,
): Readonly<Record<string, number | null>> | null {
  if (raw === null || raw === undefined) return null;
  const o = asObj(raw, label);
  const out: Record<string, number | null> = {};
  for (const [k, v] of Object.entries(o)) {
    out[k] = asOptFinite(v, `${label}.${k}`);
  }
  return out;
}

export function decodeSignedSpectralDelta(
  o: Obj,
  decodeWindow: (raw: unknown, label: string) => WindowCoordinate,
  decodeProvenance: (raw: unknown) => DerivationProvenance,
): SignedSpectralDeltaFrame {
  if (o.schemaVersion !== 1) {
    throw new Error("Unsupported SignedSpectralDeltaFrame schema");
  }
  const statusMapObj = asObj(o.bandLog2Status ?? {}, "bandLog2Status");
  const bandLog2Status: Record<string, NumericValidityStatus> = {};
  for (const [k, v] of Object.entries(statusMapObj)) {
    bandLog2Status[k] = asEnum(v, VALIDITY_STATUSES, `bandLog2Status.${k}`);
  }
  const frequenciesHz = asFiniteArray(o.frequenciesHz, "frequenciesHz");
  if (frequenciesHz.length === 0) {
    throw new Error("SignedSpectralDeltaFrame requires nonempty frequenciesHz");
  }
  const psdDeltaUv2PerHz =
    o.psdDeltaUv2PerHz === null || o.psdDeltaUv2PerHz === undefined
      ? null
      : asFiniteArray(o.psdDeltaUv2PerHz, "psdDeltaUv2PerHz");
  if (
    psdDeltaUv2PerHz !== null &&
    psdDeltaUv2PerHz.length !== frequenciesHz.length
  ) {
    throw new Error("psdDeltaUv2PerHz length must match frequenciesHz");
  }
  return {
    schemaVersion: 1,
    kind: "signed_spectral_delta",
    streamEpoch: asInt(o.streamEpoch, "streamEpoch"),
    inputWindowA: decodeWindow(o.inputWindowA, "inputWindowA"),
    inputWindowB: decodeWindow(o.inputWindowB, "inputWindowB"),
    baselinePolicy:
      o.baselinePolicy === null || o.baselinePolicy === undefined
        ? null
        : asEnum(
            o.baselinePolicy,
            [
              "fixed_range_mean",
              "live_window_vs_replay_window",
              "paired_window",
            ] as const,
            "baselinePolicy",
          ),
    provenance: decodeProvenance(o.provenance),
    labelA: asStr(o.labelA, "labelA"),
    labelB: asStr(o.labelB, "labelB"),
    alignmentMode: asEnum(o.alignmentMode, ALIGNMENT_MODES, "alignmentMode"),
    syncOffsetUs: asOptInt(o.syncOffsetUs, "syncOffsetUs"),
    status: asEnum(o.status, VALIDITY_STATUSES, "status"),
    units: asEnum(o.units, ["signed_uV^2/Hz"] as const, "units"),
    frequenciesHz,
    psdDeltaUv2PerHz,
    bandDeltaUv2: decodeNullableNumberMap(o.bandDeltaUv2, "bandDeltaUv2"),
    bandLog2Ratio: decodeNullableNumberMap(o.bandLog2Ratio, "bandLog2Ratio"),
    bandLog2Status,
    deltaCentroidHz: asOptFinite(o.deltaCentroidHz, "deltaCentroidHz"),
    deltaEntropy: asOptFinite(o.deltaEntropy, "deltaEntropy"),
  };
}

export function decodeRelationalMetrics(
  o: Obj,
  decodeWindow: (raw: unknown, label: string) => WindowCoordinate,
  decodeProvenance: (raw: unknown) => DerivationProvenance,
): RelationalMetricsFrame {
  if (o.schemaVersion !== 1) {
    throw new Error("Unsupported RelationalMetricsFrame schema");
  }
  const coherenceFrequenciesHz =
    o.coherenceFrequenciesHz === null || o.coherenceFrequenciesHz === undefined
      ? null
      : asFiniteArray(o.coherenceFrequenciesHz, "coherenceFrequenciesHz");
  const coherence =
    o.coherence === null || o.coherence === undefined
      ? null
      : asFiniteArray(o.coherence, "coherence");
  if (
    coherence !== null &&
    coherenceFrequenciesHz !== null &&
    coherence.length !== coherenceFrequenciesHz.length
  ) {
    throw new Error("coherence length must match coherenceFrequenciesHz");
  }
  return {
    schemaVersion: 1,
    kind: "relational_metrics",
    streamEpoch: asInt(o.streamEpoch, "streamEpoch"),
    inputWindowA: decodeWindow(o.inputWindowA, "inputWindowA"),
    inputWindowB: decodeWindow(o.inputWindowB, "inputWindowB"),
    provenance: decodeProvenance(o.provenance),
    labelA: asStr(o.labelA, "labelA"),
    labelB: asStr(o.labelB, "labelB"),
    alignmentMode: asEnum(o.alignmentMode, ALIGNMENT_MODES, "alignmentMode"),
    syncOffsetUs: asOptInt(o.syncOffsetUs, "syncOffsetUs"),
    appliedSampleLag: asOptInt(o.appliedSampleLag, "appliedSampleLag"),
    subSampleResidualUs: asOptFinite(
      o.subSampleResidualUs,
      "subSampleResidualUs",
    ),
    windowSamples: asInt(o.windowSamples, "windowSamples", 1),
    pearsonR: asOptFinite(o.pearsonR, "pearsonR"),
    pearsonStatus: asEnum(o.pearsonStatus, VALIDITY_STATUSES, "pearsonStatus"),
    coherenceFrequenciesHz,
    coherence,
    coherenceStatus: asEnum(
      o.coherenceStatus,
      VALIDITY_STATUSES,
      "coherenceStatus",
    ),
    phaseDiffRad: asOptFinite(o.phaseDiffRad, "phaseDiffRad"),
    phaseStatus: asEnum(o.phaseStatus, VALIDITY_STATUSES, "phaseStatus"),
  };
}
