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

  test("그리기 5문제와 눈대중 5문제, 모두 10문제이고 각각 길이 3 + 원 2", () => {
    expect(round).toHaveLength(10);
    for (const mode of ["draw", "estimate"] as const) {
      const ofMode = round.filter((p) => p.mode === mode);
      expect(ofMode).toHaveLength(5);
      expect(ofMode.filter((p) => p.type === "length")).toHaveLength(3);
      expect(ofMode.filter((p) => p.type === "circle")).toHaveLength(2);
    }
  });

  test("목표 범위: 길이 20–200mm, 원 지름 20–150mm, 그리기는 5mm 단위, 눈대중은 정수", () => {
    for (let seed = 1; seed < 40; seed++) {
      for (const p of generateRound(seeded(seed))) {
        const max = p.type === "length" ? 200 : 150;
        expect(p.target).toBeGreaterThanOrEqual(20);
        expect(p.target).toBeLessThanOrEqual(max);
        if (p.mode === "draw") expect(p.target % 5).toBe(0);
        else expect(Number.isInteger(p.target)).toBe(true);
      }
    }
  });

  test("그리기 원 문제는 지름을 안내한다", () => {
    const circle = round.find((p) => p.mode === "draw" && p.type === "circle")!;
    expect(circle.prompt).toContain(`Ø${circle.target}`);
  });

  test("시간 제한: 그리기 10초, 눈대중 10초", () => {
    for (const p of round) expect(p.timeLimitMs).toBe(10000);
  });

  test("눈대중 슬라이더 시작값은 0–최댓값(길이 250, 원 200) 범위 정수, 문제 id는 서로 다르다", () => {
    for (const p of round.filter((q) => q.mode === "estimate")) {
      expect(p.sliderMax).toBe(p.type === "length" ? 250 : 200);
      expect(p.sliderStart).toBeGreaterThanOrEqual(0);
      expect(p.sliderStart).toBeLessThanOrEqual(p.sliderMax);
      expect(Number.isInteger(p.sliderStart)).toBe(true);
    }
    expect(new Set(round.map((p) => p.id)).size).toBe(10);
  });

  test("라운드마다 순서와 값이 달라진다", () => {
    const a = generateRound(seeded(1)).map((p) => `${p.mode}${p.target}`).join();
    const b = generateRound(seeded(2)).map((p) => `${p.mode}${p.target}`).join();
    expect(a).not.toBe(b);
  });

  test("눈대중 길이의 두 블록은 최대 250mm 답변까지 도면 안에 들어간다", () => {
    for (let seed = 1; seed < 60; seed++) {
      for (const p of generateRound(seeded(seed)).filter((q) => q.mode === "estimate" && q.type === "length")) {
        const { origin } = p.geometry;
        expect(p.geometry.baseAngle).toBe(0);
        expect(origin.x - BLOCK.width).toBeGreaterThanOrEqual(0);
        expect(origin.x + 250 + BLOCK.width).toBeLessThanOrEqual(300);
        expect(origin.y - BLOCK.height / 2).toBeGreaterThanOrEqual(0);
        expect(origin.y + BLOCK.height / 2).toBeLessThanOrEqual(170);
      }
    }
  });

  test("눈대중 원은 정사각 블록 안에 들어가고, 블록은 도면 안에 들어간다", () => {
    for (let seed = 1; seed < 80; seed++) {
      for (const p of generateRound(seeded(seed)).filter((q) => q.mode === "estimate" && q.type === "circle")) {
        const size = p.geometry.blockSize!;
        const { origin } = p.geometry;
        expect(size).toBeGreaterThan(p.target);
        expect(size).toBeLessThanOrEqual(160);
        expect(origin.x - size / 2).toBeGreaterThanOrEqual(0);
        expect(origin.x + size / 2).toBeLessThanOrEqual(300);
        expect(origin.y - size / 2).toBeGreaterThanOrEqual(0);
        expect(origin.y + size / 2).toBeLessThanOrEqual(170);
      }
    }
  });
});

describe("작은 도면(화면 보정 중)", () => {
  const world = { width: 264, height: 103 };

  test("모든 문제가 도면 안에 들어가는 범위로 나온다", () => {
    for (let seed = 1; seed <= 30; seed++) {
      for (const p of generateRound(seeded(seed), world)) {
        expect(p.world).toEqual(world);
        if (p.mode === "draw") {
          expect(p.target).toBeLessThanOrEqual(p.type === "length" ? world.width - 40 : world.height - 20);
        } else if (p.type === "length") {
          expect(p.target + p.geometry.origin.x + BLOCK.width).toBeLessThanOrEqual(world.width - 10);
          expect(p.sliderMax).toBeGreaterThan(p.target);
        } else {
          const half = (p.geometry.blockSize ?? 0) / 2;
          expect(p.geometry.blockSize).toBeGreaterThanOrEqual(p.target + 10);
          expect(p.geometry.origin.y - half).toBeGreaterThanOrEqual(0);
          expect(p.geometry.origin.y + half).toBeLessThanOrEqual(world.height);
          expect(p.geometry.origin.x + half).toBeLessThanOrEqual(world.width);
        }
        expect(p.target).toBeGreaterThanOrEqual(20);
      }
    }
  });
});
