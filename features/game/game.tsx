"use client";

import { useState, useSyncExternalStore } from "react";

import { RankBadge } from "@/components/rank-badge";
import { Button } from "@/components/ui/button";
import { CalibrationDialog } from "@/features/calibration";
import {
  enterUser,
  getServerSnapshot,
  getSnapshot,
  resetAll,
  subscribe,
  updateUser,
} from "@/features/player";
import { applyRoundResult, createUserRecord, rankUsers, RankingScreen, startAttempt } from "@/features/ranking";
import { worldForViewport } from "@/lib/board/calibration";
import { useCalibration } from "@/lib/board/use-calibration";
import { generateRound } from "@/lib/game/problems";
import { getStage, type ModeResult, type Problem, type StageNumber, WORLD } from "@/lib/game/types";

import { MainScreen } from "./main-screen";
import { NicknameScreen } from "./nickname-screen";
import { ResultScreen, type RoundSummary } from "./result-screen";
import { RoundScreen } from "./round-screen";
import { ScreenGuard } from "./screen-guard";
import { StageSelect } from "./stage-select";

type Screen =
  | { name: "nickname" }
  | { name: "main" }
  | { name: "stages" }
  | { name: "ranking"; from: "main" | "result" }
  | { name: "round"; stage: StageNumber; problems: Problem[]; results: ModeResult[] }
  | { name: "result"; stage: StageNumber; summary: RoundSummary };

export function Game() {
  const store = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [nickname, setNickname] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>({ name: "nickname" });
  const [calibrating, setCalibrating] = useState(false);
  const calibration = useCalibration();
  const [lastSummary, setLastSummary] = useState<{ stage: StageNumber; summary: RoundSummary } | null>(null);

  const record = nickname ? (store.users[nickname] ?? createUserRecord()) : null;

  function enter(name: string) {
    enterUser(name);
    setNickname(name);
    setScreen({ name: "main" });
  }

  function changeNickname() {
    setNickname(null);
    setScreen({ name: "nickname" });
  }

  // 스테이지를 시작하는 순간 시도 횟수가 1 늘어난다. 도중에 나가도 1회로 센다.
  function startStage(stage: StageNumber) {
    if (!nickname) return;
    updateUser(nickname, startAttempt);
    setScreen({ name: "round", stage, problems: generateRound(Math.random, calibration.pxPerMm ? worldForViewport(calibration.pxPerMm, window.innerWidth, window.innerHeight) : WORLD), results: [] });
  }

  function finishProblem(current: Extract<Screen, { name: "round" }>, result: ModeResult) {
    if (!nickname) return;
    const results = [...current.results, result];
    if (results.length < current.problems.length) {
      setScreen({ ...current, results });
      return;
    }
    // 통과 판정과 랭킹 점수는 보너스를 뺀 정확도 점수 합계다.
    const total = results.reduce((sum, r) => sum + r.accuracy, 0);
    const latest = getSnapshot();
    const before = latest.users[nickname] ?? createUserRecord();
    const outcome = applyRoundResult(before, current.stage, total, new Date().toISOString());
    updateUser(nickname, () => outcome.record);
    const rank = rankUsers({ ...latest.users, [nickname]: outcome.record }).find((r) => r.nickname === nickname)?.rank ?? null;
    const summary: RoundSummary = {
      stageCfg: getStage(current.stage),
      problems: current.problems,
      results,
      total,
      outcome,
      previousBest: before.bestScores[current.stage] ?? null,
      rank,
    };
    setLastSummary({ stage: current.stage, summary });
    setScreen({ name: "result", stage: current.stage, summary });
  }

  const inRound = screen.name === "round";

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1280px] flex-1 flex-col px-8">
      <ScreenGuard />
      {nickname && record && !inRound && (
        <header className="flex items-center justify-between border-b border-border py-4">
          <span className="font-heading text-lg font-semibold tracking-tight text-primary">설계 감각 트레이너</span>
          <div className="flex items-center gap-3">
            <span data-testid="current-nickname" className="font-medium">
              {nickname}
            </span>
            <RankBadge stage={record.maxStage} />
            {record.title && <span className="text-sm font-semibold text-amber-700">{record.title}</span>}
            <Button variant="ghost" size="sm" data-testid="open-calibration" onClick={() => setCalibrating(true)}>
              화면 보정
              {calibration.status === "active" && <span className="ml-1 text-xs text-primary">(적용 중)</span>}
            </Button>
            <Button variant="outline" size="sm" onClick={changeNickname}>
              별명 변경
            </Button>
          </div>
        </header>
      )}
      <CalibrationDialog open={calibrating} onOpenChange={setCalibrating} />
      <main className="flex flex-1 flex-col py-6">
        {screen.name === "nickname" && <NicknameScreen recent={store.recentNicknames} onEnter={enter} />}
        {screen.name === "main" && record && (
          <MainScreen record={record} onStages={() => setScreen({ name: "stages" })} onRanking={() => setScreen({ name: "ranking", from: "main" })} />
        )}
        {screen.name === "stages" && record && <StageSelect record={record} onStart={startStage} onBack={() => setScreen({ name: "main" })} />}
        {screen.name === "round" && (
          <RoundScreen
            stageCfg={getStage(screen.stage)}
            problems={screen.problems}
            results={screen.results}
            onFinish={(r) => finishProblem(screen, r)}
            onQuit={() => setScreen({ name: "stages" })}
          />
        )}
        {screen.name === "result" && (
          <ResultScreen
            summary={screen.summary}
            onRetry={() => startStage(screen.stage)}
            onStages={() => setScreen({ name: "stages" })}
            onMain={() => setScreen({ name: "main" })}
            onRanking={() => setScreen({ name: "ranking", from: "result" })}
          />
        )}
        {screen.name === "ranking" && nickname && (
          <RankingScreen
            users={store.users}
            nickname={nickname}
            onBack={() =>
              setScreen(screen.from === "result" && lastSummary ? { name: "result", stage: lastSummary.stage, summary: lastSummary.summary } : { name: "main" })
            }
            onReset={resetAll}
          />
        )}
      </main>
    </div>
  );
}
