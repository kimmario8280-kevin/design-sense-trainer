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

export type CircleFit = { center: Point; r: number; coverage: number };

const FIT_SAMPLES = 72;
const COVERAGE_BINS = 36;

/** 그린 경로를 길이 기준으로 고르게 나눈다. 마우스를 천천히 움직인 구간에 점이 몰려 피팅이 쏠리는 것을 막는다. */
function resample(points: Point[], count: number): Point[] {
  const lengths: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  }
  const total = lengths[lengths.length - 1];
  if (total === 0) return [];
  const out: Point[] = [];
  let seg = 1;
  for (let k = 0; k < count; k++) {
    const d = (total * k) / (count - 1);
    while (seg < points.length - 1 && lengths[seg] < d) seg++;
    const span = lengths[seg] - lengths[seg - 1] || 1;
    const t = (d - lengths[seg - 1]) / span;
    out.push({
      x: points[seg - 1].x + (points[seg].x - points[seg - 1].x) * t,
      y: points[seg - 1].y + (points[seg].y - points[seg - 1].y) * t,
    });
  }
  return out;
}

/**
 * 6.5 원 피팅: 대수적 최소제곱(Kåsa)으로 중심과 반지름을 구한다.
 * coverage는 중심 둘레를 10°씩 36칸으로 나눴을 때 그린 선이 지나간 칸의 비율(0~1)이다.
 * 점이 모자라거나 한 줄로 늘어서서 원을 정할 수 없으면 null.
 */
export function fitCircle(points: Point[]): CircleFit | null {
  if (points.length < 3) return null;
  const pts = resample(points, FIT_SAMPLES);
  if (pts.length === 0) return null;
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n;
  const my = pts.reduce((s, p) => s + p.y, 0) / n;
  let suu = 0, suv = 0, svv = 0, suuu = 0, svvv = 0, suvv = 0, svuu = 0;
  for (const p of pts) {
    const u = p.x - mx;
    const v = p.y - my;
    suu += u * u;
    suv += u * v;
    svv += v * v;
    suuu += u * u * u;
    svvv += v * v * v;
    suvv += u * v * v;
    svuu += v * u * u;
  }
  const det = suu * svv - suv * suv;
  if (Math.abs(det) < 1e-9) return null;
  const b1 = 0.5 * (suuu + suvv);
  const b2 = 0.5 * (svvv + svuu);
  const uc = (svv * b1 - suv * b2) / det;
  const vc = (suu * b2 - suv * b1) / det;
  const r = Math.sqrt(uc * uc + vc * vc + (suu + svv) / n);
  const center = { x: mx + uc, y: my + vc };
  const bins = new Set<number>();
  for (const p of pts) {
    const angle = Math.atan2(p.y - center.y, p.x - center.x);
    bins.add(Math.floor(((angle + Math.PI) / (2 * Math.PI)) * COVERAGE_BINS) % COVERAGE_BINS);
  }
  return { center, r, coverage: bins.size / COVERAGE_BINS };
}
