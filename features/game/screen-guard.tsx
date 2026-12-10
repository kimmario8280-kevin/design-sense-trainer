"use client";

import { useSyncExternalStore } from "react";

const MIN_WIDTH = 1280;
const MIN_HEIGHT = 720;

function subscribe(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

const tooSmall = () => window.innerWidth < MIN_WIDTH || window.innerHeight < MIN_HEIGHT;

/** 창이 1280×720보다 작으면 안내를 덮어 보여 준다 (N-02). */
export function ScreenGuard() {
  const small = useSyncExternalStore(subscribe, tooSmall, () => false);
  if (!small) return null;
  return (
    <div
      role="alert"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-2 bg-background/95 text-center"
    >
      <p className="font-heading text-3xl font-semibold">화면을 키워 주세요</p>
      <p className="text-muted-foreground">
        이 게임은 {MIN_WIDTH}×{MIN_HEIGHT} 이상의 창에서 즐길 수 있습니다.
      </p>
    </div>
  );
}
