import { WORLD, type Problem, type World } from "./types";

export type Rng = () => number;

const DRAW_TIME_MS = 10000;
export const ANSWER_MS = 10000;
/** 눈대중 슬라이더의 최댓값(mm): 길이는 250, 원 지름은 200. */
export const ESTIMATE_MAX = 250;
export const CIRCLE_ESTIMATE_MAX = 200;
/** 눈대중 길이 문제의 블록 크기(mm). 거리는 두 블록의 안쪽 면 사이로 잰다. */
export const BLOCK = { width: 14, height: 40 } as const;
/** 눈대중 원 문제의 정사각 블록은 지름보다 이만큼 이상 크고, 도면 높이 안에 들어가야 한다. */
export const CIRCLE_BLOCK = { minMargin: 10, maxSize: 160 } as const;

type Kind = "length" | "circle";

function int(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** 도면 크기 안에 들어가는 문제 값의 상한(mm). 기본 도면(300×170)에서는 길이 200, 지름 150이다. */
export function limitsFor(world: World) {
  const blockMax = Math.min(CIRCLE_BLOCK.maxSize, world.height - 10);
  return {
    drawLength: clamp(Math.floor((world.width - 40) / 5) * 5, 20, 200),
    drawCircle: clamp(Math.floor((world.height - 20) / 5) * 5, 20, 150),
    estimateLength: clamp(world.width - 54, 20, 200),
    estimateCircle: clamp(blockMax - 10, 20, 150),
    blockMax,
  };
}

function drawProblem(rng: Rng, index: number, id: string, type: Kind, world: World): Problem {
  const limits = limitsFor(world);
  const target = int(rng, 4, (type === "length" ? limits.drawLength : limits.drawCircle) / 5) * 5; // 5mm 단위, 최소 20mm
  return {
    id: `${id}-d${index}`,
    mode: "draw",
    type,
    target,
    unit: "mm",
    prompt: type === "length" ? `길이 ${target}mm 직선을 그리세요` : `지름 Ø${target}mm 원을 그리세요`,
    world,
    geometry: { origin: { x: world.width / 2, y: world.height / 2 }, baseAngle: 0 },
    sliderStart: 0,
    sliderMax: 0,
    timeLimitMs: DRAW_TIME_MS,
  };
}

function estimateLength(rng: Rng, index: number, id: string, world: World): Problem {
  const target = int(rng, 20, limitsFor(world).estimateLength); // 1mm 단위
  const sliderMax = Math.min(ESTIMATE_MAX, limitsFor(world).estimateLength + 50);
  // origin은 왼쪽 블록의 오른쪽 면(거리를 재는 기준)이다. 두 블록은 문제 내내 고정이고, 오른쪽 블록은 최대 250mm 거리까지 도면 안에 들어가게 왼쪽에 둔다.
  const origin = { x: int(rng, 20, 30), y: world.height / 2 + int(rng, -15, 15) };
  return {
    id: `${id}-e${index}`,
    mode: "estimate",
    type: "length",
    target,
    unit: "mm",
    prompt: "두 블록 사이의 거리를 눈대중으로 맞추세요",
    world,
    geometry: { origin, baseAngle: 0 },
    sliderStart: int(rng, 0, sliderMax),
    sliderMax,
    timeLimitMs: ANSWER_MS,
  };
}

function estimateCircle(rng: Rng, index: number, id: string, world: World): Problem {
  const limits = limitsFor(world);
  const target = int(rng, 20, limits.estimateCircle); // 1mm 단위
  const sliderMax = Math.min(CIRCLE_ESTIMATE_MAX, limits.estimateCircle + 50);
  // 블록 크기가 지름의 단서가 되지 않도록 여백을 무작위로 두되, 도면 높이를 넘지 않게 한다.
  const blockSize = Math.min(limits.blockMax, target + int(rng, 12, 40));
  const half = blockSize / 2;
  const x = int(rng, Math.ceil(half + 10), Math.floor(world.width - half - 10));
  const slack = Math.max(0, Math.floor(world.height / 2 - half - 5));
  const y = world.height / 2 + int(rng, -Math.min(slack, 15), Math.min(slack, 15));
  return {
    id: `${id}-e${index}`,
    mode: "estimate",
    type: "circle",
    target,
    unit: "mm",
    prompt: "사각 블록 안 원의 지름을 눈대중으로 맞추세요",
    world,
    geometry: { origin: { x, y }, baseAngle: 0, blockSize },
    sliderStart: int(rng, 0, sliderMax),
    sliderMax,
    timeLimitMs: ANSWER_MS,
  };
}

/** 그리기 5(길이 3 + 원 2) + 눈대중 5(길이 3 + 원 2)를 무작위 순서와 값으로 만든다. */
export function generateRound(rng: Rng = Math.random, world: World = WORLD): Problem[] {
  const id = Math.floor(rng() * 1e9).toString(36);
  const kinds: Kind[] = ["length", "length", "length", "circle", "circle"];
  const problems: Problem[] = [];
  kinds.forEach((kind, i) => {
    problems.push(drawProblem(rng, i, id, kind, world), kind === "length" ? estimateLength(rng, i, id, world) : estimateCircle(rng, i, id, world));
  });
  for (let i = problems.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [problems[i], problems[j]] = [problems[j], problems[i]];
  }
  return problems;
}
