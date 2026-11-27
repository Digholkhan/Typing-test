import { describe, expect, it } from "vitest";
import { ResultInputSchema, validateTimingSamples } from "@typeflow/shared";

const validPayload = {
  config: { mode: "time", amount: 15, punctuation: false, numbers: false, capitalization: false, difficulty: "normal", stopOnError: "off", language: "english" },
  wpm: 75, rawWpm: 80, accuracy: 98, consistency: 90, elapsedMs: 15000,
  samples: [0, 100, 230, 315, 480].map((at, second) => ({ second, wpm: 75, rawWpm: 80, errors: 0 })),
  keystrokeTimes: [0, 100, 230, 315, 480]
};

describe("result API validation", () => {
  it("accepts plausible bounded results and rejects impossible WPM", () => {
    expect(ResultInputSchema.safeParse(validPayload).success).toBe(true);
    expect(ResultInputSchema.safeParse({ ...validPayload, wpm: 351 }).success).toBe(false);
  });
  it("requires nonuniform timing intervals for a sample set", () => {
    expect(validateTimingSamples([0, 100, 230, 315, 480].map((at) => ({ at })))).toBe(true);
    expect(validateTimingSamples([0, 100, 200, 300, 400].map((at) => ({ at })))).toBe(false);
  });
});
