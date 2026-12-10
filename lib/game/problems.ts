import { WORLD, type Problem } from "./types";

export type Rng = () => number;

const DRAW_TIME_MS = 5000;
export const OBSERVE_MS = 3000;
export const ANSWER_MS = 5000;
export const ESTIMATE_MAX = 250;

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
  const baseAngle = int(rng, -10, 10);
  // 시작점은 왼쪽에 두어, 최대 250mm 미리보기까지 도면 안에 들어가게 한다.
  const origin = { x: int(rng, 10, 50), y: WORLD.height / 2 + int(rng, -15, 15) };
  return {
    id: `${id}-e${index}`,
    mode: "estimate",
    type: "length",
    target,
    unit: "mm",
    prompt: "잠깐 보여 주는 선의 길이를 기억하세요",
    geometry: { origin, baseAngle },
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
