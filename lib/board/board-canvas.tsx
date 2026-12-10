"use client";

import type { ReactNode, RefObject } from "react";

import { WORLD } from "@/lib/game/types";

/** 도면 비율을 지키는 캔버스 틀. 창 크기에 맞춰 줄고 늘며, 축척을 오른쪽 아래에 표시한다. */
export function BoardCanvas({
  canvasRef,
  scale,
  children,
}: {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  scale: number | null;
  children?: ReactNode;
}) {
  return (
    <div
      className="relative mx-auto overflow-hidden rounded-md border border-primary/40 shadow-[0_0_0_1px_rgba(45,212,191,0.08)]"
      style={{
        aspectRatio: `${WORLD.width} / ${WORLD.height}`,
        width: `min(100%, 1100px, calc((100vh - 340px) * ${WORLD.width} / ${WORLD.height}))`,
      }}
    >
      <canvas
        ref={canvasRef}
        data-testid="board-canvas"
        className="absolute inset-0 size-full cursor-crosshair select-none"
      />
      {children}
      {scale !== null && (
        <span className="pointer-events-none absolute right-2 bottom-1 font-mono text-xs text-muted-foreground">
          축척 1 mm = {scale.toFixed(1)} px
        </span>
      )}
    </div>
  );
}
