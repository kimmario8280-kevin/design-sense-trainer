import { describe, expect, test } from "vitest";

import { generateRound } from "@/lib/game/problems";
import { getStage, type Problem } from "@/lib/game/types";

import { evaluate } from "./evaluate";

const problem: Problem = { ...generateRound().find((p) => p.mode === "estimate")!, target: 80 };

describe("눈대중 길이 채점", () => {
  test("정답과 같으면 accuracy 100", () => {
    const r = evaluate(problem, { value: 80, timeLeftRatio: 0.4, timedOut: false }, getStage(1));
    expect(r).toMatchObject({ status: "submitted", userValue: 80, errorPercent: 0, accuracy: 100, penalty: 0 });
  });

  test("오차가 크면 스테이지 기준으로 감점된다 (인턴 ±3% 만점, 0점 30%)", () => {
    // 80 -> 88 은 10% 오차: 100 * (30-10)/(30-3)
    const r = evaluate(problem, { value: 88, timeLeftRatio: 0.4, timedOut: false }, getStage(1));
    expect(r.errorPercent).toBeCloseTo(10);
    expect(r.accuracy).toBe(74);
  });

  test("답변 null(미입력)은 0점 처리", () => {
    const r = evaluate(problem, { value: null, timeLeftRatio: 0, timedOut: true }, getStage(1));
    expect(r).toMatchObject({ status: "timeout", accuracy: 0, userValue: null });
  });

  test("시간이 끝나면 현재 값으로 채점하고 status는 timeout", () => {
    const r = evaluate(problem, { value: 80, timeLeftRatio: 0, timedOut: true }, getStage(1));
    expect(r).toMatchObject({ status: "timeout", accuracy: 100 });
  });
});
