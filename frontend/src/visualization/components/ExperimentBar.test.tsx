// @vitest-environment jsdom
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ExperimentRecord, ExperimentSummary } from "../contracts";
import { ExperimentBar } from "./ExperimentBar";

afterEach(() => {
  cleanup();
});

const SUMMARY = {
  id: "exp-1",
  name: "Alpha",
  paneCount: 2,
  experimentSchemaVersion: 1,
} as unknown as ExperimentSummary;

function handlers() {
  return {
    exportUrl: (id: string) => `/export/${id}`,
    onSave: vi.fn<(name: string) => void>(),
    onLoad: vi.fn<(id: string) => void>(),
    onDuplicate: vi.fn<(id: string) => void>(),
    onDelete: vi.fn<(id: string) => void>(),
    onImportJson: vi.fn<(raw: string) => Promise<boolean>>(() =>
      Promise.resolve(true),
    ),
  };
}

describe("ExperimentBar", () => {
  it("saves with a trimmed name and drives load/duplicate/delete/export", () => {
    const h = handlers();
    render(
      <ExperimentBar
        experiments={[SUMMARY]}
        activeRecord={null}
        busy={false}
        {...h}
      />,
    );
    fireEvent.change(screen.getByTestId("experiment-name-input"), {
      target: { value: "  My Run  " },
    });
    fireEvent.click(screen.getByTestId("experiment-save-btn"));
    expect(h.onSave).toHaveBeenCalledWith("My Run");

    fireEvent.change(screen.getByTestId("experiment-select"), {
      target: { value: "exp-1" },
    });
    fireEvent.click(screen.getByTestId("experiment-load-btn"));
    fireEvent.click(screen.getByTestId("experiment-duplicate-btn"));
    expect(h.onLoad).toHaveBeenCalledWith("exp-1");
    expect(h.onDuplicate).toHaveBeenCalledWith("exp-1");
    expect(
      screen.getByTestId("experiment-export-link").getAttribute("href"),
    ).toBe("/export/exp-1");

    fireEvent.click(screen.getByTestId("experiment-delete-btn"));
    expect(h.onDelete).toHaveBeenCalledWith("exp-1");
  });

  it("disables saving for blank names or while busy", () => {
    const h = handlers();
    const { rerender } = render(
      <ExperimentBar
        experiments={[]}
        activeRecord={null}
        busy={false}
        {...h}
      />,
    );
    fireEvent.change(screen.getByTestId("experiment-name-input"), {
      target: { value: "   " },
    });
    expect(
      screen.getByTestId<HTMLButtonElement>("experiment-save-btn").disabled,
    ).toBe(true);
    expect(screen.queryByTestId("experiment-export-link")).toBeNull();
    rerender(
      <ExperimentBar experiments={[]} activeRecord={null} busy {...h} />,
    );
    expect(
      screen.getByTestId<HTMLButtonElement>("experiment-import-toggle")
        .disabled,
    ).toBe(true);
  });

  it("shows read-only, missing-capture and drift banners and blocks duplicate", () => {
    const h = handlers();
    const record = {
      id: "exp-1",
      unsupportedSchemaVersion: true,
      missingCaptureIds: ["cap-x"],
      markerDriftWarnings: ["a"],
    } as unknown as ExperimentRecord;
    render(
      <ExperimentBar
        experiments={[SUMMARY]}
        activeRecord={record}
        busy={false}
        {...h}
      />,
    );
    expect(screen.getByTestId("unsupported-schema-banner")).toBeTruthy();
    expect(screen.getByTestId("missing-capture-banner").textContent).toContain(
      "cap-x",
    );
    expect(screen.getByText(/Marker range revision drift/)).toBeTruthy();
    expect(
      screen.getByTestId<HTMLButtonElement>("experiment-save-btn").disabled,
    ).toBe(true);
    expect(
      screen.getByTestId<HTMLButtonElement>("experiment-duplicate-btn")
        .disabled,
    ).toBe(true);
  });

  it("imports pasted JSON and closes the box only on success", async () => {
    const h = handlers();
    h.onImportJson.mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    render(
      <ExperimentBar
        experiments={[]}
        activeRecord={null}
        busy={false}
        {...h}
      />,
    );
    fireEvent.click(screen.getByTestId("experiment-import-toggle"));
    const box = screen.getByLabelText("Experiment JSON manifest");
    const submit = screen.getByTestId<HTMLButtonElement>(
      "experiment-import-submit",
    );
    expect(submit.disabled).toBe(true);
    fireEvent.change(box, { target: { value: "{}" } });
    fireEvent.click(submit);
    await waitFor(() => {
      expect(h.onImportJson).toHaveBeenCalledTimes(1);
    });
    expect(screen.getByLabelText("Experiment JSON manifest")).toBeTruthy();
    fireEvent.click(screen.getByTestId("experiment-import-submit"));
    await waitFor(() => {
      expect(screen.queryByLabelText("Experiment JSON manifest")).toBeNull();
    });
  });
});
