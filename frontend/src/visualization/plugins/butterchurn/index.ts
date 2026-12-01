/**
 * Plugin 02: Butterchurn Preset Engine — Exploratory WebGL2 descriptor
 * (Phase 4, F01, F06, F11, F13, C2-F, C3-D, UD-01a).
 *
 * Origin: adapts stock butterchurn@2.6.7 (gitHead d90f271be02969d8f16a3ed6b6960c971da6eff9,
 * MIT) and butterchurn-presets@2.4.7 (MIT) via Option A 1,024-byte waveform
 * feeding inside plugin-local adapter.ts.
 *
 * Deprecation/removal: delete frontend/src/visualization/plugins/butterchurn/
 * and its single entry in plugins/builtin.ts; all core contracts, captures,
 * and other plugins remain intact.
 */

import type {
  ChannelProjectionSpec,
  StreamSubscriptionRequest,
  UserSlotBinding,
  VisualizationPluginDescriptor,
} from "../../contracts";
import {
  BUTTERCHURN_CAPABILITIES,
  BUTTERCHURN_CONFIG_FIELDS,
  DEFAULT_BUTTERCHURN_CONFIG,
  validateButterchurnConfig,
  type ButterchurnConfig,
} from "./config";
import { createButterchurnRenderer } from "./renderer";

export type { ButterchurnConfig } from "./config";
export { createButterchurnRenderer } from "./renderer";

function buildSlotProjection(
  binding: UserSlotBinding,
  fallbackChannel: "AF7" | "AF8",
): ChannelProjectionSpec {
  if (
    binding.projection.aggregationKind === "single_channel" &&
    binding.projection.channels !== "ALL" &&
    binding.projection.channels.length === 1
  ) {
    return binding.projection;
  }
  return { channels: [fallbackChannel], aggregationKind: "single_channel" };
}

export const butterchurnPlugin: VisualizationPluginDescriptor<ButterchurnConfig> =
  {
    pluginId: "butterchurn",
    pluginVersion: "1.0.0",
    contractVersion: 1,
    configSchemaVersion: 1,
    displayName: "Butterchurn Presets",
    mode: "exploratory",
    userInputSlots: [
      {
        slotId: "left",
        label: "Left Signal",
        acceptedKinds: ["time_series"],
        acceptedUnits: ["uV"],
        channelArity: "single",
        required: true,
        quickCycleEligible: true,
      },
      {
        slotId: "right",
        label: "Right Signal",
        acceptedKinds: ["time_series"],
        acceptedUnits: ["uV"],
        channelArity: "single",
        required: false,
        quickCycleEligible: false,
      },
    ],
    deliverySlots: [
      {
        deliverySlotId: "left",
        acceptedKinds: ["time_series"],
      },
      {
        deliverySlotId: "right",
        acceptedKinds: ["time_series"],
      },
    ],
    configFields: BUTTERCHURN_CONFIG_FIELDS,
    capabilities: BUTTERCHURN_CAPABILITIES,
    defaultConfig: () => ({ ...DEFAULT_BUTTERCHURN_CONFIG }),
    validateConfig: validateButterchurnConfig,
    resolveSubscriptions(userBindings): readonly StreamSubscriptionRequest[] {
      const leftBinding = userBindings.left ?? userBindings.signal ?? null;
      const rightBinding = userBindings.right ?? leftBinding;
      const reqs: StreamSubscriptionRequest[] = [];
      if (leftBinding) {
        reqs.push({
          deliverySlotId: "left",
          subscriptionKey: "slot:left",
          mode: "direct",
          streamOutputKey: leftBinding.streamOutputKey,
          outputId: leftBinding.outputId,
          projection: buildSlotProjection(leftBinding, "AF7"),
        });
      }
      if (rightBinding) {
        reqs.push({
          deliverySlotId: "right",
          subscriptionKey: "slot:right",
          mode: "direct",
          streamOutputKey: rightBinding.streamOutputKey,
          outputId: rightBinding.outputId,
          projection: buildSlotProjection(rightBinding, "AF8"),
        });
      }
      return reqs;
    },
    createInstance(init) {
      return createButterchurnRenderer(init);
    },
  };
