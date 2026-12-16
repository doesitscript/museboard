import { describe, expect, it, vi } from "vitest";
import { createAnalysisApi } from "./analysis-api";

describe("stored-session analysis API", () => {
  it("uses the registered algorithm route and validates its response metadata", async () => {
    const request = vi.fn().mockResolvedValue({
      id: "c".repeat(64),
      created_at: "2026-12-01T00:02:00Z",
      capture_id: "capture-id",
      capture_status: "stopped",
      sample_count: 100,
      algorithm_id: "blink_spike_candidates",
      algorithm_version: "1.0.0",
      result_schema: "blink_spike_candidates_v1",
      source_sha256: "a".repeat(64),
      marker_snapshot_sha256: "b".repeat(64),
      marker_snapshot: [],
      warnings: [],
      result: {
        status: "implementation_pending",
        message: "Not implemented.",
        candidates: [],
      },
    });
    const api = createAnalysisApi(request);

    const result = await api.run("capture-id", "blink_spike_candidates");

    expect(request).toHaveBeenCalledWith(
      "/analysis/captures/capture-id/algorithms/blink_spike_candidates",
      "POST",
    );
    expect(result.capture_id).toBe("capture-id");
    expect(result.result.status).toBe("implementation_pending");
  });

  it("rejects responses for a different capture or algorithm", async () => {
    const request = vi.fn().mockResolvedValue({
      id: "c".repeat(64),
      created_at: "2026-12-01T00:02:00Z",
      capture_id: "another-capture",
      capture_status: "stopped",
      sample_count: 100,
      algorithm_id: "blink_spike_candidates",
      algorithm_version: "1.0.0",
      result_schema: "blink_spike_candidates_v1",
      source_sha256: "a".repeat(64),
      marker_snapshot_sha256: "b".repeat(64),
      marker_snapshot: [],
      warnings: [],
      result: {
        status: "implementation_pending",
        message: "Not implemented.",
        candidates: [],
      },
    });
    const api = createAnalysisApi(request);

    await expect(
      api.run("capture-id", "blink_spike_candidates"),
    ).rejects.toThrow("mismatched metadata");
  });

  it("lists metadata-only reports and reopens a saved result", async () => {
    const reportId = "c".repeat(64);
    const request = vi
      .fn()
      .mockResolvedValueOnce([
        {
          id: reportId,
          capture_id: "capture-id",
          algorithm_id: "blink_spike_candidates",
          algorithm_version: "1.0.0",
          created_at: "2026-12-01T00:02:00Z",
          sample_count: 100,
        },
      ])
      .mockResolvedValueOnce({
        id: reportId,
        created_at: "2026-12-01T00:02:00Z",
        capture_id: "capture-id",
        capture_status: "stopped",
        sample_count: 100,
        algorithm_id: "blink_spike_candidates",
        algorithm_version: "1.0.0",
        result_schema: "blink_spike_candidates_v1",
        source_sha256: "a".repeat(64),
        marker_snapshot_sha256: "b".repeat(64),
        marker_snapshot: [],
        warnings: [],
        result: {
          status: "implementation_pending",
          message: "Not implemented.",
          candidates: [],
        },
      });
    const api = createAnalysisApi(request);

    const entries = await api.list("capture-id", "blink_spike_candidates");
    const report = await api.get(
      "capture-id",
      "blink_spike_candidates",
      reportId,
    );

    expect(entries).toHaveLength(1);
    expect(request).toHaveBeenNthCalledWith(
      1,
      "/analysis/captures/capture-id/algorithms/blink_spike_candidates/results",
    );
    expect(request).toHaveBeenNthCalledWith(
      2,
      `/analysis/captures/capture-id/algorithms/blink_spike_candidates/results/${reportId}`,
    );
    expect(report.id).toBe(reportId);
  });
});

it("decodes a bounded, explicitly synthetic demo through the central API", async () => {
  const payload = {
    source: "synthetic",
    sample_rate_hz: 1000,
    injected_spikes: 3,
    threshold: 150,
    samples: Array.from({ length: 3000 }, () => 0),
    candidates: [
      { channel: "synthetic", elapsed_seconds: 0.5, amplitude: 200 },
    ],
  };
  const request = vi.fn().mockResolvedValue(payload);
  const api = createAnalysisApi(request);
  expect((await api.demo()).candidates).toHaveLength(1);
  expect(request).toHaveBeenCalledWith("/analysis/spike-demo");
  request.mockResolvedValue({ ...payload, source: "headband" });
  await expect(api.demo()).rejects.toThrow(
    "Invalid stored-session analysis response",
  );
  request.mockResolvedValue({ ...payload, samples: [NaN] });
  await expect(api.demo()).rejects.toThrow();
});
