"use client";

import { RankBadge } from "@/components/rank-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getStage, type UserRecord } from "@/lib/game/types";

export function MainScreen({
  record,
  onStages,
  onRanking,
}: {
  record: UserRecord;
  onStages: () => void;
  onRanking: () => void;
}) {
  const best = Math.max(0, ...Object.values(record.bestScores));
  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-8 py-10">
      <Card>
        <CardHeader>
          <CardTitle>내 기록</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-3 gap-4">
            <div>
              <dt className="text-sm text-muted-foreground">도달 직급</dt>
              <dd className="font-medium">{getStage(record.maxStage).title}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">최고 점수</dt>
              <dd className="font-mono text-xl">{best}</dd>
            </div>
            <div>
              <dt className="text-sm text-muted-foreground">시도 횟수</dt>
              <dd className="font-mono text-xl">{record.attempts}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button size="lg" className="h-12 flex-1 text-base" onClick={onStages}>
          스테이지 도전
        </Button>
        <Button size="lg" variant="outline" className="h-12 flex-1 text-base" onClick={onRanking}>
          랭킹 보기
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        현재 직급 <RankBadge stage={record.maxStage} className="mx-1" />의 스테이지까지 열려 있습니다.
      </p>
    </section>
  );
}
