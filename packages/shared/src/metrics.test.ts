import { describe, expect, it } from "vitest";
import { calculateMetrics, validateTimingSamples } from "./index.js";

describe("calculateMetrics", () => {
  it("calculates standard typing metrics and handles empty input", () => {
    const empty = calculateMetrics({ correctChars: 0, typedChars: 0, elapsedMs: 0, correctKeys: 0, totalKeys: 0, correct: 0, incorrect: 0, extra: 0, missed: 0, perSecondRawWpm: [] });
    expect(empty.accuracy).toBe(100);
    expect(empty.wpm).toBe(0);
    const result = calculateMetrics({ correctChars: 100, typedChars: 120, elapsedMs: 60000, correctKeys: 9, totalKeys: 10, correct: 9, incorrect: 1, extra: 0, missed: 0, perSecondRawWpm: [40, 40] });
    expect(result.wpm).toBe(20);
    expect(result.rawWpm).toBe(24);
    expect(result.accuracy).toBe(90);
    expect(result.consistency).toBe(100);
  });
});

describe("validateTimingSamples", () => {
  it("rejects implausible and perfectly uniform long samples", () => {
    expect(validateTimingSamples([0, 20, 40, 60, 80, 100].map((at) => ({ at })))).toBe(false);
    expect(validateTimingSamples([0, 100, 240, 330, 490, 610].map((at) => ({ at })))).toBe(true);
  });
});
