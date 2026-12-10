import { WORLD, type World } from "@/lib/game/types";

export const CALIBRATION_STORAGE_KEY = "design-sense-trainer:calibration:v1";

/** 보정 화면에서 자의 몇 mm와 맞추는지. */
export const RULER_MM = 100;
/** 보정하지 않았을 때 가정하는 값: CSS px 기준 96dpi, 1mm = 약 3.78px. 보정 화면 슬라이더의 시작 위치로만 쓴다. */
export const DEFAULT_PX_PER_MM = 96 / 25.4;
export const RULER_PX_MIN = 200;
export const RULER_PX_MAX = 700;

/** 자와 맞춘 결과. dpr은 보정했을 때의 devicePixelRatio로, 브라우저 배율이 바뀌면 보정이 맞지 않게 되는지 가리는 데 쓴다. */
export type Calibration = { pxPerMm: number; dpr: number };

export type CalibrationStatus = "none" | "active" | "stale";

/** 화면의 막대 길이(CSS px)가 자의 100mm와 같을 때 1mm가 몇 px인지. */
export function pxPerMmFromRuler(lengthPx: number): number {
  return lengthPx / RULER_MM;
}

/** 라운드 화면에서 캔버스 위아래로 쓰는 높이(머리글, 타이머, 문제 문구, 조작 줄, 여백)의 상한(CSS px). 캔버스는 창 높이에서 이만큼을 뺀 안에 들어간다. */
export const LAYOUT_RESERVED_PX = 250;

/** 실제 크기로 그릴 때 도면(캔버스)의 세로 길이(CSS px). */
export function physicalCanvasHeight(pxPerMm: number, world: World = WORLD): number {
  return world.height * pxPerMm;
}

/** 실제 크기로 그리려면 필요한 브라우저 창(뷰포트) 높이(CSS px). */
export function requiredViewportHeight(pxPerMm: number, world: World = WORLD): number {
  return Math.ceil(physicalCanvasHeight(pxPerMm, world) + LAYOUT_RESERVED_PX);
}

/** 실제 크기로 그릴 때 도면(캔버스)의 가로 길이(CSS px). */
export function physicalCanvasWidth(pxPerMm: number, world: World = WORLD): number {
  return world.width * pxPerMm;
}

/** 게임 화면 가로 폭의 상한(max-w-[1280px])과 양옆 여백(px-8 두 쪽), 캔버스 테두리(양쪽 1px)의 합계(CSS px). */
export const LAYOUT_MAX_WIDTH_PX = 1280;
export const LAYOUT_SIDE_PX = 64;
const BORDER_PX = 2;
/** 보정 중에도 문제를 낼 수 있는 최소 도면(mm). 창이 이보다 작으면 이 크기를 줄여 그린다. */
export const MIN_WORLD: World = { width: 140, height: 90 };

/** 보정값으로 실제 크기로 그렸을 때 창에 들어가는 도면 크기(mm). 기본 도면보다 크게는 하지 않는다. */
export function worldForViewport(pxPerMm: number, viewportWidth: number, viewportHeight: number): World {
  const fit = (px: number, min: number, max: number) => Math.min(max, Math.max(min, Math.floor(px / pxPerMm)));
  return {
    width: fit(Math.min(viewportWidth, LAYOUT_MAX_WIDTH_PX) - LAYOUT_SIDE_PX - BORDER_PX, MIN_WORLD.width, WORLD.width),
    height: fit(viewportHeight - LAYOUT_RESERVED_PX, MIN_WORLD.height, WORLD.height),
  };
}

/** 캔버스가 실제로 그려지는 축척이 보정값과 같은지(창이 작아 줄어들었으면 false). */
export function isPhysicalScale(scale: number, pxPerMm: number): boolean {
  return Math.abs(scale - pxPerMm) / pxPerMm < 0.01;
}

/** 브라우저 배율이나 모니터가 바뀌면 devicePixelRatio가 달라져 보정이 맞지 않는다. */
export function isCalibrationValid(c: Calibration | null, dpr: number): c is Calibration {
  return c !== null && Math.abs(c.dpr - dpr) < 0.01;
}

/** localStorage 문자열을 안전하게 읽는다. 깨졌거나 범위를 벗어난 값은 보정 없음으로 취급한다. */
export function parseCalibration(raw: string | null): Calibration | null {
  if (!raw) return null;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== "object" || data === null) return null;
    const { pxPerMm, dpr } = data as Record<string, unknown>;
    if (typeof pxPerMm !== "number" || typeof dpr !== "number") return null;
    if (!Number.isFinite(pxPerMm) || !Number.isFinite(dpr) || dpr <= 0) return null;
    if (pxPerMm < RULER_PX_MIN / RULER_MM || pxPerMm > RULER_PX_MAX / RULER_MM) return null;
    return { pxPerMm, dpr };
  } catch {
    return null;
  }
}

// useSyncExternalStore용 외부 저장소. 저장소를 쓸 수 없으면 이번 세션 동안 메모리에서만 동작한다.
let cache: Calibration | null | undefined;
const listeners = new Set<() => void>();

function saved(): Calibration | null {
  if (cache === undefined) {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(CALIBRATION_STORAGE_KEY);
    } catch {
      // 저장소를 쓸 수 없다.
    }
    cache = parseCalibration(raw);
  }
  return cache;
}

function commit(next: Calibration | null) {
  cache = next;
  try {
    if (next) localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(next));
    else localStorage.removeItem(CALIBRATION_STORAGE_KEY);
  } catch {
    // 보정이 남지 않을 뿐 게임은 계속 진행한다.
  }
  listeners.forEach((l) => l());
}

export function saveCalibration(pxPerMm: number) {
  commit({ pxPerMm, dpr: window.devicePixelRatio || 1 });
}

export function clearCalibration() {
  commit(null);
}

/** 지금 적용 중인 보정 상태를 "none" | "stale" | "active:<px/mm>" 문자열로 낸다(값이 같으면 같은 문자열이라 스냅샷으로 안전하다). */
export function getCalibrationSnapshot(): string {
  const c = saved();
  if (!c) return "none";
  return isCalibrationValid(c, window.devicePixelRatio || 1) ? `active:${c.pxPerMm}` : "stale";
}

export function getCalibrationServerSnapshot(): string {
  return "none";
}

export function subscribeCalibration(listener: () => void): () => void {
  listeners.add(listener);
  // 브라우저 확대·축소는 창 크기 변화(resize)로 알 수 있다.
  window.addEventListener("resize", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("resize", listener);
  };
}

export function parseSnapshot(snapshot: string): { status: CalibrationStatus; pxPerMm: number | null } {
  if (snapshot.startsWith("active:")) return { status: "active", pxPerMm: Number(snapshot.slice(7)) };
  return { status: snapshot === "stale" ? "stale" : "none", pxPerMm: null };
}

/** 테스트 전용: 메모리 캐시를 버려 localStorage에서 다시 읽게 한다. */
export function __resetCalibrationForTest() {
  cache = undefined;
}
