/** First-party review HTTP adapter composed by api.ts. Contract: backend/analysis/api.py. */
import { array } from "../api-decode";
import { invalidReview, review, reviewIndex } from "./review-decode";
import type { ReviewApi } from "./review-types";

export class ReviewRequestError extends Error {}

export function createReviewApi(fetcher: typeof fetch): ReviewApi {
  const path = (id: string) =>
    `/api/captures/${encodeURIComponent(id)}/reviews`;

  async function request(url: string, options?: RequestInit): Promise<unknown> {
    const response = await (options ? fetcher(url, options) : fetcher(url));
    if (!response.ok)
      throw new ReviewRequestError(
        `Observation review service returned HTTP ${String(response.status)}.`,
      );
    const value: unknown = await response.json();
    return value;
  }

  return {
    list: async (captureId) => {
      const entries = array(await request(path(captureId)), reviewIndex);
      if (entries.some((entry) => entry.capture_id !== captureId))
        return invalidReview();
      return entries;
    },
    get: async (captureId, reportId) => {
      const result = review(
        await request(`${path(captureId)}/${encodeURIComponent(reportId)}`),
      );
      if (result.capture_id !== captureId || result.id !== reportId)
        return invalidReview();
      return result;
    },
    create: async (captureId, rangeId) => {
      const result = review(
        await request(path(captureId), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ range_id: rangeId }),
        }),
      );
      if (result.capture_id !== captureId || result.range_id !== rangeId)
        return invalidReview();
      return result;
    },
  };
}
