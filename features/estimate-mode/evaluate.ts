import { accuracyScore, errorPercent, problemScore } from "@/lib/game/scoring";
import type { ModeResult, Problem, StageConfig } from "@/lib/game/types";

export type EstimateInput = { value: number | null; timeLeftRatio: number; timedOut: boolean };

/** 눈대중 길이(E-01) 채점. 품질 감점은 없다. */
export function evaluate(problem: Problem, input: EstimateInput, stageCfg: StageConfig): ModeResult {
  const base = { problemId: problem.id, timeLeftRatio: Math.min(1, Math.max(0, input.timeLeftRatio)), penalty: 0, detail: {} };
  if (input.value === null) {
    return { ...base, status: input.timedOut ? "timeout" : "invalid", userValue: null, errorPercent: null, accuracy: 0 };
  }
  const error = errorPercent(input.value, problem.target);
  return {
    ...base,
    status: input.timedOut ? "timeout" : "submitted",
    userValue: input.value,
    errorPercent: error,
    accuracy: problemScore(accuracyScore(error, stageCfg), 0),
  };
}
