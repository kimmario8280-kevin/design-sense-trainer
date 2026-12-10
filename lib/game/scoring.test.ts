import { describe, expect, test } from "vitest";

import { accuracyScore, errorPercent, lineMetrics, problemScore, straightnessPenalty, fitCircle } from "./scoring";
import { getStage, type Point } from "./types";

describe("길이 오차율", () => {
  test("|사용자값 − 목표값| / 목표값 × 100", () => {
    expect(errorPercent(110, 100)).toBeCloseTo(10);
    expect(errorPercent(90, 100)).toBeCloseTo(10);
    expect(errorPercent(100, 100)).toBe(0);
  });
});

describe("정확도 점수 경계값", () => {
  const intern = getStage(1); // 만점 ±3%, 0점 30%
  test("만점 허용 오차 이하는 정확히 100점", () => {
    expect(accuracyScore(0, intern)).toBe(100);
    expect(accuracyScore(3, intern)).toBe(100);
  });
  test("0점 오차 이상은 정확히 0점", () => {
    expect(accuracyScore(30, intern)).toBe(0);
    expect(accuracyScore(80, intern)).toBe(0);
  });
  test("그 사이는 선형 감소", () => {
    expect(accuracyScore(16.5, intern)).toBeCloseTo(50);
  });
  test("같은 오차라도 높은 스테이지일수록 점수가 낮다", () => {
    const scores = [1, 2, 3, 4, 5].map((s) => accuracyScore(8, getStage(s)));
    for (let i = 1; i < scores.length; i++) expect(scores[i]).toBeLessThan(scores[i - 1]);
  });
});

describe("직선 측정과 직선도 감점", () => {
  test("길이는 시작점과 끝점 사이 거리", () => {
    const m = lineMetrics([
      { x: 0, y: 0 },
      { x: 30, y: 0 },
      { x: 30, y: 40 },
    ]);
    expect(m.length).toBeCloseTo(50);
  });
  test("곧은 선은 편차 0", () => {
    const m = lineMetrics([
      { x: 0, y: 0 },
      { x: 50, y: 50 },
      { x: 100, y: 100 },
    ]);
    expect(m.maxDeviation).toBeCloseTo(0);
  });
  test("가운데가 휘면 최대 편차를 잰다", () => {
    const m = lineMetrics([
      { x: 0, y: 0 },
      { x: 50, y: 10 },
      { x: 100, y: 0 },
    ]);
    expect(m.maxDeviation).toBeCloseTo(10);
  });
  test("편차가 길이의 3% 이하면 감점 없음, 크게 휘면 최대 15점", () => {
    expect(straightnessPenalty(3, 100)).toBe(0);
    expect(straightnessPenalty(50, 100)).toBe(15);
    const mid = straightnessPenalty(6.5, 100);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(15);
  });
});

describe("문제 정확도 점수", () => {
  test("감점을 빼고 0 미만은 0, 정수 반올림", () => {
    expect(problemScore(100, 15)).toBe(85);
    expect(problemScore(10, 15)).toBe(0);
    expect(problemScore(80.4, 0)).toBe(80);
  });
});

function arc(cx: number, cy: number, r: number, from: number, to: number, count: number, noise = 0): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const a = from + ((to - from) * i) / (count - 1);
    const rr = r * (1 + noise * Math.sin(i * 12.9898));
    return { x: cx + rr * Math.cos(a), y: cy + rr * Math.sin(a) };
  });
}

describe("원 피팅 (6.5)", () => {
  test("완벽한 원은 지름 오차 0.1% 이내로 피팅된다", () => {
    const fit = fitCircle(arc(150, 85, 40, 0, Math.PI * 2, 60))!;
    expect(Math.abs((fit.r * 2 - 80) / 80)).toBeLessThan(0.001);
    expect(fit.center.x).toBeCloseTo(150, 0);
    expect(fit.center.y).toBeCloseTo(85, 0);
    expect(fit.coverage).toBe(1);
  });

  test("손으로 그린 것처럼 흔들려도 지름 오차 2% 이내로 피팅된다", () => {
    const fit = fitCircle(arc(100, 60, 50, 0.3, 0.3 + Math.PI * 2, 120, 0.03))!;
    expect(Math.abs((fit.r * 2 - 100) / 100)).toBeLessThan(0.02);
  });

  test("점이 고르지 않게 몰려 있어도 길이 기준으로 고르게 맞춘다", () => {
    const dense = arc(100, 60, 30, 0, 1, 200);
    const sparse = arc(100, 60, 30, 1, Math.PI * 2, 20);
    const fit = fitCircle([...dense, ...sparse])!;
    expect(Math.abs((fit.r * 2 - 60) / 60)).toBeLessThan(0.02);
  });

  test("반원은 한 바퀴의 절반 안팎만 채운 것으로 잰다", () => {
    const fit = fitCircle(arc(100, 60, 40, 0, Math.PI, 40))!;
    expect(fit.coverage).toBeGreaterThan(0.45);
    expect(fit.coverage).toBeLessThan(0.6);
  });

  test("한 줄로 그은 선이나 점이 모자라면 null", () => {
    expect(fitCircle([{ x: 0, y: 0 }, { x: 10, y: 0 }])).toBeNull();
    expect(fitCircle(Array.from({ length: 10 }, (_, i) => ({ x: i * 5, y: 20 })))).toBeNull();
    expect(fitCircle(Array.from({ length: 10 }, () => ({ x: 5, y: 5 })))).toBeNull();
  });
});
