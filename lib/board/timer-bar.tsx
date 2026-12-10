"use client";

import { useEffect, useRef } from "react";

import { cn } from "@/lib/utils";

const URGENT_MS = 2000;

/** 줄어드는 타이머 막대. 마지막 2초는 빨간색이다 (DR-01). startedAt은 performance.now() 기준. */
export function TimerBar({
  startedAt,
  totalMs,
  frozen = false,
  className,
}: {
  startedAt: number | null;
  totalMs: number;
  /** true면 막대를 지금 상태로 멈춘다(결과 표시 중). */
  frozen?: boolean;
  className?: string;
}) {
  const fillRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fill = fillRef.current;
    if (!fill || frozen) return;
    if (startedAt === null) {
      fill.style.width = "100%";
      fill.dataset.urgent = "false";
      return;
    }
    let raf = 0;
    const tick = () => {
      const left = Math.max(0, totalMs - (performance.now() - startedAt));
      fill.style.width = `${(left / totalMs) * 100}%`;
      fill.dataset.urgent = String(left <= URGENT_MS);
      if (left > 0) raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [startedAt, totalMs, frozen]);

  return (
    <div
      role="progressbar"
      aria-label="남은 시간"
      className={cn("h-2 w-full overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        ref={fillRef}
        data-testid="timer-fill"
        className="h-full w-full bg-primary data-[urgent=true]:bg-destructive"
      />
    </div>
  );
}
