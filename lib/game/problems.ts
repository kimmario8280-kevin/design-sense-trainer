import { WORLD, type Problem } from "./types";

export type Rng = () => number;

const DRAW_TIME_MS = 10000;
export const OBSERVE_MS = 5000;
export const ANSWER_MS = 10000;
export const ESTIMATE_MAX = 250;
/** 눈대중 문제의 블록 크기(mm). 거리는 두 블록의 안쪽 면 사이로 잰다. */
export const BLOCK = { width: 14, height: 40 } as const;

function int(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function drawProblem(rng: Rng, index: number, id: string): Problem {
  const target = int(rng, 4, 40) * 5; // 20–200mm, 5mm 단위
  return {
    id: `${id}-d${index}`,
    mode: "draw",
    type: "length",
    target,
    unit: "mm",
    prompt: `길이 ${target}mm 직선을 그리세요`,
    geometry: { origin: { x: WORLD.width / 2, y: WORLD.height / 2 }, baseAngle: 0 },
    sliderStart: 0,
    timeLimitMs: DRAW_TIME_MS,
  };
}

function estimateProblem(rng: Rng, index: number, id: string): Problem {
  const target = int(rng, 20, 200); // 20–200mm, 1mm 단위
  // origin은 왼쪽 블록의 오른쪽 면(거리를 재는 기준)이다. 최대 250mm 답변까지 오른쪽 블록이 도면 안에 들어가게 왼쪽에 둔다.
  const origin = { x: int(rng, 20, 30), y: WORLD.height / 2 + int(rng, -15, 15) };
  return {
    id: `${id}-e${index}`,
    mode: "estimate",
    type: "length",
    target,
    unit: "mm",
    prompt: "잠깐 보여 주는 두 블록 사이의 거리를 기억하세요",
    geometry: { origin, baseAngle: 0 },
    sliderStart: int(rng, 0, ESTIMATE_MAX),
    timeLimitMs: OBSERVE_MS + ANSWER_MS,
  };
}

/** 그리기 길이 5 + 눈대중 길이 5를 무작위 순서와 값으로 만든다. */
export function generateRound(rng: Rng = Math.random): Problem[] {
  const id = Math.floor(rng() * 1e9).toString(36);
  const problems: Problem[] = [];
  for (let i = 0; i < 5; i++) {
    problems.push(drawProblem(rng, i, id), estimateProblem(rng, i, id));
  }
  for (let i = problems.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [problems[i], problems[j]] = [problems[j], problems[i]];
  }
  return problems;
}
