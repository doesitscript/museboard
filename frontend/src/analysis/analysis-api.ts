import { array } from "../api-decode";
import { algorithm, reportIndex, result, spikeDemo } from "./analysis-decode";
import type { AnalysisApi } from "./analysis-types";

type RequestFn = (
  path: string,
  method?: string,
  body?: object,
) => Promise<unknown>;

export function createAnalysisApi(request: RequestFn): AnalysisApi {
  const algorithmPath = (captureId: string, algorithmId: string) =>
    `/analysis/captures/${encodeURIComponent(captureId)}/algorithms/${encodeURIComponent(algorithmId)}`;
  return {
    demo: async () => spikeDemo(await request("/analysis/spike-demo")),
    algorithms: async () =>
      array(await request("/analysis/algorithms"), algorithm),
    list: async (captureId, algorithmId) => {
      const entries = array(
        await request(`${algorithmPath(captureId, algorithmId)}/results`),
        reportIndex,
      );
      if (
        entries.some(
          (entry) =>
            entry.capture_id !== captureId ||
            entry.algorithm_id !== algorithmId,
        )
      ) {
        throw new Error("Stored-session analysis returned mismatched metadata");
      }
      return entries;
    },
    get: async (captureId, algorithmId, reportId) => {
      const response = result(
        await request(
          `${algorithmPath(captureId, algorithmId)}/results/${encodeURIComponent(reportId)}`,
        ),
      );
      if (
        response.capture_id !== captureId ||
        response.algorithm_id !== algorithmId ||
        response.id !== reportId
      ) {
        throw new Error("Stored-session analysis returned mismatched metadata");
      }
      return response;
    },
    run: async (captureId, algorithmId) => {
      const response = result(
        await request(algorithmPath(captureId, algorithmId), "POST"),
      );
      if (
        response.capture_id !== captureId ||
        response.algorithm_id !== algorithmId
      ) {
        throw new Error("Stored-session analysis returned mismatched metadata");
      }
      return response;
    },
  };
}
