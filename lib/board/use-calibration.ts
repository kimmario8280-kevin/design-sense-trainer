"use client";

import { useSyncExternalStore } from "react";

import {
  getCalibrationServerSnapshot,
  getCalibrationSnapshot,
  parseSnapshot,
  subscribeCalibration,
} from "./calibration";

/** 화면 보정 상태. pxPerMm는 적용 중인 보정이 있을 때만 값이 있다(브라우저 배율이 바뀌면 stale, 값 없음). */
export function useCalibration() {
  const snapshot = useSyncExternalStore(subscribeCalibration, getCalibrationSnapshot, getCalibrationServerSnapshot);
  return parseSnapshot(snapshot);
}
