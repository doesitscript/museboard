/**
 * Lazy-loaded VisualizationPluginDescriptor registry (L1).
 *
 * Capability: visualization workspace (Phase 2, C2-A).
 * Coalesces concurrent loads and verifies descriptor.pluginId matches registration.
 */

import type { VisualizationPluginDescriptor } from "./contracts";

export type PluginLoader = () => Promise<VisualizationPluginDescriptor>;

interface RegistryEntry {
  readonly loader: PluginLoader;
  cached: VisualizationPluginDescriptor | null;
  pending: Promise<VisualizationPluginDescriptor> | null;
}

const entries = new Map<string, RegistryEntry>();

export function registerPlugin(pluginId: string, loader: PluginLoader): void {
  entries.set(pluginId, { loader, cached: null, pending: null });
}

export function registerPluginDescriptor(
  descriptor: VisualizationPluginDescriptor,
): void {
  entries.set(descriptor.pluginId, {
    loader: () => Promise.resolve(descriptor),
    cached: descriptor,
    pending: null,
  });
}

export function hasPlugin(pluginId: string): boolean {
  return entries.has(pluginId);
}

export function listPluginIds(): readonly string[] {
  return [...entries.keys()];
}

export async function getPlugin(
  pluginId: string,
): Promise<VisualizationPluginDescriptor | null> {
  const entry = entries.get(pluginId);
  if (!entry) return null;
  if (entry.cached) return entry.cached;
  if (entry.pending) return entry.pending;

  const loadPromise = entry
    .loader()
    .then((loaded) => {
      if (loaded.pluginId !== pluginId) {
        throw new Error(
          `Plugin loader mismatch: expected '${pluginId}', got '${loaded.pluginId}'`,
        );
      }
      entry.cached = loaded;
      return loaded;
    })
    .finally(() => {
      entry.pending = null;
    });

  entry.pending = loadPromise;
  return loadPromise;
}

export function getLoadedPlugin(
  pluginId: string,
): VisualizationPluginDescriptor | null {
  return entries.get(pluginId)?.cached ?? null;
}

export function unregisterPlugin(pluginId: string): void {
  entries.delete(pluginId);
}

export function clearPluginsForTest(): void {
  entries.clear();
}
