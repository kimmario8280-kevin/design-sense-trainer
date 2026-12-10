"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { BoardCanvas } from "@/lib/board/board-canvas";
import { attachPointer } from "@/lib/board/pointer";
import { ResultCard } from "@/lib/board/result-card";
import { createTimer, type Timer } from "@/lib/board/timer";
import { TimerBar } from "@/lib/board/timer-bar";
import { useBoard } from "@/lib/board/use-board";
import { COLORS, type View } from "@/lib/board/view";
import type { ModeProps, ModeResult, Point } from "@/lib/game/types";

import { evaluate } from "./evaluate";

export const RESULT_MS = 1500;

export function DrawMode({ problem, stageCfg, onFinish }: ModeProps) {
  const pointsRef = useRef<Point[]>([]);
  const strokeActiveRef = useRef(false);
  const hasDrawingRef = useRef(false);
  const doneRef = useRef(false);
  const timerRef = useRef<Timer | null>(null);
  const finishTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFinishRef = useRef(onFinish);
  const [hasDrawing, setHasDrawing] = useState(false);
  const [result, setResult] = useState<ModeResult | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);

  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  const render = (view: View) => {
    view.clear();
    const pts = pointsRef.current;
    if (result && pts.length >= 2) {
      // 내가 그린 선 위에 정답 선(시작점에서 같은 방향, 목표 길이)을 겹친다.
      const a = pts[0];
      const b = pts[pts.length - 1];
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const end = { x: a.x + ((b.x - a.x) / len) * problem.target, y: a.y + ((b.y - a.y) / len) * problem.target };
      view.drawPolyline(pts, { color: COLORS.user, width: 3 });
      view.drawLine(a, end, { color: COLORS.answer, width: 2, dash: [6, 4] });
      view.drawDot(a, COLORS.answer);
      view.drawDot(end, COLORS.answer);
      view.drawDimension(a, end, `${problem.target} mm`, COLORS.answer, -10);
    } else {
      view.drawPolyline(pts, { color: COLORS.line, width: 3 });
    }
  };

  const { canvasRef, viewRef, invalidate, scale } = useBoard(render);

  const submit = useCallback(
    (timedOut: boolean) => {
      if (doneRef.current) return;
      doneRef.current = true;
      const timer = timerRef.current;
      timer?.stop();
      const res = evaluate(
        problem,
        { points: pointsRef.current, timeLeftRatio: timedOut ? 0 : (timer?.remainingRatio() ?? 0), timedOut },
        stageCfg,
      );
      setResult(res);
      invalidate();
      finishTimeoutRef.current = setTimeout(() => onFinishRef.current(res), RESULT_MS);
    },
    [problem, stageCfg, invalidate],
  );

  const clearDrawing = useCallback(() => {
    if (doneRef.current) return;
    pointsRef.current = [];
    hasDrawingRef.current = false;
    setHasDrawing(false);
    invalidate();
  }, [invalidate]);

  // 10초 타이머
  useEffect(() => {
    const timer = createTimer(problem.timeLimitMs, { onEnd: () => submit(true) });
    timerRef.current = timer;
    timer.start();
    const raf = requestAnimationFrame(() => setStartedAt(timer.startedAt));
    return () => {
      cancelAnimationFrame(raf);
      timer.stop();
      if (finishTimeoutRef.current) clearTimeout(finishTimeoutRef.current);
    };
  }, [problem.timeLimitMs, submit]);

  // 포인터 입력 (setPointerCapture로 캔버스 밖 드래그까지 추적)
  useEffect(() => {
    const canvas = canvasRef.current;
    const view = viewRef.current;
    if (!canvas || !view) return;
    return attachPointer(canvas, view, {
      onStart: (p) => {
        if (doneRef.current) return;
        // 다시 그리면 이전 그림이 지워진다.
        strokeActiveRef.current = true;
        pointsRef.current = [p];
        hasDrawingRef.current = false;
        setHasDrawing(false);
        invalidate();
      },
      onMove: (p) => {
        if (doneRef.current || !strokeActiveRef.current) return;
        // 마우스가 흔들려도 곧게 나오도록 시작점과 현재 위치만 이은 직선으로 보정한다.
        pointsRef.current = [pointsRef.current[0], p];
        if (!hasDrawingRef.current) {
          hasDrawingRef.current = true;
          setHasDrawing(true);
        }
        invalidate();
      },
      onEnd: (p) => {
        if (doneRef.current || !strokeActiveRef.current) return;
        strokeActiveRef.current = false;
        pointsRef.current = [pointsRef.current[0], p];
        // 움직임 없이 클릭만 한 경우는 그림으로 치지 않는다.
        if (!hasDrawingRef.current) pointsRef.current = [];
        invalidate();
      },
    });
  }, [canvasRef, viewRef, invalidate]);

  // 키보드: Enter/Space 제출, Esc 지우기
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest("button, input")) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        if (hasDrawingRef.current) submit(false);
      } else if (e.key === "Escape") {
        clearDrawing();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [submit, clearDrawing]);

  return (
    <div className="flex flex-col gap-3">
      <TimerBar startedAt={startedAt} totalMs={problem.timeLimitMs} frozen={result !== null} />
      <BoardCanvas canvasRef={canvasRef} scale={scale}>
        {result && <ResultCard target={problem.target} result={result} />}
      </BoardCanvas>
      <div className="flex items-center justify-between gap-4">
        <p className="font-mono text-lg text-primary">{problem.prompt}</p>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={clearDrawing} disabled={!hasDrawing || result !== null} onMouseDown={(e) => e.preventDefault()}>
            지우기 (Esc)
          </Button>
          <Button onClick={() => submit(false)} disabled={!hasDrawing || result !== null} onMouseDown={(e) => e.preventDefault()}>
            제출 (Enter)
          </Button>
        </div>
      </div>
    </div>
  );
}
