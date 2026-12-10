import { describe, expect, test } from "vitest";

import { accuracyScore, errorPercent, lineMetrics, problemScore, straightnessPenalty } from "./scoring";
import { getStage } from "./types";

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
