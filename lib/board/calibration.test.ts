import { beforeEach, describe, expect, test } from "vitest";

import {
  __resetCalibrationForTest,
  CALIBRATION_STORAGE_KEY,
  clearCalibration,
  getCalibrationSnapshot,
  isCalibrationValid,
  isPhysicalScale,
  parseCalibration,
  parseSnapshot,
  physicalCanvasWidth,
  worldForViewport,
  requiredViewportHeight,
  pxPerMmFromRuler,
  saveCalibration,
} from "./calibration";

describe("화면 보정 계산", () => {
  test("막대 길이를 100mm로 나눠 1mm당 px를 구한다", () => {
    expect(pxPerMmFromRuler(378)).toBeCloseTo(3.78);
    expect(pxPerMmFromRuler(500)).toBe(5);
  });

  test("실제 크기 캔버스의 가로는 도면 300mm에 해당하는 px다", () => {
    expect(physicalCanvasWidth(3.78)).toBeCloseTo(1134);
  });

  test("실제 크기로 그리려면 도면 세로 170mm에 화면 구성 여백을 더한 창 높이가 필요하다", () => {
    expect(requiredViewportHeight(3.78)).toBe(Math.ceil(170 * 3.78 + 250));
    expect(requiredViewportHeight(3.78)).toBeLessThan(900);
  });

  test("줄어든 축척은 실제 크기가 아니다", () => {
    expect(isPhysicalScale(3.78, 3.78)).toBe(true);
    expect(isPhysicalScale(3.77, 3.78)).toBe(true);
    expect(isPhysicalScale(3.3, 3.78)).toBe(false);
  });

  test("devicePixelRatio가 달라지면 보정이 맞지 않는다", () => {
    const c = { pxPerMm: 3.8, dpr: 1.25 };
    expect(isCalibrationValid(c, 1.25)).toBe(true);
    expect(isCalibrationValid(c, 1.5)).toBe(false);
    expect(isCalibrationValid(null, 1)).toBe(false);
  });
});

describe("보정 저장", () => {
  beforeEach(() => {
    localStorage.clear();
    __resetCalibrationForTest();
  });

  test("깨졌거나 범위를 벗어난 값은 보정 없음", () => {
    expect(parseCalibration(null)).toBeNull();
    expect(parseCalibration("not json")).toBeNull();
    expect(parseCalibration(JSON.stringify({ pxPerMm: "3", dpr: 1 }))).toBeNull();
    expect(parseCalibration(JSON.stringify({ pxPerMm: 0.5, dpr: 1 }))).toBeNull();
    expect(parseCalibration(JSON.stringify({ pxPerMm: 3.8, dpr: 1 }))).toEqual({ pxPerMm: 3.8, dpr: 1 });
  });

  test("저장하면 적용 상태가 되고 localStorage에 남는다", () => {
    expect(getCalibrationSnapshot()).toBe("none");
    saveCalibration(3.9);
    expect(parseSnapshot(getCalibrationSnapshot())).toEqual({ status: "active", pxPerMm: 3.9 });
    expect(JSON.parse(localStorage.getItem(CALIBRATION_STORAGE_KEY)!)).toMatchObject({ pxPerMm: 3.9 });
  });

  test("다른 배율에서 저장된 보정은 stale이다", () => {
    localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify({ pxPerMm: 3.9, dpr: 2.5 }));
    expect(parseSnapshot(getCalibrationSnapshot())).toEqual({ status: "stale", pxPerMm: null });
  });

  test("해제하면 보정 없음으로 돌아간다", () => {
    saveCalibration(3.9);
    clearCalibration();
    expect(getCalibrationSnapshot()).toBe("none");
    expect(localStorage.getItem(CALIBRATION_STORAGE_KEY)).toBeNull();
  });
});

describe("worldForViewport", () => {
  test("창이 넉넉하면 기본 도면 크기", () => {
    expect(worldForViewport(3.78, 1920, 1200)).toEqual({ width: 300, height: 170 });
  });

  test("7px/mm에 1920x975 창이면 창에 들어가는 만큼으로 줄어든다", () => {
    expect(worldForViewport(7, 1920, 975)).toEqual({ width: 173, height: 103 });
  });

  test("너무 작은 창이어도 최소 도면 아래로는 내려가지 않는다", () => {
    expect(worldForViewport(7, 600, 500)).toEqual({ width: 140, height: 90 });
  });
});
