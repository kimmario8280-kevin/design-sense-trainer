"use client";

import { LockIcon } from "lucide-react";

import { RankBadge } from "@/components/rank-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isStageUnlocked, lockCondition } from "@/features/ranking";
import { STAGES, type StageNumber, type UserRecord } from "@/lib/game/types";

const GRID_LABEL = { full: "주·보조 격자", major: "주 격자만", none: "격자 없음" } as const;

export function StageSelect({
  record,
  onStart,
  onBack,
}: {
  record: UserRecord;
  onStart: (stage: StageNumber) => void;
  onBack: () => void;
}) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-2xl font-semibold">스테이지 선택</h2>
        <Button variant="outline" onClick={onBack}>
          돌아가기
        </Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {STAGES.map((cfg) => {
          const unlocked = isStageUnlocked(record, cfg.stage);
          const best = record.bestScores[cfg.stage];
          return (
            <Card key={cfg.stage} data-testid={`stage-card-${cfg.stage}`} data-locked={!unlocked} className={unlocked ? undefined : "opacity-70"}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>
                    스테이지 {cfg.stage}
                  </span>
                  <RankBadge stage={cfg.stage} />
                </CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <ul className="text-sm text-muted-foreground">
                  <li>만점 허용 오차 ±{cfg.fullTol}%</li>
                  <li>{GRID_LABEL[cfg.grid]}</li>
                  <li>통과 점수 {cfg.passScore}점</li>
                </ul>
                {unlocked ? (
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm">
                      최고 점수 <span className="font-mono text-base">{best ?? "-"}</span>
                      {best !== undefined && best >= cfg.passScore && <span className="ml-2 text-primary">통과</span>}
                    </p>
                    <Button onClick={() => onStart(cfg.stage)}>{best === undefined ? "도전" : "다시 도전"}</Button>
                  </div>
                ) : (
                  <p className="flex items-center gap-2 text-sm">
                    <LockIcon aria-label="잠김" className="size-4" />
                    {lockCondition(cfg.stage)}
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
