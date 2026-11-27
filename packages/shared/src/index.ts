import { z } from "zod";

export const TestModeSchema = z.enum(["time", "words", "quote", "zen", "custom"]);
export const DifficultySchema = z.enum(["normal", "expert", "master"]);
export const StopOnErrorSchema = z.enum(["off", "letter", "word"]);
export const TestConfigSchema = z.object({
  mode: TestModeSchema,
  amount: z.number().int().min(1).max(3600),
  punctuation: z.boolean().default(false),
  numbers: z.boolean().default(false),
  capitalization: z.boolean().default(false),
  difficulty: DifficultySchema.default("normal"),
  stopOnError: StopOnErrorSchema.default("off"),
  language: z.enum(["english", "english1000", "bangla"]).default("english")
});
export const ResultInputSchema = z.object({
  config: TestConfigSchema,
  wpm: z.number().min(0).max(350),
  rawWpm: z.number().min(0).max(500),
  accuracy: z.number().min(0).max(100),
  consistency: z.number().min(0).max(100),
  elapsedMs: z.number().int().min(1000).max(3600000),
  samples: z.array(z.object({ second: z.number().int().min(0), wpm: z.number().min(0).max(500), rawWpm: z.number().min(0).max(500), errors: z.number().int().min(0) })).max(3600),
  keystrokeTimes: z.array(z.number().int().min(0)).min(5).max(20000)
});

export type TestMode = z.infer<typeof TestModeSchema>;
export type TestConfig = z.infer<typeof TestConfigSchema>;
export type Difficulty = z.infer<typeof DifficultySchema>;
export type StopOnError = z.infer<typeof StopOnErrorSchema>;
export type MetricSample = { second: number; wpm: number; rawWpm: number; errors: number };
export type TestMetrics = {
  wpm: number;
  rawWpm: number;
  accuracy: number;
  consistency: number;
  elapsedMs: number;
  correct: number;
  incorrect: number;
  extra: number;
  missed: number;
  samples: MetricSample[];
};

export type Keystroke = { key: string; at: number; correct: boolean; extra?: boolean };
export type ResultRecord = TestMetrics & { id: string; config: TestConfig; createdAt: string; best?: boolean };

export function calculateMetrics(input: {
  correctChars: number;
  typedChars: number;
  elapsedMs: number;
  correctKeys: number;
  totalKeys: number;
  correct: number;
  incorrect: number;
  extra: number;
  missed: number;
  perSecondRawWpm: number[];
  errorsBySecond?: number[];
}): TestMetrics {
  const minutes = Math.max(input.elapsedMs / 60000, 1 / 3600);
  const average = input.perSecondRawWpm.length
    ? input.perSecondRawWpm.reduce((sum, value) => sum + value, 0) / input.perSecondRawWpm.length
    : 0;
  const variance = input.perSecondRawWpm.length
    ? input.perSecondRawWpm.reduce((sum, value) => sum + (value - average) ** 2, 0) / input.perSecondRawWpm.length
    : 0;
  const cv = average > 0 ? Math.sqrt(variance) / average : 0;
  const count = Math.max(input.perSecondRawWpm.length, 1);
  const samples = input.perSecondRawWpm.map((rawWpm, second) => ({
    second,
    rawWpm: Math.round(rawWpm * 10) / 10,
    wpm: Math.round((input.correctChars / 5 / Math.max(second + 1, 1) * 60) * 10) / 10,
    errors: input.errorsBySecond?.[second] ?? 0
  }));
  return {
    wpm: Math.round((input.correctChars / 5 / minutes) * 10) / 10,
    rawWpm: Math.round((input.typedChars / 5 / minutes) * 10) / 10,
    accuracy: input.totalKeys ? Math.round((input.correctKeys / input.totalKeys) * 1000) / 10 : 100,
    consistency: input.perSecondRawWpm.length > 1 ? Math.max(0, Math.round((100 - Math.min(cv / Math.sqrt(count) * 100, 100)) * 10) / 10) : 100,
    elapsedMs: input.elapsedMs,
    correct: input.correct,
    incorrect: input.incorrect,
    extra: input.extra,
    missed: input.missed,
    samples
  };
}

export function validateTimingSamples(samples: Array<{ at: number }>): boolean {
  if (samples.length < 5) return samples.length === 0;
  const intervals = samples.slice(1).map((sample, index) => sample.at - samples[index].at);
  if (intervals.some((interval) => interval < 15 || interval > 10000)) return false;
  return new Set(intervals).size >= Math.min(3, intervals.length);
}
