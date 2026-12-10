import { describe, expect, test } from "vitest";

import { generateRound } from "@/lib/game/problems";
import { getStage, type ModeResult, type Problem } from "@/lib/game/types";

import * as draw from "./draw-mode";
import * as estimate from "./estimate-mode";

const round = generateRound();
const drawProblem = round.find((p) => p.mode === "draw" && p.type === "length")!;
const estimateProblem = round.find((p) => p.mode === "estimate")!;

function assertShape(r: ModeResult, problem: Problem) {
  expect(r.problemId).toBe(problem.id);
  expect(["submitted", "timeout", "invalid"]).toContain(r.status);
  expect(r.accuracy).toBeGreaterThanOrEqual(0);
  expect(r.accuracy).toBeLessThanOrEqual(100);
  expect(r.timeLeftRatio).toBeGreaterThanOrEqual(0);
  expect(r.timeLeftRatio).toBeLessThanOrEqual(1);
  expect(typeof r.penalty).toBe("number");
  expect(typeof r.detail).toBe("object");
}

describe("모드 공통 인터페이스", () => {
  test("두 모드 모두 index.ts에서 Mode와 evaluate를 내보낸다", () => {
    for (const m of [draw, estimate]) {
      expect(typeof m.Mode).toBe("function");
      expect(typeof m.evaluate).toBe("function");
    }
  });

  test("evaluate 결과가 ModeResult 형식을 지킨다", () => {
    const cfg = getStage(2);
    assertShape(
      draw.evaluate(drawProblem, { points: [{ x: 0, y: 0 }, { x: 50, y: 0 }], timeLeftRatio: 0.7, timedOut: false }, cfg),
      drawProblem,
    );
    assertShape(estimate.evaluate(estimateProblem, { value: 90, timeLeftRatio: 0.2, timedOut: false }, cfg), estimateProblem);
  });

  test("시간 초과에 입력이 없으면 status timeout, accuracy 0", () => {
    const cfg = getStage(1);
    const a = draw.evaluate(drawProblem, { points: [], timeLeftRatio: 0, timedOut: true }, cfg);
    const b = estimate.evaluate(estimateProblem, { value: null, timeLeftRatio: 0, timedOut: true }, cfg);
    for (const r of [a, b]) expect(r).toMatchObject({ status: "timeout", accuracy: 0 });
  });
});
