"use client";

import { EyeIcon, PencilLineIcon } from "lucide-react";

import { RankBadge } from "@/components/rank-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Mode as DrawMode } from "@/features/draw-mode";
import { Mode as EstimateMode } from "@/features/estimate-mode";
import type { ModeResult, Problem, StageConfig } from "@/lib/game/types";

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
          <Button variant="ghost" size="sm" onClick={onQuit}>
            그만두기
          </Button>
        </div>
      </header>
      <ModeView key={problem.id} problem={problem} stageCfg={stageCfg} onFinish={onFinish} />
    </section>
  );
}
