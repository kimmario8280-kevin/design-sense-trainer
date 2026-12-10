export type TimerHandlers = { onEnd: () => void };

/** performance.now() 기준 타이머. 탭을 전환했다 돌아와도 실제 경과 시간으로 끝난다. 일시정지하면 그 시간은 경과로 치지 않는다. */
export function createTimer(ms: number, { onEnd }: TimerHandlers) {
  let startedAt = 0;
  let stoppedAt: number | null = null;
  let pausedAt: number | null = null;
  let handle: ReturnType<typeof setInterval> | null = null;

  const clear = () => {
    if (handle !== null) clearInterval(handle);
    handle = null;
  };

  const run = () => {
    clear();
    handle = setInterval(() => {
      if (performance.now() - startedAt >= ms) {
        clear();
        stoppedAt = performance.now();
        onEnd();
      }
    }, 25);
  };

  return {
    start() {
      startedAt = performance.now();
      stoppedAt = null;
      pausedAt = null;
      run();
    },
    stop() {
      if (stoppedAt === null) stoppedAt = performance.now();
      pausedAt = null;
      clear();
    },
    /** 돌고 있는 타이머를 잠시 멈춘다. 이미 멈췄거나 끝났으면 아무 일도 하지 않는다. */
    pause() {
      if (handle === null || pausedAt !== null) return;
      pausedAt = performance.now();
      clear();
    },
    /** 멈춘 만큼 시작 시각을 뒤로 밀어 남은 시간을 그대로 이어서 돈다. */
    resume() {
      if (pausedAt === null) return;
      startedAt += performance.now() - pausedAt;
      pausedAt = null;
      run();
    },
    /** 남은 시간 비율 (0~1) */
    remainingRatio() {
      const end = stoppedAt ?? pausedAt ?? performance.now();
      return Math.min(1, Math.max(0, 1 - (end - startedAt) / ms));
    },
    get startedAt() {
      return startedAt;
    },
    get paused() {
      return pausedAt !== null;
    },
  };
}

export type Timer = ReturnType<typeof createTimer>;
