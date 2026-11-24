/** First-party observation metadata parsing; no sensor data. */
import { expect, it } from "vitest";
import { observationTags, formatObservationTags } from "./tag-input";

it("round trips comma-bearing and quoted labels without changing their identity", () => {
  const tags = [
    "movement, uncertain",
    'a "quoted" observation',
    "incantation_observation",
  ];
  expect(observationTags(formatObservationTags(tags))).toEqual(tags);
});
it("bounds labels before recording starts and rejects malformed quoting", () => {
  expect(() =>
    observationTags(Array.from({ length: 13 }, (_, i) => String(i)).join(",")),
  ).toThrow(/12/);
  expect(() => observationTags("x".repeat(201))).toThrow(/200/);
  expect(() => observationTags('"unfinished')).toThrow(/quote/);
  expect(observationTags(" a, a, b ")).toEqual(["a", "b"]);
});
