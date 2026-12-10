"use client";

import { RankBadge } from "@/components/rank-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { RoundOutcome } from "@/features/ranking";
import { roundComment } from "@/lib/game/feedback";
import { getStage, MASTER_TITLE, type ModeResult, type Problem, type StageConfig } from "@/lib/game/types";

export type RoundSummary = {
  stageCfg: StageConfig;
  problems: Problem[];
  results: ModeResult[];
  total: number;
  outcome: RoundOutcome;
  previousBest: number | null;
  rank: number | null;
};

export function ResultScreen({
  summary,
  onRetry,
  onStages,
  onMain,
  onRanking,
}: {
  summary: RoundSummary;
  onRetry: () => void;
  onStages: () => void;
  onMain: () => void;
  onRanking: () => void;
}) {
  const { stageCfg, problems, results, total, outcome, previousBest, rank } = summary;
  const { passed, promotedTo, newBest, becameMaster } = outcome;
  const comment = roundComment(results);

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-semibold">
            라운드 결과 <RankBadge stage={stageCfg.stage} className="ml-2 align-middle" />
          </h2>
          <p className="mt-2 flex items-baseline gap-3">
            <span data-testid="round-total" className="font-mono text-5xl font-bold text-primary">
              {total}
            </span>
            <span className="text-muted-foreground">/ 통과 {stageCfg.passScore}점</span>
            <span
              data-testid="round-verdict"
              className={passed ? "rounded-md bg-primary/20 px-2 py-0.5 text-lg font-semibold text-primary" : "rounded-md bg-destructive/20 px-2 py-0.5 text-lg font-semibold text-destructive"}
            >
              {passed ? "통과" : "실패"}
            </span>
          </p>
          <p data-testid="round-comment" className="mt-2 flex items-center gap-2 text-lg">
            <span aria-hidden className="text-2xl leading-none">
              {comment.emoji}
            </span>
            {comment.message}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="lg" onClick={onRetry}>
            다시 하기
          </Button>
          <Button size="lg" variant="outline" onClick={onStages}>
            스테이지 선택
          </Button>
          <Button size="lg" variant="outline" onClick={onRanking}>
            랭킹 보기
          </Button>
          <Button size="lg" variant="ghost" onClick={onMain}>
            메인으로
          </Button>
        </div>
      </div>

      {promotedTo && (
        <div data-testid="promotion" className="flex items-center gap-4 rounded-md border border-primary/60 bg-primary/10 px-5 py-4">
          <RankBadge stage={promotedTo} className="px-4 py-1 text-base" />
          <p className="text-xl font-semibold">{getStage(promotedTo).title} 승진!</p>
          <p className="text-sm text-muted-foreground">스테이지 {promotedTo}이(가) 열렸습니다.</p>
        </div>
      )}
      {becameMaster && (
        <div data-testid="master-title" className="rounded-md border border-amber-500/60 bg-amber-100 px-5 py-4 text-xl font-semibold text-amber-800">
          {MASTER_TITLE} 칭호를 얻었습니다!
        </div>
      )}
      {!passed && (
        <p className="text-sm text-muted-foreground">
          통과 점수까지 {stageCfg.passScore - total}점이 모자랍니다. 다시 도전해 보세요.
        </p>
      )}

      <ul className="flex flex-wrap gap-x-8 gap-y-1 text-sm">
        <li data-testid="best-record">
          {newBest ? (
            <span className="font-semibold text-primary">최고 기록 갱신! {previousBest !== null && <span className="font-normal text-muted-foreground">(이전 {previousBest}점)</span>}</span>
          ) : (
            <span className="text-muted-foreground">최고 기록 유지 ({previousBest ?? 0}점)</span>
          )}
        </li>
        <li data-testid="current-rank">현재 랭킹 {rank !== null ? `${rank}위` : "-"}</li>
      </ul>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12">#</TableHead>
            <TableHead>유형</TableHead>
            <TableHead className="text-right">목표</TableHead>
            <TableHead className="text-right">내 답</TableHead>
            <TableHead className="text-right">오차</TableHead>
            <TableHead className="text-right">점수</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {results.map((r, i) => (
            <TableRow key={r.problemId} data-testid="result-row">
              <TableCell className="font-mono">{i + 1}</TableCell>
              <TableCell>{problems[i].mode === "draw" ? "그리기" : "눈대중"} {problems[i].type === "length" ? "길이" : "지름"}</TableCell>
              <TableCell className="text-right font-mono">{problems[i].target} mm</TableCell>
              <TableCell className="text-right font-mono">{r.userValue === null ? "답 없음" : `${r.userValue.toFixed(1)} mm`}</TableCell>
              <TableCell className="text-right font-mono">{r.errorPercent === null ? "-" : `${r.errorPercent.toFixed(1)}%`}</TableCell>
              <TableCell className="text-right font-mono font-semibold">{r.accuracy}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </section>
  );
}
