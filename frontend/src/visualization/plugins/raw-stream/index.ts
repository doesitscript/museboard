/**
 * Plugin 01: None (Raw Stream) — gpuContextsRequired: 0.
 *
 * Capability: visualization workspace (Phase 3, first_pass_visualizations/01).
 * Identity pass-through uV readout & telemetry with zero DSP transforms.
 */

import type {
  DataIngestEvent,
  DriverMappingEntry,
  MarkerOverlayItem,
  ResolvedSlotMeta,
  StreamSubscriptionRequest,
  TimeSeriesFrame,
  UserSlotBinding,
  VisualizationPluginDescriptor,
  VisualizationRendererInstance,
} from "../../contracts";

export interface RawStreamConfig extends Record<string, unknown> {
  readonly displayCenter: boolean;
  readonly showMarkers: boolean;
}

interface ChannelStats {
  latest: number;
  min: number;
  max: number;
  sum: number;
  count: number;
}

const DEFAULT_RAW_CONFIG: RawStreamConfig = {
  displayCenter: true,
  showMarkers: true,
};

function validateRawConfig(raw: unknown): RawStreamConfig {
  const obj =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  return {
    displayCenter:
      typeof obj.displayCenter === "boolean"
        ? obj.displayCenter
        : DEFAULT_RAW_CONFIG.displayCenter,
    showMarkers:
      typeof obj.showMarkers === "boolean"
        ? obj.showMarkers
        : DEFAULT_RAW_CONFIG.showMarkers,
  };
}

class RawStreamRenderer implements VisualizationRendererInstance<RawStreamConfig> {
  private config: RawStreamConfig;
  private container: HTMLElement | null = null;
  private rootEl: HTMLDivElement | null = null;
  private stats = new Map<string, ChannelStats>();
  private channelOrder: string[] = [];
  private sampleRateHz = 0;
  private totalSamples = 0;
  private gapCount = 0;
  private dropCount = 0;
  private slotState = "unbound";
  private lastError: string | null = null;
  private bindings: Readonly<Record<string, ResolvedSlotMeta | null>> = {};
  private markers: readonly MarkerOverlayItem[] = [];
  private dirty = true;

  constructor(initialConfig: RawStreamConfig) {
    this.config = initialConfig;
  }

  mount(container: HTMLElement): Promise<void> {
    this.container = container;
    const root = document.createElement("div");
    root.className = "viz-raw-stream";
    root.dataset.testid = "plugin-raw-stream";
    container.replaceChildren(root);
    this.rootEl = root;
    this.dirty = true;
    this.paint();
    return Promise.resolve();
  }

  ingest(event: DataIngestEvent): void {
    this.slotState = event.slotState;
    this.dropCount += event.processorDropCount + event.subscriberDropCount;
    if (event.error) {
      this.lastError =
        typeof event.error === "string" ? event.error : event.error.message;
    } else if (event.frame) {
      this.lastError = null;
    }
    if (event.frame?.kind === "time_series") {
      this.consumeTimeSeries(event.frame);
    }
    this.dirty = true;
  }

  render(): void {
    if (!this.dirty) return;
    this.paint();
  }

  reset(): void {
    this.stats.clear();
    this.channelOrder = [];
    this.totalSamples = 0;
    this.gapCount = 0;
    this.dropCount = 0;
    this.lastError = null;
    this.dirty = true;
    this.paint();
  }

  onBindingsChange(
    meta: Readonly<Record<string, ResolvedSlotMeta | null>>,
  ): void {
    this.bindings = meta;
    this.dirty = true;
    this.paint();
  }

  onConfigChange(nextConfig: RawStreamConfig): void {
    this.config = nextConfig;
    this.dirty = true;
    this.paint();
  }

  onMarkersChange(markers: readonly MarkerOverlayItem[]): void {
    this.markers = markers;
    this.dirty = true;
    this.paint();
  }

  onVisibilityChange(): void {
    // DOM readout stays light; no GPU context to pause.
  }

  resize(): void {
    // Responsive CSS table.
  }

  describeMapping(): readonly DriverMappingEntry[] {
    const primary = this.bindings.primary ?? null;
    const agg =
      primary?.projection.aggregationKind ?? "multi_channel_independent";
    const entries: DriverMappingEntry[] = [
      {
        id: "raw-pass-through",
        line: "Direct pass-through: displays raw uV samples with zero DSP transforms.",
        severity: "normal",
        compatibilityClass: "DIRECT",
        activeLayer: "mapping",
      },
      {
        id: "raw-source",
        line: primary
          ? `Bound source: ${primary.sourceLabel} (${agg}).`
          : "Bound source: unbound (select Live EEG or Saved Capture).",
        severity: "normal",
        compatibilityClass: "DIRECT",
        activeLayer: "telemetry",
      },
      {
        id: "caveat-contact-n14",
        line: "Electrode contact quality is unknown until independently validated (N14).",
        severity: "caveat",
        compatibilityClass: "NO_DIRECT_EQUIVALENT",
        activeLayer: "telemetry",
      },
      {
        id: "caveat-timing-n13",
        line: "Reference timing, packet loss, and scaling are not independently validated (N13).",
        severity: "caveat",
        compatibilityClass: "MECHANICAL",
        activeLayer: "telemetry",
      },
      {
        id: "caveat-keepalive-n17",
        line: "Sustained connection and keepalive stability remain pending validation (N17).",
        severity: "caveat",
        compatibilityClass: "NO_DIRECT_EQUIVALENT",
        activeLayer: "telemetry",
      },
    ];
    if (agg === "pre_fft_waveform_mean") {
      entries.push({
        id: "caveat-waveform-mix",
        line: "Active mode waveform_mix_mean averages waveforms before display (can cancel out-of-phase channels).",
        severity: "caveat",
        compatibilityClass: "MECHANICAL",
        activeLayer: "mapping",
      });
    }
    return entries;
  }

  dispose(): void {
    if (this.container) {
      this.container.replaceChildren();
    }
    this.container = null;
    this.rootEl = null;
  }

  private consumeTimeSeries(frame: TimeSeriesFrame): void {
    this.sampleRateHz = frame.sampleRateHz;
    if (frame.discontinuityBeforeFirstSample !== "none") {
      this.gapCount += 1;
    }
    this.dropCount += frame.vizTransportDropCountBeforeBatch;
    this.channelOrder = frame.channels.map((c) => c.channelId);

    for (const row of frame.samples) {
      this.totalSamples += 1;
      for (let i = 0; i < frame.channels.length; i += 1) {
        const chId = frame.channels[i].channelId;
        const val = row[i] ?? 0;
        const prev = this.stats.get(chId);
        if (!prev) {
          this.stats.set(chId, {
            latest: val,
            min: val,
            max: val,
            sum: val,
            count: 1,
          });
        } else {
          prev.latest = val;
          prev.min = Math.min(prev.min, val);
          prev.max = Math.max(prev.max, val);
          prev.sum += val;
          prev.count += 1;
        }
      }
    }
  }

  private paint(): void {
    this.dirty = false;
    const root = this.rootEl;
    if (!root) return;

    const statusLine = document.createElement("div");
    statusLine.className = "viz-raw-meta";
    statusLine.textContent = `State: ${this.slotState} · Samples: ${String(this.totalSamples)} · Rate: ${String(this.sampleRateHz)} Hz · Gaps: ${String(this.gapCount)} · Drops: ${String(this.dropCount)}`;

    const children: HTMLElement[] = [statusLine];
    if (this.lastError) {
      const errEl = document.createElement("p");
      errEl.className = "viz-error-banner";
      errEl.textContent = this.lastError;
      children.push(errEl);
    }

    const table = document.createElement("table");
    table.className = "viz-raw-table";
    const thead = document.createElement("thead");
    const hr = document.createElement("tr");
    const headers = this.config.displayCenter
      ? ["Channel", "Latest (µV)", "Mean (µV)", "Min (µV)", "Max (µV)"]
      : ["Channel", "Latest (µV)", "Min (µV)", "Max (µV)"];
    for (const h of headers) {
      const th = document.createElement("th");
      th.textContent = h;
      hr.appendChild(th);
    }
    thead.appendChild(hr);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    for (const chId of this.channelOrder) {
      const st = this.stats.get(chId);
      if (!st) continue;
      const tr = document.createElement("tr");
      const cells = this.config.displayCenter
        ? [
            chId,
            st.latest.toFixed(2),
            (st.sum / Math.max(1, st.count)).toFixed(2),
            st.min.toFixed(2),
            st.max.toFixed(2),
          ]
        : [chId, st.latest.toFixed(2), st.min.toFixed(2), st.max.toFixed(2)];
      for (const text of cells) {
        const td = document.createElement("td");
        td.textContent = text;
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
    if (this.channelOrder.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = headers.length;
      td.textContent = "Waiting for time-series samples...";
      tr.appendChild(td);
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    children.push(table);

    if (this.config.showMarkers && this.markers.length > 0) {
      const mList = document.createElement("div");
      mList.className = "viz-raw-markers";
      mList.textContent = `Markers (${String(this.markers.length)}): ${this.markers
        .slice(0, 6)
        .map((m) => `${m.label} @ ${m.displayAtSeconds.toFixed(2)}s`)
        .join(" · ")}`;
      children.push(mList);
    }

    root.replaceChildren(...children);
  }
}

export const rawStreamPlugin: VisualizationPluginDescriptor<RawStreamConfig> = {
  pluginId: "raw-stream",
  pluginVersion: "1.0.0",
  contractVersion: 1,
  configSchemaVersion: 1,
  displayName: "None (Raw Stream)",
  mode: "raw",
  userInputSlots: [
    {
      slotId: "signal",
      label: "Signal",
      required: true,
      acceptedKinds: ["time_series"],
      acceptedUnits: ["uV"],
      channelArity: "any",
      quickCycleEligible: true,
    },
  ],
  deliverySlots: [
    { deliverySlotId: "primary", acceptedKinds: ["time_series"] },
  ],
  configFields: [
    {
      key: "displayCenter",
      label: "Show DC mean column",
      type: "boolean",
    },
    {
      key: "showMarkers",
      label: "Show capture markers",
      type: "boolean",
    },
  ],
  capabilities: {
    gpuContextKind: "none",
    gpuContextsRequired: 0,
    supportsFixedScaling: false,
    supportsDetrend: false,
    supportsDynamicNormalizationToggle: false,
    supportsSmoothingToggle: false,
    supportsPresetCatalog: false,
    supportsSeed: false,
    engineInternalEffects: [],
  },
  defaultConfig: () => ({ ...DEFAULT_RAW_CONFIG }),
  validateConfig: validateRawConfig,
  resolveSubscriptions: (
    userBindings: Readonly<Record<string, UserSlotBinding | null>>,
  ): readonly StreamSubscriptionRequest[] => {
    const sig = userBindings.signal;
    if (sig?.payloadKind !== "time_series") return [];
    return [
      {
        subscriptionKey: "slot:primary",
        deliverySlotId: "primary",
        mode: "direct",
        streamOutputKey: sig.streamOutputKey,
        outputId: sig.outputId,
        projection: sig.projection,
      },
    ];
  },
  createInstance: (init) => new RawStreamRenderer(init.initialConfig),
};
