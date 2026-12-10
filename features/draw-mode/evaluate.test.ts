import { describe, expect, test } from "vitest";

import { generateRound } from "@/lib/game/problems";
import { getStage, type Point, type Problem } from "@/lib/game/types";

import { evaluate } from "./evaluate";

const problem: Problem = { ...generateRound().find((p) => p.mode === "draw")!, target: 100 };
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
