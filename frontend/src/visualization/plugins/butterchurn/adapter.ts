/**
 * Plugin-local 1,024-byte EEG waveform adapter for stock butterchurn@2.6.7
 * (gitHead d90f271be02969d8f16a3ed6b6960c971da6eff9, Option A integration).
 *
 * Capability: visualization workspace (Phase 4, Plugin 02, F01, C2-F, C3-D).
 * Maintains independent 1,024-sample rolling float rings for `left` and `right`
 * slots, center-pads unfilled leading bytes with 128 (0 uV neutral silence) on
 * warmup/reset, quantizes via fixed linear scaling (`<= +/-0.5 LSB`), counts
 * clipped samples, and derives the mono mix `round((L + R) / 2)`.
 */

import { quantizeToUint8 } from "../../math/scaling";

export const BUTTERCHURN_BUFFER_LENGTH = 1024;
export const BUTTERCHURN_NEUTRAL_BYTE = 128;

export interface PackedButterchurnAudioLevels {
  readonly timeByteArray: Uint8Array;
  readonly timeByteArrayL: Uint8Array;
  readonly timeByteArrayR: Uint8Array;
  readonly clippedSamples: number;
}

class SlotWaveformRing {
  private readonly samples = new Float64Array(BUTTERCHURN_BUFFER_LENGTH);
  private writeIndex = 0;
  private filledCount = 0;
  private totalIngested = 0;

  ingest(valuesUv: readonly number[]): void {
    for (const val of valuesUv) {
      this.samples[this.writeIndex] = Number.isFinite(val) ? val : 0;
      this.writeIndex = (this.writeIndex + 1) % BUTTERCHURN_BUFFER_LENGTH;
      if (this.filledCount < BUTTERCHURN_BUFFER_LENGTH) {
        this.filledCount += 1;
      }
      this.totalIngested += 1;
    }
  }

  reset(): void {
    this.samples.fill(0);
    this.writeIndex = 0;
    this.filledCount = 0;
    this.totalIngested = 0;
  }

  getTotalIngested(): number {
    return this.totalIngested;
  }

  packInto(
    target: Uint8Array,
    vRefUv: number,
    detrendConstant: boolean,
  ): number {
    const padLength = BUTTERCHURN_BUFFER_LENGTH - this.filledCount;
    target.fill(BUTTERCHURN_NEUTRAL_BYTE, 0, padLength);
    if (this.filledCount === 0) return 0;

    const startIdx =
      this.filledCount === BUTTERCHURN_BUFFER_LENGTH ? this.writeIndex : 0;
    let dcOffset = 0;
    if (detrendConstant) {
      let sum = 0;
      for (let i = 0; i < this.filledCount; i += 1) {
        sum += this.samples[(startIdx + i) % BUTTERCHURN_BUFFER_LENGTH];
      }
      dcOffset = sum / this.filledCount;
    }

    let clipped = 0;
    for (let i = 0; i < this.filledCount; i += 1) {
      const sample = this.samples[(startIdx + i) % BUTTERCHURN_BUFFER_LENGTH];
      const q = quantizeToUint8(sample, vRefUv, dcOffset);
      target[padLength + i] = q.byte;
      if (q.clipped) clipped += 1;
    }
    return clipped;
  }
}

export class ButterchurnWaveformAdapter {
  private readonly left = new SlotWaveformRing();
  private readonly right = new SlotWaveformRing();
  private readonly bufMono = new Uint8Array(BUTTERCHURN_BUFFER_LENGTH).fill(
    BUTTERCHURN_NEUTRAL_BYTE,
  );
  private readonly bufL = new Uint8Array(BUTTERCHURN_BUFFER_LENGTH).fill(
    BUTTERCHURN_NEUTRAL_BYTE,
  );
  private readonly bufR = new Uint8Array(BUTTERCHURN_BUFFER_LENGTH).fill(
    BUTTERCHURN_NEUTRAL_BYTE,
  );
  private lastClippedSamples = 0;

  ingestSlot(slot: "left" | "right", samplesUv: readonly number[]): void {
    if (slot === "left") {
      this.left.ingest(samplesUv);
    } else {
      this.right.ingest(samplesUv);
    }
  }

  reset(slot?: "left" | "right"): void {
    if (!slot || slot === "left") this.left.reset();
    if (!slot || slot === "right") this.right.reset();
    if (!slot) this.lastClippedSamples = 0;
  }

  getIngestedSampleCount(slot: "left" | "right"): number {
    return slot === "left"
      ? this.left.getTotalIngested()
      : this.right.getTotalIngested();
  }

  getLastClippedSamples(): number {
    return this.lastClippedSamples;
  }

  packAudioLevels(
    vRefUv: number,
    detrendConstant: boolean,
  ): PackedButterchurnAudioLevels {
    const clipL = this.left.packInto(this.bufL, vRefUv, detrendConstant);
    const clipR = this.right.packInto(this.bufR, vRefUv, detrendConstant);
    for (let i = 0; i < BUTTERCHURN_BUFFER_LENGTH; i += 1) {
      this.bufMono[i] = Math.round((this.bufL[i] + this.bufR[i]) / 2);
    }
    this.lastClippedSamples = clipL + clipR;
    return {
      timeByteArray: this.bufMono,
      timeByteArrayL: this.bufL,
      timeByteArrayR: this.bufR,
      clippedSamples: this.lastClippedSamples,
    };
  }
}
