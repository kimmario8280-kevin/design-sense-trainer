import { describe, expect, test } from "vitest";

import { generateRound } from "./problems";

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

  test("시간 제한: 그리기 5초, 눈대중 관찰 3초 + 답변 5초", () => {
    for (const p of round) expect(p.timeLimitMs).toBe(p.mode === "draw" ? 5000 : 8000);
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

  test("눈대중 선과 최대 250mm 미리보기가 도면 안에 들어간다", () => {
    for (let seed = 1; seed < 60; seed++) {
      for (const p of generateRound(seeded(seed)).filter((q) => q.mode === "estimate")) {
        const rad = (p.geometry.baseAngle * Math.PI) / 180;
        const end = {
          x: p.geometry.origin.x + 250 * Math.cos(rad),
          y: p.geometry.origin.y + 250 * Math.sin(rad),
        };
        for (const pt of [p.geometry.origin, end]) {
          expect(pt.x).toBeGreaterThanOrEqual(0);
          expect(pt.x).toBeLessThanOrEqual(300);
          expect(pt.y).toBeGreaterThanOrEqual(0);
          expect(pt.y).toBeLessThanOrEqual(170);
        }
      }
    }
  });
});
