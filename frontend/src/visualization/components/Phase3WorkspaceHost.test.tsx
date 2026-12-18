// @vitest-environment jsdom
/**
 * Phase 3 host-level tests: the Dockview workspace (with a lightweight
 * Dockview stand-in because jsdom has no layout engine), the experiment CRUD
 * hook and the catalog hook. Synthetic fixtures only.
 */
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type {
  ExperimentRecord,
  VisualizationSourcesInventory,
} from "../contracts";
import {
  buildExperimentSpec,
  type WorkspacePaneModel,
} from "../experiment-serializer";
import { ensureBuiltinPluginsRegistered } from "../plugins/builtin";
import { createFakeVizApi } from "../stream-playback-markers.test";
import { useWorkspaceCatalog } from "./useWorkspaceCatalog";
import { useWorkspaceExperiments } from "./useWorkspaceExperiments";
import { VisualizationWorkspace } from "./VisualizationWorkspace";

interface FakePanelProps {
  params: { paneId: string };
  api: {
    isVisible: boolean;
    onDidVisibilityChange: () => { dispose: () => void };
  };
}

interface FakePanel {
  id: string;
  params: { paneId: string };
}

// Minimal Dockview stand-in: tracks panels and renders registered components.
vi.mock("dockview-react", () => ({
  DockviewReact: (props: {
    components: Record<string, ComponentType<FakePanelProps>>;
    onReady: (e: { api: unknown }) => void;
  }) => {
    const [panels, setPanels] = useState<FakePanel[]>([]);
    const onReadyRef = useRef(props.onReady);
    useEffect(() => {
      let current: FakePanel[] = [];
      const api = {
        get panels() {
          return current.map((p) => ({ id: p.id }));
        },
        getPanel: (id: string) =>
          current.some((p) => p.id === id)
            ? { api: { setTitle: vi.fn() } }
            : undefined,
        addPanel: (p: FakePanel) => {
          current = [...current, p];
          setPanels(current);
        },
        removePanel: (p: { id: string }) => {
          current = current.filter((x) => x.id !== p.id);
          setPanels(current);
        },
        onDidRemovePanel: () => ({ dispose: vi.fn() }),
        toJSON: () => ({ panels: current.length }),
      };
      onReadyRef.current({ api });
    }, []);
    const Comp = props.components.vizPane;
    return (
      <div data-testid="fake-dock">
        {panels.map((p) => (
          <Comp
            key={p.id}
            params={p.params}
            api={{
              isVisible: true,
              onDidVisibilityChange: () => ({ dispose: vi.fn() }),
            }}
          />
        ))}
      </div>
    );
  },
}));

afterEach(() => {
  cleanup();
});

const INVENTORY: VisualizationSourcesInventory = {
  live: null,
  captures: [
    {
      capture_id: "cap-1",
      status: "stopped",
      sample_count: 512,
      elapsed_seconds: 2,
      started_at: "2026-11-30T12:00:00Z",
      mode: "continuous",
      marker_ranges: [],
    },
  ],
  playback_groups: [],
  active_outputs: [],
};

const PANE: WorkspacePaneModel = {
  paneId: "p1",
  title: "Wave",
  pluginId: "scientific-waveform",
  pluginConfig: {},
  sourceValue: "capture:cap-1",
  channelModeId: "ALL",
  loop: true,
  speed: 1,
  groupId: null,
};

function recordFor(name: string): ExperimentRecord {
  const spec = buildExperimentSpec(name, "", [PANE], {}, INVENTORY);
  return { id: "exp-1", spec } as unknown as ExperimentRecord;
}

function paneCount(): number {
  return document.querySelectorAll("[data-testid^='viz-pane-']").length;
}

function optionCount(): number {
  const el = screen.getByTestId("add-pane-select");
  return el instanceof HTMLSelectElement ? el.options.length : 0;
}

type MockFns = Record<string, ReturnType<typeof vi.fn>>;
function mocksOf(fake: { api: unknown }): MockFns {
  return fake.api as MockFns;
}

describe("useWorkspaceCatalog", () => {
  it("loads plugin choices and the sources inventory, and refreshes", async () => {
    ensureBuiltinPluginsRegistered();
    const fake = createFakeVizApi();
    mocksOf(fake).sources.mockResolvedValue(INVENTORY);
    const { result } = renderHook(() => useWorkspaceCatalog(fake.api));
    await waitFor(
      () => {
        expect(result.current.inventory).not.toBeNull();
        expect(result.current.pluginChoices.length).toBeGreaterThan(0);
      },
      { timeout: 5000 },
    );
    act(() => {
      result.current.refreshInventory();
    });
    await waitFor(() => {
      expect(mocksOf(fake).sources).toHaveBeenCalledTimes(2);
    });
  });

  it("tolerates a failing inventory request", async () => {
    const fake = createFakeVizApi();
    mocksOf(fake).sources.mockRejectedValue(new Error("down"));
    const { result } = renderHook(() => useWorkspaceCatalog(fake.api));
    await waitFor(() => {
      expect(mocksOf(fake).sources).toHaveBeenCalled();
    });
    expect(result.current.inventory).toBeNull();
  });
});

describe("useWorkspaceExperiments", () => {
  function setup() {
    const fake = createFakeVizApi();
    const rec = recordFor("Saved");
    mocksOf(fake).listExperiments.mockResolvedValue([]);
    mocksOf(fake).createExperiment.mockResolvedValue(rec);
    mocksOf(fake).getExperiment.mockResolvedValue(rec);
    mocksOf(fake).duplicateExperiment.mockResolvedValue(rec);
    mocksOf(fake).importExperiment.mockResolvedValue(rec);
    mocksOf(fake).deleteExperiment.mockResolvedValue(undefined);
    const setPanes = vi.fn();
    const hook = renderHook(() =>
      useWorkspaceExperiments({
        client: fake.api,
        panes: [PANE],
        inventory: INVENTORY,
        getLayout: () => ({}),
        setPanes,
      }),
    );
    return { fake, setPanes, hook, rec };
  }

  it("saves, loads, duplicates and deletes experiments", async () => {
    const { fake, setPanes, hook } = setup();
    act(() => {
      hook.result.current.saveExperiment("Saved");
    });
    await waitFor(() => {
      expect(hook.result.current.notice).toContain("Saved experiment");
    });
    expect(mocksOf(fake).createExperiment).toHaveBeenCalledTimes(1);

    act(() => {
      hook.result.current.loadExperiment("exp-1");
    });
    await waitFor(() => {
      expect(hook.result.current.notice).toContain("Loaded experiment");
    });
    expect(setPanes).toHaveBeenCalled();

    act(() => {
      hook.result.current.duplicateExperiment("exp-1");
    });
    await waitFor(() => {
      expect(hook.result.current.notice).toContain("Duplicated experiment");
    });

    act(() => {
      hook.result.current.deleteExperiment("exp-1");
    });
    await waitFor(() => {
      expect(hook.result.current.notice).toContain("Deleted");
    });
    expect(hook.result.current.activeRecord).toBeNull();
  });

  it("opens future-version experiments read-only and reports failures", async () => {
    const { fake, setPanes, hook } = setup();
    mocksOf(fake).getExperiment.mockResolvedValueOnce({
      id: "exp-9",
      unsupportedSchemaVersion: true,
    });
    act(() => {
      hook.result.current.loadExperiment("exp-9");
    });
    await waitFor(() => {
      expect(hook.result.current.notice).toContain("read-only");
    });
    expect(setPanes).not.toHaveBeenCalled();

    mocksOf(fake).createExperiment.mockRejectedValueOnce(
      new Error("disk full"),
    );
    act(() => {
      hook.result.current.saveExperiment("Bad");
    });
    await waitFor(() => {
      expect(hook.result.current.error).toBe("disk full");
    });
  });

  it("rejects malformed import JSON and accepts a valid spec", async () => {
    const { hook, rec } = setup();
    let ok = true;
    await act(async () => {
      ok = await hook.result.current.importExperiment("{not json");
    });
    expect(ok).toBe(false);
    expect(hook.result.current.error).not.toBe("");

    await act(async () => {
      ok = await hook.result.current.importExperiment(JSON.stringify(rec.spec));
    });
    expect(ok).toBe(true);
    expect(hook.result.current.notice).toContain("Imported experiment");
  });
});

describe("VisualizationWorkspace host", () => {
  it("renders the toolbar, default pane, add/duplicate/close and refresh", async () => {
    const fake = createFakeVizApi();
    mocksOf(fake).sources.mockResolvedValue(INVENTORY);
    mocksOf(fake).listExperiments.mockResolvedValue([]);
    const { unmount } = render(<VisualizationWorkspace client={fake.api} />);

    expect(screen.getByTestId("visualization-workspace")).toBeTruthy();
    expect(screen.getByTestId("gpu-budget-badge").textContent).toContain("/6");
    await waitFor(() => {
      expect(paneCount()).toBe(1);
    });

    await waitFor(() => {
      expect(optionCount()).toBeGreaterThan(0);
    });
    fireEvent.click(screen.getByTestId("add-pane-btn"));
    await waitFor(() => {
      expect(paneCount()).toBe(2);
    });

    fireEvent.click(screen.getByTestId("refresh-sources-btn"));
    await waitFor(() => {
      expect(mocksOf(fake).sources).toHaveBeenCalledTimes(2);
    });

    const firstDuplicate = document.querySelector(
      "[data-testid^='pane-duplicate-btn-']",
    );
    if (firstDuplicate) fireEvent.click(firstDuplicate);
    await waitFor(() => {
      expect(paneCount()).toBe(3);
    });

    const closeButtons = screen.getAllByRole("button", { name: /close/i });
    const firstClose = closeButtons.at(0);
    if (firstClose) fireEvent.click(firstClose);
    await waitFor(() => {
      expect(paneCount()).toBe(2);
    });
    unmount();
  });
});

import { StrictMode } from "react";
import { PaneInstanceManager } from "../instance-manager";

describe("F20 StrictMode mount/unmount and runtime prop replacement disposal", () => {
  it("survives StrictMode double-mount and disposes retired runtimes when props change", async () => {
    // Flush any deferred disposal timers from previous tests before spying.
    await new Promise((r) => setTimeout(r, 15));
    const disposeSpy = vi.spyOn(PaneInstanceManager.prototype, "dispose");
    const fake = createFakeVizApi();
    mocksOf(fake).sources.mockResolvedValue(INVENTORY);
    mocksOf(fake).listExperiments.mockResolvedValue([]);

    const { rerender, unmount } = render(
      <StrictMode>
        <VisualizationWorkspace
          client={fake.api}
          maxResidentWebGLContexts={6}
        />
      </StrictMode>,
    );
    await waitFor(() => {
      expect(paneCount()).toBe(1);
    });
    // StrictMode remount must cancel synthetic disposal of the same manager
    await new Promise((r) => setTimeout(r, 20));
    expect(disposeSpy).not.toHaveBeenCalled();

    // Changing maxResidentWebGLContexts creates a new manager and must dispose the retired one
    rerender(
      <StrictMode>
        <VisualizationWorkspace
          client={fake.api}
          maxResidentWebGLContexts={4}
        />
      </StrictMode>,
    );
    await waitFor(() => {
      expect(disposeSpy).toHaveBeenCalledTimes(1);
    });

    unmount();
    await waitFor(() => {
      expect(disposeSpy).toHaveBeenCalledTimes(2);
    });
    disposeSpy.mockRestore();
  });
});
