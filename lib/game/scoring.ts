import type { Point, StageConfig } from "./types";

/** 6.1 길이 오차율(%) */
export function errorPercent(user: number, target: number): number {
  return (Math.abs(user - target) / target) * 100;
}

/** 6.2 정확도 점수: 만점 허용 이하 100, 0점 오차 이상 0, 사이는 선형 감소 */
export function accuracyScore(error: number, cfg: StageConfig): number {
  if (error <= cfg.fullTol) return 100;
  if (error >= cfg.zeroTol) return 0;
  return (100 * (cfg.zeroTol - error)) / (cfg.zeroTol - cfg.fullTol);
}

/**
 * 그린 선의 길이(시작점과 끝점 사이 거리)와,
 * 시작점-끝점을 잇는 직선에서 가장 멀리 벗어난 점까지의 거리(최대 편차)를 잰다.
 */
export function lineMetrics(points: Point[]): { length: number; maxDeviation: number } {
  if (points.length < 2) return { length: 0, maxDeviation: 0 };
  const a = points[0];
  const b = points[points.length - 1];
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length === 0) {
    const far = points.reduce((m, p) => Math.max(m, Math.hypot(p.x - a.x, p.y - a.y)), 0);
    return { length: 0, maxDeviation: far };
  }
  let maxDeviation = 0;
  for (const p of points) {
    const d = Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / length;
    if (d > maxDeviation) maxDeviation = d;
  }
  return { length, maxDeviation };
}

const STRAIGHT_FREE_RATIO = 0.03; // 6.3: 최대 편차 / 선 길이가 3%를 넘으면 감점
const STRAIGHT_FULL_RATIO = 0.1; // 10% 이상 휘면 최대 감점
const STRAIGHT_MAX_PENALTY = 15;

/** 6.3 직선도 감점(0~15). 3% 초과분에 비례해 늘어나 10%에서 최대가 된다. */
export function straightnessPenalty(maxDeviation: number, length: number): number {
  if (length <= 0) return 0;
  const ratio = maxDeviation / length;
  if (ratio <= STRAIGHT_FREE_RATIO) return 0;
  const t = Math.min(1, (ratio - STRAIGHT_FREE_RATIO) / (STRAIGHT_FULL_RATIO - STRAIGHT_FREE_RATIO));
  return STRAIGHT_MAX_PENALTY * t;
}

/** 문제 정확도 점수 = max(0, 정확도 − 감점), 정수 반올림 */
export function problemScore(accuracy: number, penalty: number): number {
  return Math.round(Math.max(0, accuracy - penalty));
}
