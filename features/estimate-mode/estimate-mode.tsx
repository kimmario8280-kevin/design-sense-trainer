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
import { ANSWER_MS, BLOCK, ESTIMATE_MAX, OBSERVE_MS } from "@/lib/game/problems";
import type { ModeProps, ModeResult } from "@/lib/game/types";

import { evaluate } from "./evaluate";

const RESULT_MS = 1500;

type Phase = "observe" | "answer" | "result";

export function EstimateMode({ problem, stageCfg, onFinish }: ModeProps) {
  const [phase, setPhase] = useState<Phase>("observe");
  const [value, setValue] = useState(problem.sliderStart);
  const [result, setResult] = useState<ModeResult | null>(null);
  const [phaseStartedAt, setPhaseStartedAt] = useState<number | null>(null);
  const phaseRef = useRef<Phase>("observe");
  const valueRef = useRef(problem.sliderStart);
  const answerTimerRef = useRef<Timer | null>(null);
  const finishTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFinishRef = useRef(onFinish);

  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  const render = (view: View) => {
    view.clear();
    const { origin } = problem.geometry;
    const top = origin.y - BLOCK.height / 2;
    const bottom = origin.y + BLOCK.height / 2;
    const leftBlock = () => view.drawRect(origin.x - BLOCK.width, top, BLOCK.width, BLOCK.height, { fill: COLORS.line });
    const rightBlock = (gap: number) => view.drawRect(origin.x + gap, top, BLOCK.width, BLOCK.height, { fill: COLORS.line });
    if (phase === "observe") {
      leftBlock();
      rightBlock(problem.target);
    } else if (phase === "answer") {
      // 왼쪽 블록은 기준으로 남고, 선택값만큼 떨어진 오른쪽 블록의 미리보기가 움직인다.
      leftBlock();
      view.drawRect(origin.x + value, top, BLOCK.width, BLOCK.height, {
        fill: `${COLORS.user}33`,
        stroke: COLORS.user,
        width: 2,
        dash: [6, 4],
      });
    } else if (result) {
      leftBlock();
      rightBlock(problem.target);
      view.drawDimension({ x: origin.x, y: bottom }, { x: origin.x + problem.target, y: bottom }, `${problem.target} mm`, COLORS.line, 8);
      if (result.userValue !== null) {
        view.drawRect(origin.x + result.userValue, top, BLOCK.width, BLOCK.height, {
          fill: `${COLORS.answer}33`,
          stroke: COLORS.answer,
          width: 2,
          dash: [6, 4],
        });
        view.drawDimension({ x: origin.x, y: top }, { x: origin.x + result.userValue, y: top }, `${result.userValue} mm`, COLORS.answer, -8);
      }
    }
  };

  const { canvasRef, invalidate, scale } = useBoard(render);

  const submit = useCallback(
    (timedOut: boolean) => {
      if (phaseRef.current !== "answer") return;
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
      finishTimeoutRef.current = setTimeout(() => onFinishRef.current(res), RESULT_MS);
    },
    [problem, stageCfg],
  );

  const changeValue = useCallback((next: number) => {
    if (phaseRef.current !== "answer") return;
    const clamped = Math.min(ESTIMATE_MAX, Math.max(0, Math.round(next)));
    valueRef.current = clamped;
    setValue(clamped);
  }, []);

  // 관찰 5초 → 답변 10초
  useEffect(() => {
    const answer = createTimer(ANSWER_MS, { onEnd: () => submit(true) });
    answerTimerRef.current = answer;
    const observe = createTimer(OBSERVE_MS, {
      onEnd: () => {
        phaseRef.current = "answer";
        setPhase("answer");
        answer.start();
        setPhaseStartedAt(answer.startedAt);
      },
    });
    observe.start();
    const raf = requestAnimationFrame(() => setPhaseStartedAt(observe.startedAt));
    return () => {
      cancelAnimationFrame(raf);
      observe.stop();
      answer.stop();
      if (finishTimeoutRef.current) clearTimeout(finishTimeoutRef.current);
    };
  }, [submit]);

  useEffect(() => {
    invalidate();
  }, [phase, value, result, invalidate]);

  // 키보드: ← → 1mm, Shift+← → 10mm, Enter 제출
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (phaseRef.current !== "answer") return;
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

  const answering = phase === "answer";
  const noFocus = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div className="flex flex-col gap-3">
      <TimerBar startedAt={phaseStartedAt} totalMs={phase === "observe" ? OBSERVE_MS : ANSWER_MS} frozen={phase === "result"} />
      <BoardCanvas canvasRef={canvasRef} scale={scale}>
        {result && <ResultCard target={problem.target} result={result} />}
        {phase === "observe" && (
          <p className="absolute top-3 left-3 rounded-md bg-background/80 px-3 py-1.5 font-mono text-sm text-primary">
            관찰 중: 두 블록 사이의 거리를 기억하세요
          </p>
        )}
      </BoardCanvas>
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <p className="font-mono text-lg text-primary">
            {phase === "observe" ? "오른쪽 블록이 사라지면 거리를 슬라이더로 맞추세요" : "블록 사이 거리는?"}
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
            max={ESTIMATE_MAX}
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
