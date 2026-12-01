/**
 * Custom hook owning saved logical experiment CRUD, load, duplicate, import, and delete
 * (H7, M9).
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  ExperimentRecord,
  ExperimentSummary,
  VisualizationApi,
  VisualizationSourcesInventory,
} from "../contracts";
import { decodeExperimentSpec } from "../decode";
import {
  allocateFreshGroupIds,
  reconstructExperimentGraph,
} from "../experiment-reconstructor";
import {
  buildExperimentSpec,
  reconstructPanesFromExperiment,
  type WorkspacePaneModel,
} from "../experiment-serializer";
import type { PlaybackManager } from "../playback-manager";

export function useWorkspaceExperiments(opts: {
  readonly client: VisualizationApi;
  readonly panes: readonly WorkspacePaneModel[];
  readonly inventory: VisualizationSourcesInventory | null;
  readonly getLayout: () => Record<string, unknown>;
  readonly setPanes: (next: readonly WorkspacePaneModel[]) => void;
  readonly playbackManager?: PlaybackManager;
  readonly clientId?: string;
  readonly onInventoryDirty?: () => void;
}) {
  const {
    client,
    panes,
    inventory,
    getLayout,
    setPanes,
    playbackManager,
    clientId,
    onInventoryDirty,
  } = opts;
  const graphLeasesRef = useRef<readonly string[]>([]);
  const graphReplaysRef = useRef<readonly string[]>([]);
  const [experiments, setExperiments] = useState<readonly ExperimentSummary[]>(
    [],
  );
  const [activeRecord, setActiveRecord] = useState<ExperimentRecord | null>(
    null,
  );
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const releasePreviousGraph = useCallback(async () => {
    const leases = graphLeasesRef.current;
    const replays = graphReplaysRef.current;
    graphLeasesRef.current = [];
    graphReplaysRef.current = [];
    for (const id of leases) {
      await client.releaseLease(id).catch(() => undefined);
    }
    if (playbackManager) {
      for (const pbId of replays) {
        await playbackManager.releaseReplay(pbId).catch(() => undefined);
      }
    }
  }, [client, playbackManager]);

  const applyRecord = useCallback(
    async (rec: ExperimentRecord) => {
      await releasePreviousGraph();
      if (
        playbackManager &&
        clientId &&
        rec.spec &&
        rec.spec.logicalTransforms.length > 0
      ) {
        const rebuilt = await reconstructExperimentGraph({
          record: rec,
          inventory,
          client,
          playbackManager,
          clientId,
        });
        graphLeasesRef.current = rebuilt.leaseIds;
        graphReplaysRef.current = rebuilt.replayIds;
        setPanes(rebuilt.panes);
        onInventoryDirty?.();
        return;
      }
      const resolvedGroupIds = rec.spec
        ? allocateFreshGroupIds(rec.spec, rec.id)
        : undefined;
      setPanes(
        reconstructPanesFromExperiment(
          rec,
          inventory,
          undefined,
          resolvedGroupIds,
        ),
      );
    },
    [
      client,
      clientId,
      inventory,
      onInventoryDirty,
      playbackManager,
      releasePreviousGraph,
      setPanes,
    ],
  );

  const refreshExperiments = useCallback(() => {
    void client
      .listExperiments()
      .then((list) => {
        setExperiments(list);
      })
      .catch(() => undefined);
  }, [client]);

  useEffect(() => {
    refreshExperiments();
  }, [refreshExperiments]);

  async function runAction(work: () => Promise<void>): Promise<boolean> {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await work();
      return true;
    } catch (reason: unknown) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Experiment operation failed",
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  return {
    experiments,
    activeRecord,
    busy,
    notice,
    error,
    saveExperiment: (name: string) => {
      void runAction(async () => {
        const spec = buildExperimentSpec(
          name,
          "",
          panes,
          getLayout(),
          inventory,
        );
        const saved = await client.createExperiment(spec);
        setActiveRecord(saved);
        setNotice(
          `Saved experiment "${name}" (${String(panes.length)} panes).`,
        );
        refreshExperiments();
      });
    },
    loadExperiment: (id: string) => {
      void runAction(async () => {
        const rec = await client.getExperiment(id);
        setActiveRecord(rec);
        if (rec.unsupportedSchemaVersion) {
          setNotice("Opened future-version experiment read-only.");
          return;
        }
        await applyRecord(rec);
        setNotice(`Loaded experiment "${rec.spec?.name ?? id}".`);
      });
    },
    duplicateExperiment: (id: string) => {
      void runAction(async () => {
        const dup = await client.duplicateExperiment(id);
        setActiveRecord(dup);
        await applyRecord(dup);
        setNotice(`Duplicated experiment "${dup.spec?.name ?? dup.id}".`);
        refreshExperiments();
      });
    },
    deleteExperiment: (id: string) => {
      void runAction(async () => {
        await client.deleteExperiment(id);
        if (activeRecord?.id === id) setActiveRecord(null);
        setNotice("Deleted saved experiment.");
        refreshExperiments();
      });
    },
    importExperiment: async (rawJson: string): Promise<boolean> =>
      runAction(async () => {
        const spec = decodeExperimentSpec(JSON.parse(rawJson) as unknown);
        const imported = await client.importExperiment(spec);
        setActiveRecord(imported);
        await applyRecord(imported);
        setNotice(`Imported experiment "${spec.name}".`);
        refreshExperiments();
      }),
  };
}
