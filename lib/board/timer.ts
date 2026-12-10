export type TimerHandlers = { onEnd: () => void };

/** performance.now() 기준 타이머. 탭을 전환했다 돌아와도 실제 경과 시간으로 끝난다. */
export function createTimer(ms: number, { onEnd }: TimerHandlers) {
  let startedAt = 0;
  let stoppedAt: number | null = null;
  let handle: ReturnType<typeof setInterval> | null = null;

  const clear = () => {
    if (handle !== null) clearInterval(handle);
    handle = null;
  };

  return {
    start() {
      startedAt = performance.now();
      stoppedAt = null;
      clear();
      handle = setInterval(() => {
        if (performance.now() - startedAt >= ms) {
          clear();
          stoppedAt = performance.now();
          onEnd();
        }
      }, 25);
    },
    stop() {
      if (stoppedAt === null) stoppedAt = performance.now();
      clear();
    },
    /** 남은 시간 비율 (0~1) */
    remainingRatio() {
      const end = stoppedAt ?? performance.now();
      return Math.min(1, Math.max(0, 1 - (end - startedAt) / ms));
    },
    get startedAt() {
      return startedAt;
    },
  };
}

export type Timer = ReturnType<typeof createTimer>;
