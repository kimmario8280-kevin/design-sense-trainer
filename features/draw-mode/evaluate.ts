import { accuracyScore, errorPercent, lineMetrics, problemScore, straightnessPenalty } from "@/lib/game/scoring";
import type { ModeResult, Point, Problem, StageConfig } from "@/lib/game/types";

export type DrawInput = { points: Point[]; timeLeftRatio: number; timedOut: boolean };

/** 그리기 길이(D-01) 채점: 오차율 → 스테이지별 정확도 → 직선도 감점 */
export function evaluate(problem: Problem, input: DrawInput, stageCfg: StageConfig): ModeResult {
  const base = { problemId: problem.id, timeLeftRatio: Math.min(1, Math.max(0, input.timeLeftRatio)) };
  const { length, maxDeviation } = lineMetrics(input.points);

  if (input.points.length < 2 || length === 0) {
    return {
      ...base,
      status: input.timedOut ? "timeout" : "invalid",
      userValue: null,
      errorPercent: null,
      accuracy: 0,
      penalty: 0,
      detail: { points: input.points },
    };
  }

  const error = errorPercent(length, problem.target);
  const penalty = straightnessPenalty(maxDeviation, length);
  return {
    ...base,
    status: input.timedOut ? "timeout" : "submitted",
    userValue: length,
    errorPercent: error,
    accuracy: problemScore(accuracyScore(error, stageCfg), penalty),
    penalty,
    detail: { points: input.points, maxDeviation },
  };
}
