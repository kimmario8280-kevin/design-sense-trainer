"use client";

import { TrophyIcon } from "lucide-react";
import { useState } from "react";

import { RankBadge } from "@/components/rank-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { UserRecord } from "@/lib/game/types";
import { cn } from "@/lib/utils";

import { rankUsers, type RankRow } from "./ranking";

const MEDALS = ["text-amber-500", "text-slate-400", "text-orange-600"];
const MEDAL_NAMES = ["금", "은", "동"];

export function RankingScreen({
  users,
  nickname,
  onBack,
  onReset,
}: {
  users: Record<string, UserRecord>;
  nickname: string;
  onBack: () => void;
  onReset: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const rows = rankUsers(users);
  const top = rows.slice(0, 10);
  const mine = rows.find((r) => r.nickname === nickname);
  const mineOutside = mine && mine.rank > 10 ? mine : null;

  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-2xl font-semibold">랭킹</h2>
        <div className="flex gap-2">
          <Button variant="destructive" onClick={() => setConfirming(true)} disabled={rows.length === 0}>
            랭킹 초기화
          </Button>
          <Button variant="outline" onClick={onBack}>
            돌아가기
          </Button>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="rounded-md border border-dashed border-border p-10 text-center text-muted-foreground">
          아직 기록이 없습니다. 스테이지에 도전해 첫 기록을 남겨 보세요.
        </p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-16">순위</TableHead>
              <TableHead>별명</TableHead>
              <TableHead>직급</TableHead>
              <TableHead className="text-right">점수</TableHead>
              <TableHead className="text-right">시도 횟수</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {top.map((row) => (
              <RankTableRow key={row.nickname} row={row} highlight={row.nickname === nickname} />
            ))}
          </TableBody>
        </Table>
      )}

      {mineOutside && (
        <div data-testid="my-rank" className="flex items-center justify-between rounded-md border border-primary/50 bg-primary/10 px-4 py-3">
          <span className="font-medium">내 순위: {mineOutside.rank}위</span>
          <span className="flex items-center gap-3 text-sm">
            <RankBadge stage={mineOutside.record.maxStage} />
            <span className="font-mono">{mineOutside.score}점</span>
            <span className="text-muted-foreground">시도 {mineOutside.tries}회</span>
          </span>
        </div>
      )}

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>랭킹을 초기화할까요?</DialogTitle>
            <DialogDescription>
              이 브라우저에 저장된 모든 사용자의 기록과 최근 별명이 지워지고, 되돌릴 수 없습니다.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>취소</DialogClose>
            <Button
              variant="destructive"
              onClick={() => {
                onReset();
                setConfirming(false);
              }}
            >
              초기화
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function RankTableRow({ row, highlight }: { row: RankRow; highlight: boolean }) {
  const medal = row.rank <= 3 ? row.rank - 1 : null;
  return (
    <TableRow data-testid="rank-row" data-highlight={highlight} className={cn(highlight && "bg-primary/15 font-semibold")}>
      <TableCell>
        <span className="inline-flex items-center gap-1.5 font-mono">
          {medal !== null && (
            <TrophyIcon aria-label={`${MEDAL_NAMES[medal]}메달`} className={cn("size-4", MEDALS[medal])} />
          )}
          {row.rank}
        </span>
      </TableCell>
      <TableCell>
        {row.nickname}
        {highlight && <span className="ml-2 text-xs text-primary">(나)</span>}
      </TableCell>
      <TableCell>
        <RankBadge stage={row.record.maxStage} />
        {row.record.title && <span className="ml-2 text-xs text-amber-700">{row.record.title}</span>}
      </TableCell>
      <TableCell className="text-right font-mono">{row.score}</TableCell>
      <TableCell className="text-right font-mono">{row.tries}</TableCell>
    </TableRow>
  );
}
