"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { World } from "@/lib/game/types";

import { createView, type View } from "./view";

/**
 * 캔버스와 View를 묶는 훅. render는 매 렌더 후, 창 크기가 바뀔 때, invalidate() 때 다시 그려진다.
 * 그리는 도중의 점 추가처럼 React 렌더를 거치지 않는 갱신은 invalidate()로 rAF에 묶어 처리한다.
 */
export function useBoard(render: (view: View) => void, world: World) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewRef = useRef<View | null>(null);
  const renderRef = useRef(render);
  const frameRef = useRef(0);
  const [scale, setScale] = useState<number | null>(null);

  const paint = useCallback(() => {
    cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      const view = viewRef.current;
      if (view) renderRef.current(view);
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const view = createView(canvas, world, () => {
      setScale(view.scale);
      paint();
    });
    viewRef.current = view;
    const raf = requestAnimationFrame(() => setScale(view.scale));
    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(frameRef.current);
      view.dispose();
      viewRef.current = null;
    };
  }, [paint, world]);

  useEffect(() => {
    renderRef.current = render;
    paint();
  });

  return { canvasRef, viewRef, invalidate: paint, scale };
}
