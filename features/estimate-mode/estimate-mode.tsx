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
import { ANSWER_MS, ESTIMATE_MAX, OBSERVE_MS } from "@/lib/game/problems";
import type { ModeProps, ModeResult, Point, Problem } from "@/lib/game/types";

import { evaluate } from "./evaluate";

const RESULT_MS = 1500;

type Phase = "observe" | "answer" | "result";

function endPoint(problem: Problem, length: number): Point {
  const rad = (problem.geometry.baseAngle * Math.PI) / 180;
  const { origin } = problem.geometry;
  return { x: origin.x + length * Math.cos(rad), y: origin.y + length * Math.sin(rad) };
}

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
    view.drawGrid(stageCfg.grid);
    const { origin } = problem.geometry;
    if (phase === "observe") {
      const end = endPoint(problem, problem.target);
      view.drawLine(origin, end, { color: COLORS.line, width: 3 });
      view.drawDot(origin, COLORS.line);
      view.drawDot(end, COLORS.line);
    } else if (phase === "answer") {
      // 선택값 길이의 미리보기 선
      const end = endPoint(problem, value);
      view.drawLine(origin, end, { color: COLORS.user, width: 3, dash: [8, 5] });
      view.drawDot(origin, COLORS.user);
      view.drawDot(end, COLORS.user);
    } else if (result) {
      const actual = endPoint(problem, problem.target);
      view.drawLine(origin, actual, { color: COLORS.line, width: 3 });
      view.drawDot(origin, COLORS.line);
      view.drawDot(actual, COLORS.line);
      view.drawDimension(origin, actual, `${problem.target} mm`, COLORS.line, 10);
      if (result.userValue !== null) {
        const mine = endPoint(problem, result.userValue);
        view.drawLine(origin, mine, { color: COLORS.answer, width: 2, dash: [8, 5] });
        view.drawDot(mine, COLORS.answer);
        view.drawDimension(origin, mine, `${result.userValue} mm`, COLORS.answer, -10);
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

  // 관찰 3초 → 답변 5초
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
            관찰 중: 선의 길이를 기억하세요
          </p>
        )}
      </BoardCanvas>
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <p className="font-mono text-lg text-primary">
            {phase === "observe" ? "선이 사라지면 길이를 슬라이더로 답하세요" : "기억한 선의 길이는?"}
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
            aria-label="길이 답변"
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
