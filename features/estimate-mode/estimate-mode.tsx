"use client";

import { MinusIcon, PlusIcon } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { BoardCanvas } from "@/lib/board/board-canvas";
import { ResultCard } from "@/lib/board/result-card";
import { createTimer, type Timer } from "@/lib/board/timer";
import { TimerBar } from "@/lib/board/timer-bar";
import { useBoard } from "@/lib/board/use-board";
import { COLORS, type View } from "@/lib/board/view";
import { ANSWER_MS, BLOCK } from "@/lib/game/problems";
import type { ModeProps, ModeResult } from "@/lib/game/types";

import { evaluate } from "./evaluate";

const RESULT_MS = 1500;

type Phase = "answer" | "result";

export function EstimateMode({ problem, stageCfg, paused = false, onFinish }: ModeProps) {
  const [phase, setPhase] = useState<Phase>("answer");
  const [value, setValue] = useState(problem.sliderStart);
  const [result, setResult] = useState<ModeResult | null>(null);
  const [phaseStartedAt, setPhaseStartedAt] = useState<number | null>(null);
  const phaseRef = useRef<Phase>("answer");
  const valueRef = useRef(problem.sliderStart);
  const answerTimerRef = useRef<Timer | null>(null);
  const resultTimerRef = useRef<Timer | null>(null);
  const pausedRef = useRef(paused);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  const render = (view: View) => {
    view.clear();
    const { origin } = problem.geometry;
    if (problem.type === "circle") {
      // 사각 블록에 원이 뚫려 있다. 블록과 원은 문제 내내 그대로이고, 맞출 것은 원의 지름이다.
      const size = problem.geometry.blockSize ?? problem.target + 20;
      const half = size / 2;
      const left = origin.x - half;
      const top = origin.y - half;
      view.drawRect(left, top, size, size, { fill: COLORS.line });
      view.drawCircle(origin, problem.target / 2, { fill: COLORS.background });
      if (phase === "result" && result) {
        const radius = problem.target / 2;
        view.drawDimension({ x: origin.x - radius, y: top + size }, { x: origin.x + radius, y: top + size }, `Ø${problem.target} mm`, COLORS.line, 8);
        if (result.userValue !== null) {
          const mine = result.userValue / 2;
          view.drawCircle(origin, mine, { stroke: COLORS.answer, width: 2, dash: [6, 4] });
          view.drawDimension({ x: origin.x - mine, y: top }, { x: origin.x + mine, y: top }, `Ø${result.userValue} mm`, COLORS.answer, -8);
        }
      }
      return;
    }
    const top = origin.y - BLOCK.height / 2;
    const bottom = origin.y + BLOCK.height / 2;
    // 두 블록은 처음부터 끝까지 제자리에 있다. 맞출 것은 두 블록 사이의 거리다.
    view.drawRect(origin.x - BLOCK.width, top, BLOCK.width, BLOCK.height, { fill: COLORS.line });
    view.drawRect(origin.x + problem.target, top, BLOCK.width, BLOCK.height, { fill: COLORS.line });
    if (phase === "result" && result) {
      view.drawDimension({ x: origin.x, y: bottom }, { x: origin.x + problem.target, y: bottom }, `${problem.target} mm`, COLORS.line, 8);
      if (result.userValue !== null) {
        view.drawDimension({ x: origin.x, y: top }, { x: origin.x + result.userValue, y: top }, `${result.userValue} mm`, COLORS.answer, -8);
      }
    }
  };

  const { canvasRef, invalidate, scale } = useBoard(render, problem.world);

  const submit = useCallback(
    (timedOut: boolean) => {
      if (phaseRef.current !== "answer" || pausedRef.current) return;
      phaseRef.current = "result";
      const timer = answerTimerRef.current;
      timer?.stop();
      const res = evaluate(
        problem,
        { value: valueRef.current, timeLeftRatio: timedOut ? 0 : (timer?.remainingRatio() ?? 0), timedOut },
        stageCfg,
      );
      setResult(res);
      setPhase("result");
      const resultTimer = createTimer(RESULT_MS, { onEnd: () => onFinishRef.current(res) });
      resultTimerRef.current = resultTimer;
      resultTimer.start();
    },
    [problem, stageCfg],
  );

  const changeValue = useCallback((next: number) => {
    if (phaseRef.current !== "answer" || pausedRef.current) return;
    const clamped = Math.min(problem.sliderMax, Math.max(0, Math.round(next)));
    valueRef.current = clamped;
    setValue(clamped);
  }, [problem.sliderMax]);

  // 문제가 나타나는 순간부터 10초 안에 답한다.
  useEffect(() => {
    const answer = createTimer(ANSWER_MS, { onEnd: () => submit(true) });
    answerTimerRef.current = answer;
    answer.start();
    const raf = requestAnimationFrame(() => setPhaseStartedAt(answer.startedAt));
    return () => {
      cancelAnimationFrame(raf);
      answer.stop();
      resultTimerRef.current?.stop();
    };
  }, [submit]);

  // 일시정지: 타이머를 멈추고(결과 표시 중이면 결과 타이머도), 풀리면 남은 시간부터 이어 간다.
  useEffect(() => {
    pausedRef.current = paused;
    for (const timer of [answerTimerRef.current, resultTimerRef.current]) {
      if (!timer) continue;
      if (paused) timer.pause();
      else timer.resume();
    }
    if (paused) return;
    const raf = requestAnimationFrame(() => {
      const main = answerTimerRef.current;
      if (main && phaseRef.current === "answer") setPhaseStartedAt(main.startedAt);
    });
    return () => cancelAnimationFrame(raf);
  }, [paused]);


  useEffect(() => {
    invalidate();
  }, [phase, value, result, invalidate]);

  // 키보드: ← → 1mm, Shift+← → 10mm, Enter 제출
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current !== "answer" || pausedRef.current) return;
      const target = e.target as HTMLElement | null;
      if (e.key === "Enter") {
        if (target?.closest("button")) return;
        e.preventDefault();
        submit(false);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        // 슬라이더가 포커스되어 있으면 슬라이더가 직접 처리한다(중복 조정 방지).
        if (target?.closest('[data-slot="slider"]')) return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        changeValue(valueRef.current + (e.key === "ArrowRight" ? step : -step));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [submit, changeValue]);

  const answering = phase === "answer" && !paused;
  const noFocus = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div className="flex flex-col gap-3">
      <TimerBar startedAt={phaseStartedAt} totalMs={ANSWER_MS} frozen={phase === "result" || paused} />
      {/* 축척 숫자를 보여 주면 px을 mm로 환산해 계산으로 풀 수 있어 눈대중 모드에서는 숨긴다. */}
      <BoardCanvas canvasRef={canvasRef} scale={scale} world={problem.world} showScale={false}>
        {result && <ResultCard target={problem.target} result={result} />}
      </BoardCanvas>
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <p className="font-mono text-lg text-primary">
            {problem.type === "circle" ? "원의 지름은?" : "두 블록 사이의 거리는?"}
          </p>
          <p data-testid="estimate-value" className="font-mono text-4xl font-bold tabular-nums">
            {value}
            <span className="ml-1 text-lg text-muted-foreground">mm</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" aria-label="1mm 줄이기" disabled={!answering} onMouseDown={noFocus} onClick={() => changeValue(valueRef.current - 1)}>
            <MinusIcon />
          </Button>
          <Slider
            aria-label="거리 답변"
            min={0}
            max={problem.sliderMax}
            step={1}
            largeStep={10}
            disabled={!answering}
            value={[value]}
            onValueChange={(v) => changeValue(Array.isArray(v) ? v[0] : v)}
          />
          <Button variant="outline" size="icon" aria-label="1mm 늘리기" disabled={!answering} onMouseDown={noFocus} onClick={() => changeValue(valueRef.current + 1)}>
            <PlusIcon />
          </Button>
          <Button disabled={!answering} onMouseDown={noFocus} onClick={() => submit(false)}>
            제출 (Enter)
          </Button>
        </div>
      </div>
    </div>
  );
}
