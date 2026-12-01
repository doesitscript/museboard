/**
 * Resident WebGL context lease pool (Phase 0 F12-A calibrated default = 6; H9).
 *
 * Capability: visualization workspace (Phase 2, C2-D, F12-A).
 * - Acquires resident WebGL context leases BEFORE renderer mount().
 * - Tracks suspended_hidden panes as still resident & counted toward the cap.
 * - Pre-checks whether evicting LRU suspended_hidden panes can satisfy requiredContexts
 *   BEFORE mutating entries or calling any onEvict() (never destructively evicts on failure).
 */

export const DEFAULT_MAX_RESIDENT_WEBGL_CONTEXTS = 6;

export interface GpuLeaseAcquireResult {
  readonly granted: boolean;
  readonly evictedPaneIds: readonly string[];
  readonly activeCount: number;
  readonly limit: number;
  readonly reason?: "gpu_budget_exhausted";
}

interface ResidentLeaseEntry {
  readonly paneId: string;
  readonly contexts: number;
  hidden: boolean;
  lastTouchedSeq: number;
  onEvict: () => void;
}

export class GpuContextLeasePool {
  readonly maxResidentWebGLContexts: number;
  private readonly entries = new Map<string, ResidentLeaseEntry>();
  private readonly listeners = new Set<() => void>();
  private touchSeq = 0;

  constructor(
    maxResidentWebGLContexts: number = DEFAULT_MAX_RESIDENT_WEBGL_CONTEXTS,
  ) {
    if (
      !Number.isInteger(maxResidentWebGLContexts) ||
      maxResidentWebGLContexts < 1
    ) {
      throw new Error("maxResidentWebGLContexts must be an integer >= 1");
    }
    this.maxResidentWebGLContexts = maxResidentWebGLContexts;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitChange(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  getResidentCount(): number {
    let total = 0;
    for (const entry of this.entries.values()) {
      total += entry.contexts;
    }
    return total;
  }

  hasLease(paneId: string): boolean {
    return this.entries.has(paneId);
  }

  isHidden(paneId: string): boolean {
    return this.entries.get(paneId)?.hidden ?? false;
  }

  acquire(
    paneId: string,
    requiredContexts: number,
    onEvict: () => void,
  ): GpuLeaseAcquireResult {
    if (!Number.isInteger(requiredContexts) || requiredContexts < 0) {
      throw new Error("requiredContexts must be an integer >= 0");
    }
    if (requiredContexts === 0) {
      return {
        granted: true,
        evictedPaneIds: [],
        activeCount: this.getResidentCount(),
        limit: this.maxResidentWebGLContexts,
      };
    }

    const existing = this.entries.get(paneId);
    if (existing?.contexts === requiredContexts) {
      this.touchSeq += 1;
      existing.hidden = false;
      existing.lastTouchedSeq = this.touchSeq;
      existing.onEvict = onEvict;
      return {
        granted: true,
        evictedPaneIds: [],
        activeCount: this.getResidentCount(),
        limit: this.maxResidentWebGLContexts,
      };
    }

    if (requiredContexts > this.maxResidentWebGLContexts) {
      return {
        granted: false,
        evictedPaneIds: [],
        activeCount: this.getResidentCount(),
        limit: this.maxResidentWebGLContexts,
        reason: "gpu_budget_exhausted",
      };
    }

    // Pre-plan LRU hidden evictions atomically before mutating state (H9).
    const otherResident = this.getResidentCount() - (existing?.contexts ?? 0);
    const neededToFree = Math.max(
      0,
      otherResident + requiredContexts - this.maxResidentWebGLContexts,
    );
    const hiddenCandidates = [...this.entries.values()]
      .filter((entry) => entry.hidden && entry.paneId !== paneId)
      .sort((a, b) => a.lastTouchedSeq - b.lastTouchedSeq);

    const plannedEvictions: ResidentLeaseEntry[] = [];
    let freed = 0;
    for (const candidate of hiddenCandidates) {
      if (freed >= neededToFree) break;
      plannedEvictions.push(candidate);
      freed += candidate.contexts;
    }
    if (freed < neededToFree) {
      return {
        granted: false,
        evictedPaneIds: [],
        activeCount: this.getResidentCount(),
        limit: this.maxResidentWebGLContexts,
        reason: "gpu_budget_exhausted",
      };
    }

    // Now commit evictions and grant the new lease.
    const evictedPaneIds: string[] = [];
    for (const victim of plannedEvictions) {
      this.entries.delete(victim.paneId);
      evictedPaneIds.push(victim.paneId);
      victim.onEvict();
    }

    this.touchSeq += 1;
    this.entries.set(paneId, {
      paneId,
      contexts: requiredContexts,
      hidden: false,
      lastTouchedSeq: this.touchSeq,
      onEvict,
    });
    this.emitChange();

    return {
      granted: true,
      evictedPaneIds,
      activeCount: this.getResidentCount(),
      limit: this.maxResidentWebGLContexts,
    };
  }

  markHidden(paneId: string): void {
    const entry = this.entries.get(paneId);
    if (!entry) return;
    this.touchSeq += 1;
    entry.hidden = true;
    entry.lastTouchedSeq = this.touchSeq;
    this.emitChange();
  }

  markVisible(paneId: string): void {
    const entry = this.entries.get(paneId);
    if (!entry) return;
    this.touchSeq += 1;
    entry.hidden = false;
    entry.lastTouchedSeq = this.touchSeq;
    this.emitChange();
  }

  release(paneId: string): void {
    if (this.entries.delete(paneId)) {
      this.emitChange();
    }
  }
}
