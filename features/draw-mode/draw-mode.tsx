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

import { completeCircle, evaluate } from "./evaluate";

export const RESULT_MS = 1500;

export function DrawMode({ problem, stageCfg, paused = false, onFinish }: ModeProps) {
  const pointsRef = useRef<Point[]>([]);
  const strokeActiveRef = useRef(false);
  const hasDrawingRef = useRef(false);
  const doneRef = useRef(false);
  const timerRef = useRef<Timer | null>(null);
  const resultTimerRef = useRef<Timer | null>(null);
  const pausedRef = useRef(paused);
  const onFinishRef = useRef(onFinish);
  const [hasDrawing, setHasDrawing] = useState(false);
  const [result, setResult] = useState<ModeResult | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  const render = (view: View) => {
    view.clear();
    const pts = pointsRef.current;
    if (problem.type === "circle") {
      // 손으로 그린 선은 정원으로 보정해 보여 주고, 그 지름으로 채점한다. 곧은 선은 반지름으로 본다.
      const fit = completeCircle(pts);
      if (result) {
        if (fit) {
          const radius = problem.target / 2;
          view.drawCircle(fit.center, fit.r, { stroke: COLORS.user, width: 3 });
          view.drawCircle(fit.center, radius, { stroke: COLORS.answer, width: 2, dash: [6, 4] });
          view.drawDimension(
            { x: fit.center.x - radius, y: fit.center.y + radius },
            { x: fit.center.x + radius, y: fit.center.y + radius },
            `Ø${problem.target} mm`,
            COLORS.answer,
            8,
          );
        } else {
          view.drawPolyline(pts, { color: COLORS.user, width: 3 });
        }
      } else if (fit) {
        // 그리는 동안에는 원래 선을 얇게 남기고, 끝나면 보정한 원만 보인다.
        if (strokeActiveRef.current) view.drawPolyline(pts, { color: COLORS.line, width: 1, dash: [3, 3] });
        view.drawCircle(fit.center, fit.r, { stroke: COLORS.line, width: 3 });
        if (fit.kind === "radius") view.drawDot(fit.center, COLORS.line);
      } else {
        view.drawPolyline(pts, { color: COLORS.line, width: 3 });
      }
    } else if (result && pts.length >= 2) {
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

  const { canvasRef, viewRef, invalidate, scale } = useBoard(render, problem.world);

  const submit = useCallback(
    (timedOut: boolean) => {
      if (doneRef.current || pausedRef.current) return;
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
      const resultTimer = createTimer(RESULT_MS, { onEnd: () => onFinishRef.current(res) });
      resultTimerRef.current = resultTimer;
      resultTimer.start();
    },
    [problem, stageCfg, invalidate],
  );

  const clearDrawing = useCallback(() => {
    if (doneRef.current || pausedRef.current) return;
    pointsRef.current = [];
    hasDrawingRef.current = false;
    setHasDrawing(false);
    setNotice(null);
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
      resultTimerRef.current?.stop();
    };
  }, [problem.timeLimitMs, submit]);

  // 일시정지: 타이머를 멈추고(결과 표시 중이면 결과 타이머도), 풀리면 남은 시간부터 이어 간다.
  useEffect(() => {
    pausedRef.current = paused;
    for (const timer of [timerRef.current, resultTimerRef.current]) {
      if (!timer) continue;
      if (paused) timer.pause();
      else timer.resume();
    }
    if (paused) return;
    const raf = requestAnimationFrame(() => {
      const main = timerRef.current;
      if (main && !doneRef.current) setStartedAt(main.startedAt);
    });
    return () => cancelAnimationFrame(raf);
  }, [paused]);


  // 포인터 입력 (setPointerCapture로 캔버스 밖 드래그까지 추적)
  useEffect(() => {
    const canvas = canvasRef.current;
    const view = viewRef.current;
    if (!canvas || !view) return;
    return attachPointer(canvas, view, {
      onStart: (p) => {
        if (doneRef.current || pausedRef.current) return;
        // 다시 그리면 이전 그림이 지워진다.
        strokeActiveRef.current = true;
        pointsRef.current = [p];
        hasDrawingRef.current = false;
        setHasDrawing(false);
        setNotice(null);
        invalidate();
      },
      onMove: (p) => {
        if (doneRef.current || pausedRef.current || !strokeActiveRef.current) return;
        // 길이는 마우스가 흔들려도 곧게 나오도록 시작점과 현재 위치만 이은 직선으로 보정하고, 원은 점을 계속 모은다.
        if (problem.type === "circle") pointsRef.current.push(p);
        else pointsRef.current = [pointsRef.current[0], p];
        if (!hasDrawingRef.current) {
          hasDrawingRef.current = true;
          setHasDrawing(true);
        }
        invalidate();
      },
      onEnd: (p) => {
        if (doneRef.current || pausedRef.current || !strokeActiveRef.current) return;
        strokeActiveRef.current = false;
        if (problem.type === "circle") pointsRef.current.push(p);
        else pointsRef.current = [pointsRef.current[0], p];
        // 움직임 없이 클릭만 한 경우는 그림으로 치지 않는다.
        if (!hasDrawingRef.current) pointsRef.current = [];
        else if (problem.type === "circle" && !completeCircle(pointsRef.current)) setNotice("원이 완성되지 않았어요. 한 바퀴 이상 그려 주세요.");
        invalidate();
      },
    });
  }, [canvasRef, viewRef, invalidate, problem.type]);

  // 키보드: Enter/Space 제출, Esc 지우기
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (pausedRef.current || (e.target as HTMLElement | null)?.closest("button, input")) return;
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
      <TimerBar startedAt={startedAt} totalMs={problem.timeLimitMs} frozen={result !== null || paused} />
      <BoardCanvas canvasRef={canvasRef} scale={scale} world={problem.world}>
        {result && <ResultCard target={problem.target} result={result} />}
      </BoardCanvas>
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-lg text-primary">{problem.prompt}</p>
          {problem.type === "circle" && !notice && <p className="text-sm text-muted-foreground">원을 그리거나, 중심에서 곧은 선을 그으면 그 길이가 반지름이 됩니다.</p>}
          {notice && !result && (
            <p data-testid="draw-notice" role="status" className="text-sm text-destructive">
              {notice}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={clearDrawing} disabled={!hasDrawing || result !== null || paused} onMouseDown={(e) => e.preventDefault()}>
            지우기 (Esc)
          </Button>
          <Button onClick={() => submit(false)} disabled={!hasDrawing || result !== null || paused} onMouseDown={(e) => e.preventDefault()}>
            제출 (Enter)
          </Button>
        </div>
      </div>
    </div>
  );
}
