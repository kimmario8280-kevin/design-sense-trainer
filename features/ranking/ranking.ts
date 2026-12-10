import {
  getStage,
  MASTER_TITLE,
  MAX_STAGE,
  type StageNumber,
  type UserRecord,
} from "@/lib/game/types";

export function createUserRecord(): UserRecord {
  return {
    maxStage: 1,
    attempts: 0,
    attemptsToMaxStage: 0,
    bestScores: {},
    maxStageAchievedAt: null,
    title: null,
  };
}

/** 스테이지를 시작하는 순간 시도 횟수를 1 늘린다 (F-06). */
export function startAttempt(record: UserRecord): UserRecord {
  return { ...record, attempts: record.attempts + 1 };
}

/** 통과 판정은 보너스를 뺀 정확도 점수 합계로 한다 (6.4). */
export function isPassed(stage: StageNumber, accuracyTotal: number): boolean {
  return accuracyTotal >= getStage(stage).passScore;
}

export function isStageUnlocked(record: UserRecord, stage: StageNumber): boolean {
  return stage <= record.maxStage;
}

/** 잠긴 스테이지 카드에 보이는 조건 문구 (S-02). stage는 2 이상. */
export function lockCondition(stage: StageNumber): string {
  const prev = getStage(stage - 1);
  return `${getStage(stage).title} 승진 조건: ${prev.title} 스테이지 ${prev.passScore}점`;
}

export type RoundOutcome = {
  record: UserRecord;
  passed: boolean;
  promotedTo: StageNumber | null;
  newBest: boolean;
  becameMaster: boolean;
};

/**
 * 라운드 결과를 기록에 반영한다. score는 보너스를 뺀 정확도 점수 합계이며,
 * 이 값이 곧 랭킹 점수다(보너스 도입 전 임시 동작).
 * maxStageAchievedAt은 최고 도달 직급에 도달했거나 그 직급의 최고 점수를 새로 세운 시각이다.
 */
export function applyRoundResult(
  record: UserRecord,
  stage: StageNumber,
  score: number,
  now: string,
): RoundOutcome {
  const passed = isPassed(stage, score);
  const newBest = score > (record.bestScores[stage] ?? 0);
  const next: UserRecord = {
    ...record,
    bestScores: newBest ? { ...record.bestScores, [stage]: score } : record.bestScores,
  };

  let promotedTo: StageNumber | null = null;
  if (passed && stage === record.maxStage && stage < MAX_STAGE) {
    promotedTo = (stage + 1) as StageNumber;
    next.maxStage = promotedTo;
    next.attemptsToMaxStage = record.attempts;
    next.maxStageAchievedAt = now;
  } else if (newBest && stage === record.maxStage) {
    next.maxStageAchievedAt = now;
  }

  let becameMaster = false;
  if (passed && stage === MAX_STAGE && record.title === null) {
    next.title = MASTER_TITLE;
    becameMaster = true;
  }

  return { record: next, passed, promotedTo, newBest, becameMaster };
}

export type RankRow = {
  rank: number;
  nickname: string;
  record: UserRecord;
  /** 도달 직급에서의 최고 라운드 점수 */
  score: number;
  /** 도달 직급에 처음 도달하기까지의 시도 횟수 (인턴은 아직 승진 전이라 총 시도 횟수) */
  tries: number;
};

function rowOf(nickname: string, record: UserRecord): Omit<RankRow, "rank"> {
  return {
    nickname,
    record,
    score: record.bestScores[record.maxStage] ?? 0,
    tries: record.maxStage === 1 ? record.attempts : record.attemptsToMaxStage,
  };
}

function time(iso: string | null): number {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(t) ? Infinity : t;
}

/** 7.1: 도달 직급 높은 순 → 점수 높은 순 → 시도 적은 순 → 달성 시각 빠른 순 */
export function rankUsers(users: Record<string, UserRecord>): RankRow[] {
  return Object.entries(users)
    .filter(([, record]) => record.attempts > 0)
    .map(([nickname, record]) => rowOf(nickname, record))
    .sort(
      (a, b) =>
        b.record.maxStage - a.record.maxStage ||
        b.score - a.score ||
        a.tries - b.tries ||
        time(a.record.maxStageAchievedAt) - time(b.record.maxStageAchievedAt) ||
        a.nickname.localeCompare(b.nickname),
    )
    .map((row, i) => ({ ...row, rank: i + 1 }));
}
