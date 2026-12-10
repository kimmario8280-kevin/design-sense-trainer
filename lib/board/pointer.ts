import type { Point } from "@/lib/game/types";

import type { View } from "./view";

export type PointerHandlers = {
  onStart: (p: Point) => void;
  onMove: (p: Point) => void;
  onEnd: (p: Point) => void;
};

/**
 * 캔버스 위의 한 획을 mm 좌표로 전달한다.
 * setPointerCapture로 캔버스 밖으로 나가도 끊기지 않고, 버튼을 놓는 순간 끝난다 (DR-07).
 * 드래그 중 텍스트 선택, 이미지 끌기, 우클릭 메뉴는 막는다 (N-07).
 */
export function attachPointer(canvas: HTMLCanvasElement, view: View, handlers: PointerHandlers) {
  let activeId: number | null = null;

  const toMm = (e: PointerEvent): Point => {
    const rect = canvas.getBoundingClientRect();
    return view.pxToMm({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || activeId !== null) return;
    e.preventDefault();
    activeId = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    handlers.onStart(toMm(e));
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== activeId) return;
    handlers.onMove(toMm(e));
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== activeId) return;
    activeId = null;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    handlers.onEnd(toMm(e));
  };
  const block = (e: Event) => e.preventDefault();

  canvas.style.userSelect = "none";
  canvas.style.touchAction = "none";
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("contextmenu", block);
  canvas.addEventListener("dragstart", block);
  canvas.addEventListener("selectstart", block);

  return function detach() {
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up);
    canvas.removeEventListener("pointercancel", up);
    canvas.removeEventListener("contextmenu", block);
    canvas.removeEventListener("dragstart", block);
    canvas.removeEventListener("selectstart", block);
  };
}
