import { accuracyScore, errorPercent, fitCircle, lineMetrics, problemScore, straightnessPenalty } from "@/lib/game/scoring";
import type { ModeResult, Point, Problem, StageConfig } from "@/lib/game/types";

export type DrawInput = { points: Point[]; timeLeftRatio: number; timedOut: boolean };

/** 원으로 인정하려면 필요한 최소 점 수와, 그린 선이 둘레를 채운 최소 비율(6.5). */
export const MIN_CIRCLE_POINTS = 10;
export const MIN_CIRCLE_COVERAGE = 0.5;
/** 직선으로 보려면 시작점-끝점 거리가 이 이상이고, 선이 이 비율 넘게 휘지 않아야 한다. 이 직선은 원의 반지름이다. */
export const MIN_RADIUS = 3;
export const MAX_RADIUS_BOW = 0.15;

export type DrawnCircle = { center: Point; r: number; kind: "radius" | "path" };

/**
 * 손으로 그린 점들을 정원으로 보정한다.
 * - 곧은 선을 그으면 시작점이 중심, 선의 길이가 반지름인 원이다(kind "radius").
 * - 그 밖에는 점들에 최소제곱으로 맞춘 원이다(kind "path"). 점이 모자라거나 한 바퀴의 절반도 못 채우면 null.
 */
export function completeCircle(points: Point[]): DrawnCircle | null {
  if (points.length >= 2) {
    const { length, maxDeviation } = lineMetrics(points);
    if (length >= MIN_RADIUS && maxDeviation / length <= MAX_RADIUS_BOW) {
      return { center: points[0], r: length, kind: "radius" };
    }
  }
  if (points.length < MIN_CIRCLE_POINTS) return null;
  const fit = fitCircle(points);
  if (!fit || fit.coverage < MIN_CIRCLE_COVERAGE) return null;
  return { center: fit.center, r: fit.r, kind: "path" };
}

/** 그리기 채점: 길이(D-01)는 오차율 → 정확도, 원(D-03)은 정원으로 보정한 지름의 오차율 → 정확도 */
export function evaluate(problem: Problem, input: DrawInput, stageCfg: StageConfig): ModeResult {
  const base = { problemId: problem.id, timeLeftRatio: Math.min(1, Math.max(0, input.timeLeftRatio)) };
  if (problem.type === "circle") return evaluateCircle(problem, input, stageCfg, base);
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

function evaluateCircle(
  problem: Problem,
  input: DrawInput,
  stageCfg: StageConfig,
  base: { problemId: string; timeLeftRatio: number },
): ModeResult {
  const fit = completeCircle(input.points);
  if (!fit) {
    // 원이 완성되지 않았다: 0점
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
  const diameter = fit.r * 2;
  const error = errorPercent(diameter, problem.target);
  return {
    ...base,
    status: input.timedOut ? "timeout" : "submitted",
    userValue: diameter,
    errorPercent: error,
    accuracy: problemScore(accuracyScore(error, stageCfg), 0),
    penalty: 0,
    detail: { points: input.points, center: fit.center, radius: fit.r, kind: fit.kind },
  };
}
