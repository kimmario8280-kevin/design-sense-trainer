import { describe, expect, test } from "vitest";

import { generateRound } from "@/lib/game/problems";
import { getStage, type Point, type Problem } from "@/lib/game/types";

import { completeCircle, evaluate } from "./evaluate";

const problem: Problem = { ...generateRound().find((p) => p.mode === "draw" && p.type === "length")!, target: 100 };
const circleProblem: Problem = { ...generateRound().find((p) => p.mode === "draw" && p.type === "circle")!, target: 80 };

function circle(diameter: number, count = 60, from = 0, to = Math.PI * 2): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const a = from + ((to - from) * i) / (count - 1);
    return { x: 150 + (diameter / 2) * Math.cos(a), y: 85 + (diameter / 2) * Math.sin(a) };
  });
}
const stage1 = getStage(1);
const stage5 = getStage(5);

function line(length: number, bow = 0): Point[] {
  return [
    { x: 10, y: 10 },
    { x: 10 + length / 2, y: 10 + bow },
    { x: 10 + length, y: 10 },
  ];
}

describe("그리기 길이 채점", () => {
  test("정답과 같은 길이면 accuracy 100, 오차 0", () => {
    const r = evaluate(problem, { points: line(100), timeLeftRatio: 0.5, timedOut: false }, stage1);
    expect(r).toMatchObject({ status: "submitted", userValue: 100, errorPercent: 0, accuracy: 100, penalty: 0, timeLeftRatio: 0.5 });
  });

  test("스테이지 허용 오차가 적용된다: 같은 10% 오차가 인턴은 74점, 수석은 0점", () => {
    const input = { points: line(110), timeLeftRatio: 0.3, timedOut: false };
    expect(evaluate(problem, input, stage1).accuracy).toBe(74);
    expect(evaluate(problem, input, stage5).accuracy).toBe(0);
  });

  test("선이 많이 휘면 직선도 감점이 반영된다", () => {
    const r = evaluate(problem, { points: line(100, 20), timeLeftRatio: 0.3, timedOut: false }, stage1);
    expect(r.penalty).toBe(15);
    expect(r.accuracy).toBe(85);
  });

  test("그린 것이 없는 채로 시간이 끝나면 timeout, 0점", () => {
    const r = evaluate(problem, { points: [], timeLeftRatio: 0, timedOut: true }, stage1);
    expect(r).toMatchObject({ status: "timeout", accuracy: 0, userValue: null, errorPercent: null });
  });

  test("시간이 끝났어도 그린 선이 있으면 그 선으로 채점한다", () => {
    const r = evaluate(problem, { points: line(100), timeLeftRatio: 0, timedOut: true }, stage1);
    expect(r.status).toBe("timeout");
    expect(r.accuracy).toBe(100);
  });
});

describe("그리기 원 채점", () => {
  test("지름이 같은 원은 accuracy 100, 오차 0에 가깝다", () => {
    const r = evaluate(circleProblem, { points: circle(80), timeLeftRatio: 0.5, timedOut: false }, stage1);
    expect(r.status).toBe("submitted");
    expect(r.errorPercent).toBeLessThan(0.1);
    expect(r.accuracy).toBe(100);
    expect(r.penalty).toBe(0);
  });

  test("찌그러져도 정원으로 보정해 지름을 잰다", () => {
    // 가로로 5% 눌린 타원: 보정한 원의 지름은 두 축 사이 값이다.
    const squashed = circle(80).map((p) => ({ x: 150 + (p.x - 150) * 0.95, y: p.y }));
    const r = evaluate(circleProblem, { points: squashed, timeLeftRatio: 0.5, timedOut: false }, stage1);
    expect(r.userValue).toBeGreaterThan(76);
    expect(r.userValue).toBeLessThan(80);
  });

  test("스테이지 허용 오차가 적용된다: 지름 20% 오차가 인턴은 약 37점, 수석은 0점", () => {
    const input = { points: circle(96), timeLeftRatio: 0.3, timedOut: false };
    expect(Math.abs(evaluate(circleProblem, input, stage1).accuracy - 37)).toBeLessThanOrEqual(1);
    expect(evaluate(circleProblem, input, stage5).accuracy).toBe(0);
  });

  test("곧은 선을 그으면 시작점을 중심으로 한 반지름으로 보고 원을 만든다", () => {
    const radius: Point[] = [{ x: 100, y: 60 }, { x: 110, y: 61 }, { x: 125, y: 59 }, { x: 140, y: 60 }];
    const r = evaluate(circleProblem, { points: radius, timeLeftRatio: 0.5, timedOut: false }, stage1);
    expect(r.userValue).toBeCloseTo(80, 0);
    expect(r.accuracy).toBe(100);
    expect(r.detail).toMatchObject({ kind: "radius", center: { x: 100, y: 60 } });
  });

  test("반지름 선이 너무 짧거나 휘어 있으면 반지름으로 보지 않는다", () => {
    expect(completeCircle([{ x: 0, y: 0 }, { x: 2, y: 0 }])).toBeNull();
    expect(completeCircle(circle(80, 40, 0, Math.PI / 2))).toBeNull();
    expect(completeCircle(circle(80))?.kind).toBe("path");
  });

  test("한 바퀴의 절반도 못 채웠거나 점이 10개 미만이면 invalid, 0점", () => {
    const quarter = evaluate(circleProblem, { points: circle(80, 40, 0, Math.PI / 2), timeLeftRatio: 0.5, timedOut: false }, stage1);
    expect(quarter).toMatchObject({ status: "invalid", accuracy: 0, userValue: null, errorPercent: null });
    const few = evaluate(circleProblem, { points: circle(80, 8), timeLeftRatio: 0.5, timedOut: false }, stage1);
    expect(few.status).toBe("invalid");
  });

  test("시간이 끝났을 때 원이 완성되지 않았으면 timeout", () => {
    expect(evaluate(circleProblem, { points: [], timeLeftRatio: 0, timedOut: true }, stage1).status).toBe("timeout");
  });
});
