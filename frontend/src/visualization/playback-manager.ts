/**
 * Independent PlaybackInstance and linked PlaybackGroup coordinator (H10).
 *
 * Capability: visualization workspace (Phase 2, C2-C, C2-H).
 * Enforces the single speed-conversion rule: replay speed is applied once at
 * the backend replay emitter; frontend clocks never re-multiply by speed.
 */

import type {
  CreateReplayBody,
  UpdateReplayBody,
  UpdateReplayReply,
  VisualizationApi,
} from "./contracts";

export interface ManagedReplay {
  readonly playbackId: string;
  groupId: string | null;
  readonly streamOutputKey: string;
  readonly leaseId: string;
  readonly captureId: string;
  readonly subscriptionKey: string;
  readonly paneId: string;
  readonly memberOffsetSec: number;
  readonly startSeconds: number;
  readonly endSeconds: number | null;
  streamEpoch: number;
  paused: boolean;
  loop: boolean;
  speed: number;
  positionSeconds: number;
}

export interface StartReplayParams {
  readonly paneId: string;
  readonly subscriptionKey: string;
  readonly captureId: string;
  readonly groupId?: string | null;
  readonly memberOffsetSec?: number;
  readonly startSeconds?: number;
  readonly endSeconds?: number | null;
  readonly loop?: boolean;
  readonly speed?: number;
}

/**
 * Pure helper documenting the single speed-conversion rule:
 * given a raw host wall delta and the authoritative replay speed, return
 * effective recording delta (applied ONCE; never call twice).
 */
export function computeRecordingDeltaSec(
  hostDeltaSec: number,
  speed: number,
  paused: boolean,
): number {
  if (paused || !Number.isFinite(hostDeltaSec) || hostDeltaSec <= 0) {
    return 0;
  }
  if (!Number.isFinite(speed) || speed <= 0) {
    return 0;
  }
  return hostDeltaSec * speed;
}

let fallbackReplayTokenSeq = 0;
function mintReplayToken(): string {
  fallbackReplayTokenSeq += 1;
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `replay-${crypto.randomUUID()}`;
  }
  return `replay-${String(Date.now())}-${String(fallbackReplayTokenSeq)}`;
}

export class PlaybackManager {
  private readonly api: VisualizationApi;
  private readonly clientId: string;
  private readonly replays = new Map<string, ManagedReplay>();
  private disposed = false;

  constructor(api: VisualizationApi, clientId: string) {
    this.api = api;
    this.clientId = clientId;
  }

  getReplay(playbackId: string): ManagedReplay | undefined {
    return this.replays.get(playbackId);
  }

  listReplays(): readonly ManagedReplay[] {
    return [...this.replays.values()];
  }

  private isDisposed(): boolean {
    return this.disposed;
  }

  async startReplay(params: StartReplayParams): Promise<ManagedReplay> {
    if (this.isDisposed()) {
      throw new Error("PlaybackManager is disposed");
    }
    const speed = params.speed ?? 1.0;
    const loop = params.loop ?? true;
    const memberOffsetSec = params.memberOffsetSec ?? 0;
    const body: CreateReplayBody = {
      client_id: this.clientId,
      pane_id: params.paneId,
      subscription_key: params.subscriptionKey,
      acquisition_token: mintReplayToken(),
      capture_id: params.captureId,
      group_id: params.groupId ?? null,
      member_offset_sec: memberOffsetSec,
      start_seconds: params.startSeconds ?? 0,
      end_seconds: params.endSeconds ?? null,
      loop,
      speed,
    };
    const reply = await this.api.createReplay(body);
    if (this.isDisposed()) {
      // Release immediately if dispose() ran while createReplay was in flight (H10).
      try {
        await this.api.releaseLease(reply.lease_id);
      } catch {
        // Best-effort cleanup.
      }
      throw new Error("PlaybackManager disposed during startReplay");
    }
    const managed: ManagedReplay = {
      playbackId: reply.playback_id,
      groupId: reply.group_id,
      streamOutputKey: reply.stream_output_key,
      leaseId: reply.lease_id,
      captureId: params.captureId,
      subscriptionKey: params.subscriptionKey,
      paneId: params.paneId,
      memberOffsetSec,
      startSeconds: params.startSeconds ?? 0,
      endSeconds: params.endSeconds ?? null,
      streamEpoch: reply.stream_epoch,
      paused: false,
      loop,
      speed,
      positionSeconds: params.startSeconds ?? 0,
    };
    this.replays.set(managed.playbackId, managed);
    return managed;
  }

  async control(
    playbackOrGroupId: string,
    body: UpdateReplayBody,
  ): Promise<UpdateReplayReply> {
    const reply = await this.api.updateReplay(playbackOrGroupId, body);
    if (reply.kind === "group") {
      for (const replay of this.replays.values()) {
        if (replay.groupId === reply.id) {
          replay.streamEpoch = reply.stream_epoch;
          replay.paused = reply.paused;
          replay.loop = reply.loop;
          replay.speed = reply.speed;
          replay.positionSeconds = Math.max(
            0,
            reply.position_seconds + replay.memberOffsetSec,
          );
        }
      }
    } else {
      const target = this.replays.get(reply.id);
      if (target) {
        target.groupId = reply.group_id;
        target.streamEpoch = reply.stream_epoch;
        target.paused = reply.paused;
        target.loop = reply.loop;
        target.speed = reply.speed;
        target.positionSeconds = reply.position_seconds;
      }
    }
    return reply;
  }

  async releaseReplay(playbackId: string): Promise<void> {
    const existing = this.replays.get(playbackId);
    if (!existing) return;
    this.replays.delete(playbackId);
    try {
      await this.api.releaseLease(existing.leaseId);
    } catch {
      // Idempotent teardown.
    }
  }

  async dispose(): Promise<void> {
    this.disposed = true;
    const all = [...this.replays.keys()];
    await Promise.all(all.map((id) => this.releaseReplay(id)));
  }
}
