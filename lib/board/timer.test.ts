import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { createTimer } from "./timer";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

test("지정한 시간이 지나면 onEnd를 정확히 한 번 호출한다", () => {
  const onEnd = vi.fn();
  const timer = createTimer(5000, { onEnd });
  timer.start();
  vi.advanceTimersByTime(4900);
  expect(onEnd).not.toHaveBeenCalled();
  expect(timer.remainingRatio()).toBeCloseTo(0.02, 1);
  vi.advanceTimersByTime(300);
  vi.advanceTimersByTime(5000);
  expect(onEnd).toHaveBeenCalledTimes(1);
  expect(timer.remainingRatio()).toBe(0);
});

test("stop하면 onEnd가 호출되지 않고 남은 비율이 고정된다", () => {
  const onEnd = vi.fn();
  const timer = createTimer(1000, { onEnd });
  timer.start();
  vi.advanceTimersByTime(400);
  timer.stop();
  const ratio = timer.remainingRatio();
  vi.advanceTimersByTime(5000);
  expect(onEnd).not.toHaveBeenCalled();
  expect(timer.remainingRatio()).toBe(ratio);
  expect(ratio).toBeCloseTo(0.6, 1);
});

test("pause하는 동안은 시간이 흐르지 않고 resume하면 남은 시간부터 이어진다", () => {
  const onEnd = vi.fn();
  const timer = createTimer(1000, { onEnd });
  timer.start();
  vi.advanceTimersByTime(400);
  timer.pause();
  expect(timer.paused).toBe(true);
  const ratio = timer.remainingRatio();
  vi.advanceTimersByTime(10000);
  expect(onEnd).not.toHaveBeenCalled();
  expect(timer.remainingRatio()).toBe(ratio);

  timer.resume();
  expect(timer.paused).toBe(false);
  vi.advanceTimersByTime(500);
  expect(onEnd).not.toHaveBeenCalled();
  vi.advanceTimersByTime(200);
  expect(onEnd).toHaveBeenCalledTimes(1);
});

test("멈춘 적 없는 타이머나 이미 끝난 타이머에 pause, resume은 아무 일도 하지 않는다", () => {
  const onEnd = vi.fn();
  const timer = createTimer(300, { onEnd });
  timer.resume();
  timer.pause();
  expect(timer.paused).toBe(false);
  timer.start();
  vi.advanceTimersByTime(400);
  expect(onEnd).toHaveBeenCalledTimes(1);
  timer.pause();
  expect(timer.paused).toBe(false);
});
