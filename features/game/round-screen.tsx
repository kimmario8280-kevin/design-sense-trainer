"use client";

import { EyeIcon, PauseIcon, PencilLineIcon, PlayIcon } from "lucide-react";
import { useEffect, useState } from "react";

import { RankBadge } from "@/components/rank-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Mode as DrawMode } from "@/features/draw-mode";
import { Mode as EstimateMode } from "@/features/estimate-mode";
import { useCalibration } from "@/lib/board/use-calibration";
import type { ModeResult, Problem, StageConfig } from "@/lib/game/types";

/** 일시정지 중에 보여 줄 화면 상태. 보정이 문제 화면에 반영됐는지 확인할 때 복사해서 전달한다. */
function collectDiagnostics(problem: Problem, pxPerMm: number | null): string {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="board-canvas"]');
  const rect = canvas?.getBoundingClientRect();
  const scale = rect ? rect.width / problem.world.width : null;
  return [
    `창 ${window.innerWidth}x${window.innerHeight}px, devicePixelRatio ${window.devicePixelRatio}`,
    `보정 ${pxPerMm ? `적용 중 (1mm = ${pxPerMm.toFixed(3)}px)` : "없음"}`,
    rect ? `캔버스 ${Math.round(rect.width)}x${Math.round(rect.height)}px, 실제 축척 1mm = ${scale?.toFixed(3)}px` : "캔버스 없음",
    `도면 ${problem.world.width}x${problem.world.height}mm`,
    `문제 ${problem.mode}/${problem.type}, 목표 ${problem.target}mm`,
  ].join("\n");
}

export function RoundScreen({
  stageCfg,
  problems,
  results,
  onFinish,
  onQuit,
}: {
  stageCfg: StageConfig;
  problems: Problem[];
  results: ModeResult[];
  onFinish: (result: ModeResult) => void;
  onQuit: () => void;
}) {
  const index = results.length;
  const problem = problems[index];
  const total = results.reduce((sum, r) => sum + r.accuracy, 0);
  // 일시정지는 문제 하나에만 걸린다. 다음 문제로 넘어가면 자동으로 풀린다.
  const [pausedId, setPausedId] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState("");
  const [copied, setCopied] = useState(false);
  const paused = pausedId === problem.id;
  const { pxPerMm } = useCalibration();

  const togglePause = () => {
    if (paused) {
      setPausedId(null);
      return;
    }
    setDiagnostics(collectDiagnostics(problem, pxPerMm));
    setCopied(false);
    setPausedId(problem.id);
  };

  // P 키로도 멈추고 이어 간다.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.key === "p" || e.key === "P") && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target as HTMLElement | null)?.closest("input, textarea")) {
        e.preventDefault();
        document.querySelector<HTMLButtonElement>('[data-testid="pause-toggle"]')?.click();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const copyDiagnostics = async () => {
    try {
      await navigator.clipboard.writeText(diagnostics);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  const ModeView = problem.mode === "draw" ? DrawMode : EstimateMode;

  return (
    <section className="flex flex-1 flex-col gap-3 py-3">
      <header className="flex items-center justify-between font-mono text-sm">
        <div className="flex items-center gap-3">
          <RankBadge stage={stageCfg.stage} />
          <span data-testid="problem-number" className="text-lg">
            문제 {index + 1}/{problems.length}
          </span>
          {problem.mode === "draw" ? (
            <Badge data-testid="mode-label" className="h-7 gap-1.5 px-3 text-sm [&>svg]:size-4!">
              <PencilLineIcon aria-hidden />
              그리기 모드
            </Badge>
          ) : (
            <Badge data-testid="mode-label" variant="outline" className="h-7 gap-1.5 border-primary px-3 text-sm text-primary [&>svg]:size-4!">
              <EyeIcon aria-hidden />
              눈대중 모드
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-4">
          <span data-testid="running-score">
            누적 점수 <strong className="text-lg text-primary">{total}</strong>
            <span className="text-muted-foreground"> / 통과 {stageCfg.passScore}</span>
          </span>
          <Button data-testid="pause-toggle" variant="outline" size="sm" onClick={togglePause} aria-pressed={paused}>
            {paused ? <PlayIcon aria-hidden /> : <PauseIcon aria-hidden />}
            {paused ? "계속하기 (P)" : "일시정지 (P)"}
          </Button>
          <Button variant="ghost" size="sm" onClick={onQuit}>
            그만두기
          </Button>
        </div>
      </header>
      {paused && (
        <div data-testid="pause-panel" role="status" className="flex items-start justify-between gap-4 rounded-md border border-primary/40 bg-card px-3 py-2 text-sm">
          <div>
            <p className="font-medium text-primary">일시정지 중입니다. 시간이 멈췄고 입력은 받지 않습니다.</p>
            <pre data-testid="pause-diagnostics" className="mt-1 font-mono text-xs whitespace-pre-wrap text-muted-foreground">{diagnostics}</pre>
          </div>
          <Button variant="outline" size="sm" onClick={copyDiagnostics}>
            {copied ? "복사됨" : "상태 복사"}
          </Button>
        </div>
      )}
      <ModeView key={problem.id} problem={problem} stageCfg={stageCfg} paused={paused} onFinish={onFinish} />
    </section>
  );
}
