/**
 * Workspace catalog hook: the available plugin choices and the sources
 * inventory (with a manual refresh), split out of VisualizationWorkspace.
 */

import { useCallback, useEffect, useState } from "react";
import type {
  VisualizationApi,
  VisualizationSourcesInventory,
} from "../contracts";
import { getPlugin, listPluginIds } from "../registry";
import type { PluginChoice } from "./PaneHeader";

export function useWorkspaceCatalog(client: VisualizationApi) {
  const [inventory, setInventory] =
    useState<VisualizationSourcesInventory | null>(null);
  const [pluginChoices, setPluginChoices] = useState<readonly PluginChoice[]>(
    [],
  );

  const refreshInventory = useCallback(() => {
    void client
      .sources()
      .then((inv) => {
        setInventory(inv);
      })
      .catch(() => undefined);
  }, [client]);

  useEffect(() => {
    let alive = true;
    void Promise.all(listPluginIds().map((id) => getPlugin(id))).then(
      (loaded) => {
        if (!alive) return;
        setPluginChoices(
          loaded
            .filter((d): d is NonNullable<typeof d> => d !== null)
            .map((d) => ({
              pluginId: d.pluginId,
              displayName: d.displayName,
            })),
        );
      },
    );
    refreshInventory();
    return () => {
      alive = false;
    };
  }, [refreshInventory]);

  return { inventory, pluginChoices, refreshInventory };
}
