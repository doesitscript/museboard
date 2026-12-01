/**
 * Dockview multi-pane VisualizationWorkspace host (Phase 3: H3, H4, H7, H8, L4).
 */

import "dockview-react/dist/styles/dockview.css";
import "../visualization.css";
import {
  DockviewReact,
  type DockviewApi,
  type DockviewReadyEvent,
  type IDockviewPanelProps,
} from "dockview-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { CaptureApi } from "../../capture-types";
import type {
  VisualizationApi,
  VisualizationSourcesInventory,
} from "../contracts";
import type { WorkspacePaneModel } from "../experiment-serializer";
import {
  DEFAULT_MAX_RESIDENT_WEBGL_CONTEXTS,
  GpuContextLeasePool,
} from "../gpu-budget";
import { PaneInstanceManager } from "../instance-manager";
import { MarkerOverlayChannel } from "../marker-channel";
import { PlaybackManager } from "../playback-manager";
import { ensureBuiltinPluginsRegistered } from "../plugins/builtin";
import { ExperimentBar } from "./ExperimentBar";
import type { PluginChoice } from "./PaneHeader";
import { useWorkspaceCatalog } from "./useWorkspaceCatalog";
import { useWorkspaceExperiments } from "./useWorkspaceExperiments";
import { VisualizationPaneView } from "./VisualizationPaneView";

interface VisualizationWorkspaceProps {
  readonly client: VisualizationApi;
  readonly captureApi?: CaptureApi;
  readonly maxResidentWebGLContexts?: number;
}

interface WorkspaceRuntimeCtx {
  readonly clientId: string;
  readonly api: VisualizationApi;
  readonly instanceManager: PaneInstanceManager;
  readonly playbackManager: PlaybackManager;
  readonly markerChannel: MarkerOverlayChannel | null;
  readonly panes: readonly WorkspacePaneModel[];
  readonly inventory: VisualizationSourcesInventory | null;
  readonly pluginChoices: readonly PluginChoice[];
  readonly onUpdatePane: (
    paneId: string,
    patch: Partial<WorkspacePaneModel>,
  ) => void;
  readonly onDuplicate: (paneId: string) => void;
  readonly onClose: (paneId: string) => void;
  readonly onInventoryDirty: () => void;
}

const WorkspaceContext = createContext<WorkspaceRuntimeCtx | null>(null);

interface DockPanelParams {
  readonly paneId: string;
}

function DockedPaneWrapper(
  props: Readonly<IDockviewPanelProps<DockPanelParams>>,
) {
  const ctx = useContext(WorkspaceContext);
  const [visible, setVisible] = useState(() => props.api.isVisible);

  useEffect(() => {
    const disp = props.api.onDidVisibilityChange((ev) => {
      setVisible(ev.isVisible);
    });
    return () => {
      disp.dispose();
    };
  }, [props.api]);

  if (!ctx) return null;
  const pane = ctx.panes.find((p) => p.paneId === props.params.paneId);
  if (!pane) return null;

  return (
    <VisualizationPaneView
      pane={pane}
      clientId={ctx.clientId}
      api={ctx.api}
      instanceManager={ctx.instanceManager}
      playbackManager={ctx.playbackManager}
      markerChannel={ctx.markerChannel}
      inventory={ctx.inventory}
      pluginChoices={ctx.pluginChoices}
      visible={visible}
      onUpdatePane={ctx.onUpdatePane}
      onDuplicate={ctx.onDuplicate}
      onClose={ctx.onClose}
      onInventoryDirty={ctx.onInventoryDirty}
    />
  );
}

const DOCKVIEW_COMPONENTS = { vizPane: DockedPaneWrapper };

let fallbackPaneCounter = 0;
function mintUniquePaneId(existing: readonly WorkspacePaneModel[]): string {
  const used = new Set(existing.map((p) => p.paneId));
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    const id = `pane-${crypto.randomUUID().slice(0, 8)}`;
    if (!used.has(id)) return id;
  }
  do {
    fallbackPaneCounter += 1;
  } while (used.has(`pane-${String(fallbackPaneCounter)}`));
  return `pane-${String(fallbackPaneCounter)}`;
}

function createPaneModel(
  pluginId: string,
  title: string,
  sourceValue: string,
  existing: readonly WorkspacePaneModel[],
): WorkspacePaneModel {
  return {
    paneId: mintUniquePaneId(existing),
    title,
    pluginId,
    pluginConfig: {},
    sourceValue,
    channelModeId: "ALL",
    loop: true,
    speed: 1.0,
    groupId: null,
  };
}

function pickDefaultSource(inv: VisualizationSourcesInventory | null): string {
  if (inv?.live) return "live";
  const firstCap = inv?.captures.at(0);
  return firstCap ? `capture:${firstCap.capture_id}` : "live";
}

function syncDockPanels(
  dock: DockviewApi | null,
  nextPanes: readonly WorkspacePaneModel[],
) {
  if (!dock) return;
  const desired = new Set(nextPanes.map((p) => p.paneId));
  for (const panel of [...dock.panels]) {
    if (!desired.has(panel.id)) dock.removePanel(panel);
  }
  for (const pane of nextPanes) {
    const existing = dock.getPanel(pane.paneId);
    if (existing) {
      existing.api.setTitle(pane.title);
    } else {
      dock.addPanel({
        id: pane.paneId,
        component: "vizPane",
        title: pane.title,
        params: { paneId: pane.paneId },
      });
    }
  }
}

function WorkspaceToolbar(
  props: Readonly<{
    readonly pluginChoices: readonly PluginChoice[];
    readonly addPluginId: string;
    readonly residentCount: number;
    readonly maxContexts: number;
    readonly onAddPluginChange: (id: string) => void;
    readonly onAddPane: () => void;
    readonly onRefreshSources: () => void;
  }>,
) {
  return (
    <div className="viz-toolbar">
      <div className="viz-inline-actions">
        <select
          aria-label="Renderer to add"
          data-testid="add-pane-select"
          value={props.addPluginId}
          onChange={(ev) => {
            props.onAddPluginChange(ev.target.value);
          }}
        >
          {props.pluginChoices.map((p) => (
            <option key={p.pluginId} value={p.pluginId}>
              {p.displayName}
            </option>
          ))}
        </select>
        <button
          type="button"
          data-testid="add-pane-btn"
          onClick={props.onAddPane}
        >
          + Add Pane
        </button>
        <button
          type="button"
          data-testid="refresh-sources-btn"
          onClick={props.onRefreshSources}
        >
          Refresh Sources
        </button>
      </div>
      <span className="viz-budget-badge" data-testid="gpu-budget-badge">
        WebGL Contexts: {String(props.residentCount)}/
        {String(props.maxContexts)}
      </span>
    </div>
  );
}

function useWorkspaceServices(
  client: VisualizationApi,
  captureApi: CaptureApi | undefined,
  maxResidentWebGLContexts: number,
) {
  const clientId = useMemo(
    () =>
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `viz-${crypto.randomUUID().slice(0, 8)}`
        : "viz-client",
    [],
  );
  const gpuPool = useMemo(
    () => new GpuContextLeasePool(maxResidentWebGLContexts),
    [maxResidentWebGLContexts],
  );
  const residentCount = useSyncExternalStore(
    useCallback((cb: () => void) => gpuPool.subscribe(cb), [gpuPool]),
    useCallback(() => gpuPool.getResidentCount(), [gpuPool]),
  );
  const instanceManager = useMemo(
    () => new PaneInstanceManager(gpuPool),
    [gpuPool],
  );
  const playbackManager = useMemo(
    () => new PlaybackManager(client, clientId),
    [client, clientId],
  );
  const markerChannel = useMemo(
    () => (captureApi ? new MarkerOverlayChannel(captureApi) : null),
    [captureApi],
  );
  return {
    clientId,
    gpuPool,
    residentCount,
    instanceManager,
    playbackManager,
    markerChannel,
  };
}

function useStrictModeSafeDisposal(
  instanceManager: PaneInstanceManager,
  playbackManager: PlaybackManager,
  onCleanup: () => void,
): void {
  const pendingRef = useRef<
    Map<PaneInstanceManager | PlaybackManager, ReturnType<typeof setTimeout>>
  >(new Map());
  const cleanupRef = useRef(onCleanup);
  useEffect(() => {
    cleanupRef.current = onCleanup;
  }, [onCleanup]);
  useEffect(() => {
    const pending = pendingRef.current;
    for (const mgr of [instanceManager, playbackManager]) {
      const t = pending.get(mgr);
      if (t !== undefined) {
        clearTimeout(t);
        pending.delete(mgr);
      }
    }
    return () => {
      cleanupRef.current();
      const schedule = (mgr: PaneInstanceManager | PlaybackManager) => {
        pending.set(
          mgr,
          setTimeout(() => {
            pending.delete(mgr);
            void mgr.dispose();
          }, 0),
        );
      };
      schedule(instanceManager);
      schedule(playbackManager);
    };
  }, [instanceManager, playbackManager]);
}

export function VisualizationWorkspace({
  client,
  captureApi,
  maxResidentWebGLContexts = DEFAULT_MAX_RESIDENT_WEBGL_CONTEXTS,
}: Readonly<VisualizationWorkspaceProps>) {
  ensureBuiltinPluginsRegistered();
  const {
    clientId,
    gpuPool,
    residentCount,
    instanceManager,
    playbackManager,
    markerChannel,
  } = useWorkspaceServices(client, captureApi, maxResidentWebGLContexts);

  const dockApiRef = useRef<DockviewApi | null>(null);
  const removeDispRef = useRef<{ dispose: () => void } | null>(null);
  const { inventory, pluginChoices, refreshInventory } =
    useWorkspaceCatalog(client);
  const [panes, setPanes] = useState<readonly WorkspacePaneModel[]>(() => [
    createPaneModel(
      "scientific-waveform",
      "Calibrated Multichannel Waveform",
      "live",
      [],
    ),
  ]);
  const [addPluginId, setAddPluginId] = useState("raw-stream");

  const getLayout = useCallback((): Record<string, unknown> => {
    const raw = dockApiRef.current?.toJSON();
    return raw ? (raw as unknown as Record<string, unknown>) : {};
  }, []);

  const exp = useWorkspaceExperiments({
    client,
    panes,
    inventory,
    getLayout,
    setPanes,
    playbackManager,
    clientId,
    onInventoryDirty: refreshInventory,
  });

  useStrictModeSafeDisposal(instanceManager, playbackManager, () => {
    removeDispRef.current?.dispose();
  });

  useEffect(() => {
    syncDockPanels(dockApiRef.current, panes);
  }, [panes]);

  const updatePane = useCallback(
    (paneId: string, patch: Partial<WorkspacePaneModel>) => {
      setPanes((prev) =>
        prev.map((p) => (p.paneId === paneId ? { ...p, ...patch } : p)),
      );
    },
    [],
  );

  // H8: Collision-free paneId and independent PlaybackInstance (groupId: null) by default!
  const duplicatePane = useCallback((paneId: string) => {
    setPanes((prev) => {
      const target = prev.find((p) => p.paneId === paneId);
      if (!target) return prev;
      const clonedSecondary = target.secondarySlots
        ? Object.fromEntries(
            Object.entries(target.secondarySlots).map(([k, v]) => [
              k,
              { ...v, groupId: null },
            ]),
          )
        : undefined;
      return [
        ...prev,
        {
          ...target,
          paneId: mintUniquePaneId(prev),
          title: `${target.title} (copy)`,
          pluginConfig: { ...target.pluginConfig },
          ...(clonedSecondary ? { secondarySlots: clonedSecondary } : {}),
          groupId: null,
        },
      ];
    });
  }, []);

  const closePane = useCallback((paneId: string) => {
    setPanes((prev) => prev.filter((p) => p.paneId !== paneId));
  }, []);

  const contextValue = useMemo<WorkspaceRuntimeCtx>(
    () => ({
      clientId,
      api: client,
      instanceManager,
      playbackManager,
      markerChannel,
      panes,
      inventory,
      pluginChoices,
      onUpdatePane: updatePane,
      onDuplicate: duplicatePane,
      onClose: closePane,
      onInventoryDirty: refreshInventory,
    }),
    [
      client,
      clientId,
      closePane,
      duplicatePane,
      instanceManager,
      inventory,
      markerChannel,
      panes,
      playbackManager,
      pluginChoices,
      refreshInventory,
      updatePane,
    ],
  );

  return (
    <section
      className="viz-workspace"
      aria-label="Visualization workspace"
      data-testid="visualization-workspace"
    >
      <WorkspaceToolbar
        pluginChoices={pluginChoices}
        addPluginId={addPluginId}
        residentCount={residentCount}
        maxContexts={gpuPool.maxResidentWebGLContexts}
        onAddPluginChange={setAddPluginId}
        onAddPane={() => {
          const title =
            pluginChoices.find((p) => p.pluginId === addPluginId)
              ?.displayName ?? addPluginId;
          setPanes((prev) => [
            ...prev,
            createPaneModel(
              addPluginId,
              title,
              pickDefaultSource(inventory),
              prev,
            ),
          ]);
        }}
        onRefreshSources={refreshInventory}
      />

      <ExperimentBar
        experiments={exp.experiments}
        activeRecord={exp.activeRecord}
        busy={exp.busy}
        exportUrl={(id) => client.exportExperimentUrl(id)}
        onSave={exp.saveExperiment}
        onLoad={exp.loadExperiment}
        onDuplicate={exp.duplicateExperiment}
        onDelete={exp.deleteExperiment}
        onImportJson={exp.importExperiment}
      />

      {exp.error && (
        <p role="alert" className="viz-error-banner">
          {exp.error}
        </p>
      )}
      {exp.notice && (
        <p role="status" className="muted" data-testid="viz-notice">
          {exp.notice}
        </p>
      )}

      <WorkspaceContext.Provider value={contextValue}>
        <div className="viz-dock-shell dockview-theme-light">
          <DockviewReact
            components={DOCKVIEW_COMPONENTS}
            onReady={(event: DockviewReadyEvent) => {
              dockApiRef.current = event.api;
              // H4: Sync native Dockview tab close (×) back to React panes state!
              removeDispRef.current?.dispose();
              removeDispRef.current = event.api.onDidRemovePanel((panel) => {
                setPanes((prev) =>
                  prev.some((p) => p.paneId === panel.id)
                    ? prev.filter((p) => p.paneId !== panel.id)
                    : prev,
                );
              });
              syncDockPanels(event.api, panes);
            }}
          />
        </div>
      </WorkspaceContext.Provider>
    </section>
  );
}
