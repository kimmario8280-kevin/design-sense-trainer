"use client";

import type { ReactNode, RefObject } from "react";

import type { World } from "@/lib/game/types";

import { isPhysicalScale, LAYOUT_RESERVED_PX, physicalCanvasWidth, requiredViewportHeight } from "./calibration";
import { useCalibration } from "./use-calibration";

/**
 * 도면 비율을 지키는 캔버스 틀. 창 크기에 맞춰 줄고 늘며, 오른쪽 아래에 축척이나 보정 상태를 표시한다.
 * 화면 보정이 적용 중이면 도면을 실제 크기(1mm = 보정값 px)로 그리고, 창이 모자라면 그만큼 줄여 그린다.
 * showScale이 false면 축척 숫자는 숨긴다(눈대중 모드에서 px를 mm로 환산해 푸는 것을 막기 위함).
 */
export function BoardCanvas({
  canvasRef,
  scale,
  world,
  showScale = true,
  children,
}: {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  scale: number | null;
  world: World;
  showScale?: boolean;
  children?: ReactNode;
}) {
  const { pxPerMm } = useCalibration();
  const fitWidth = `calc((100vh - ${LAYOUT_RESERVED_PX}px) * ${world.width} / ${world.height})`;
  const width = pxPerMm ? `min(100%, ${fitWidth}, ${physicalCanvasWidth(pxPerMm, world)}px)` : `min(100%, 1100px, ${fitWidth})`;
  let label: string | null = null;
  if (pxPerMm !== null) {
    if (scale !== null) label = isPhysicalScale(scale, pxPerMm)
      ? "실제 크기 (화면 보정)"
      : `창이 작아 실제보다 작게 표시 중 (창 높이 약 ${requiredViewportHeight(pxPerMm, world)}px 필요)`;
  } else if (showScale && scale !== null) {
    label = `축척 1 mm = ${scale.toFixed(1)} px`;
  }
  return (
    <div
      className="relative mx-auto overflow-hidden rounded-md border border-primary/40 shadow-sm"
      style={{ aspectRatio: `${world.width} / ${world.height}`, width }}
    >
      <canvas
        ref={canvasRef}
        data-testid="board-canvas"
        className="absolute inset-0 size-full cursor-crosshair select-none"
      />
      {children}
      {label && (
        <span data-testid="canvas-scale" className="pointer-events-none absolute right-2 bottom-1 font-mono text-xs text-muted-foreground">
          {label}
        </span>
      )}
    </div>
  );
}
