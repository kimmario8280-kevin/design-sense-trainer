import { describe, expect, test } from "vitest";

import { BLOCK, generateRound } from "./problems";

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe("generateRound", () => {
  const round = generateRound(seeded(1));

  test("그리기 길이 5문제와 눈대중 길이 5문제, 모두 10문제", () => {
    expect(round).toHaveLength(10);
    expect(round.filter((p) => p.mode === "draw")).toHaveLength(5);
    expect(round.filter((p) => p.mode === "estimate")).toHaveLength(5);
    expect(round.every((p) => p.type === "length")).toBe(true);
  });

  test("그리기 목표는 20–200mm 5mm 단위, 눈대중 목표는 20–200mm 정수", () => {
    for (const p of round) {
      expect(p.target).toBeGreaterThanOrEqual(20);
      expect(p.target).toBeLessThanOrEqual(200);
      if (p.mode === "draw") expect(p.target % 5).toBe(0);
      else expect(Number.isInteger(p.target)).toBe(true);
    }
  });

  test("시간 제한: 그리기 10초, 눈대중 관찰 5초 + 답변 10초", () => {
    for (const p of round) expect(p.timeLimitMs).toBe(p.mode === "draw" ? 10000 : 15000);
  });

  test("눈대중 슬라이더 시작값은 0–250 범위 정수, 문제 id는 서로 다르다", () => {
    for (const p of round.filter((q) => q.mode === "estimate")) {
      expect(p.sliderStart).toBeGreaterThanOrEqual(0);
      expect(p.sliderStart).toBeLessThanOrEqual(250);
      expect(Number.isInteger(p.sliderStart)).toBe(true);
    }
    expect(new Set(round.map((p) => p.id)).size).toBe(10);
  });

  test("라운드마다 순서와 값이 달라진다", () => {
    const a = generateRound(seeded(1)).map((p) => `${p.mode}${p.target}`).join();
    const b = generateRound(seeded(2)).map((p) => `${p.mode}${p.target}`).join();
    expect(a).not.toBe(b);
  });

  test("눈대중 두 블록은 최대 250mm 답변까지 도면 안에 들어간다", () => {
    for (let seed = 1; seed < 60; seed++) {
      for (const p of generateRound(seeded(seed)).filter((q) => q.mode === "estimate")) {
        const { origin } = p.geometry;
        expect(p.geometry.baseAngle).toBe(0);
        expect(origin.x - BLOCK.width).toBeGreaterThanOrEqual(0);
        expect(origin.x + 250 + BLOCK.width).toBeLessThanOrEqual(300);
        expect(origin.y - BLOCK.height / 2).toBeGreaterThanOrEqual(0);
        expect(origin.y + BLOCK.height / 2).toBeLessThanOrEqual(170);
      }
    }
  });
});
