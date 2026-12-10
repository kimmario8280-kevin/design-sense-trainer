import { describe, expect, test } from "vitest";

import type { UserRecord } from "@/lib/game/types";

import {
  applyRoundResult,
  createUserRecord,
  isPassed,
  isStageUnlocked,
  lockCondition,
  rankUsers,
  startAttempt,
} from "./ranking";

function user(over: Partial<UserRecord>): UserRecord {
  return { ...createUserRecord(), attempts: 1, ...over };
}

describe("랭킹 정렬", () => {
  test("도달 스테이지가 높으면 점수가 낮아도 앞선다", () => {
    const rows = rankUsers({
      낮은직급: user({ maxStage: 2, bestScores: { 2: 900 } }),
      높은직급: user({ maxStage: 3, bestScores: { 3: 100 } }),
    });
    expect(rows.map((r) => r.nickname)).toEqual(["높은직급", "낮은직급"]);
  });

  test("같은 스테이지면 그 직급의 최고 점수가 높은 쪽이 앞선다", () => {
    const rows = rankUsers({
      a: user({ maxStage: 2, bestScores: { 1: 999, 2: 700 } }),
      b: user({ maxStage: 2, bestScores: { 1: 100, 2: 710 } }),
    });
    expect(rows.map((r) => r.nickname)).toEqual(["b", "a"]);
  });

  test("같은 스테이지·같은 점수면 시도 횟수가 적은 쪽이 앞선다", () => {
    const rows = rankUsers({
      many: user({ maxStage: 2, bestScores: { 2: 700 }, attemptsToMaxStage: 9 }),
      few: user({ maxStage: 2, bestScores: { 2: 700 }, attemptsToMaxStage: 3 }),
    });
    expect(rows.map((r) => r.nickname)).toEqual(["few", "many"]);
  });

  test("모두 같으면 달성 시각이 빠른 쪽이 앞선다", () => {
    const rows = rankUsers({
      late: user({ maxStage: 2, bestScores: { 2: 700 }, attemptsToMaxStage: 3, maxStageAchievedAt: "2026-12-09T15:00:00+09:00" }),
      early: user({ maxStage: 2, bestScores: { 2: 700 }, attemptsToMaxStage: 3, maxStageAchievedAt: "2026-12-09T14:00:00+09:00" }),
    });
    expect(rows.map((r) => r.nickname)).toEqual(["early", "late"]);
  });

  test("순위는 1부터 매기고, 한 번도 도전하지 않은 별명은 제외한다", () => {
    const rows = rankUsers({
      a: user({ bestScores: { 1: 650 } }),
      idle: user({ attempts: 0 }),
    });
    expect(rows).toEqual([expect.objectContaining({ nickname: "a", rank: 1, score: 650 })]);
  });
});

describe("통과 판정과 잠금 해제", () => {
  test("통과 점수 이상이면 통과, 미만이면 실패 (경계 포함)", () => {
    expect(isPassed(1, 600)).toBe(true);
    expect(isPassed(1, 599)).toBe(false);
    expect(isPassed(5, 800)).toBe(true);
  });

  test("새 기록은 스테이지 1만 열려 있다", () => {
    const r = createUserRecord();
    expect(isStageUnlocked(r, 1)).toBe(true);
    expect(isStageUnlocked(r, 2)).toBe(false);
  });

  test("잠금 조건 문구", () => {
    expect(lockCondition(2)).toBe("사원 승진 조건: 인턴 스테이지 600점");
    expect(lockCondition(5)).toBe("수석 엔지니어 승진 조건: 과장 스테이지 750점");
  });

  test("통과하면 다음 스테이지가 열리고 승진한다", () => {
    const out = applyRoundResult(startAttempt(createUserRecord()), 1, 600, "2026-12-09T10:00:00Z");
    expect(out.passed).toBe(true);
    expect(out.promotedTo).toBe(2);
    expect(isStageUnlocked(out.record, 2)).toBe(true);
    expect(out.record.maxStage).toBe(2);
    expect(out.record.attemptsToMaxStage).toBe(1);
  });

  test("통과 점수 미만이면 다음 스테이지가 열리지 않는다", () => {
    const out = applyRoundResult(startAttempt(createUserRecord()), 1, 599, "2026-12-09T10:00:00Z");
    expect(out.passed).toBe(false);
    expect(out.promotedTo).toBeNull();
    expect(isStageUnlocked(out.record, 2)).toBe(false);
  });

  test("이미 통과한 스테이지를 다시 통과해도 승진하지 않고, 높은 점수면 최고 점수가 갱신된다", () => {
    let rec = applyRoundResult(startAttempt(createUserRecord()), 1, 620, "t1").record;
    rec = startAttempt(rec);
    const out = applyRoundResult(rec, 1, 700, "t2");
    expect(out.promotedTo).toBeNull();
    expect(out.newBest).toBe(true);
    expect(out.record.bestScores[1]).toBe(700);
    expect(out.record.maxStage).toBe(2);
    const lower = applyRoundResult(startAttempt(out.record), 1, 650, "t3");
    expect(lower.newBest).toBe(false);
    expect(lower.record.bestScores[1]).toBe(700);
  });

  test("시도 횟수는 시작할 때 늘고, 승진 시점의 시도 횟수가 기록된다", () => {
    let rec = createUserRecord();
    rec = startAttempt(rec); // 1
    rec = applyRoundResult(rec, 1, 100, "t").record; // 실패
    rec = startAttempt(rec); // 2
    rec = startAttempt(rec); // 3 (나갔다가 다시)
    const out = applyRoundResult(rec, 1, 650, "t");
    expect(out.record.attempts).toBe(3);
    expect(out.record.attemptsToMaxStage).toBe(3);
  });

  test("수석 엔지니어 스테이지를 통과하면 설계 마스터 칭호", () => {
    const rec: UserRecord = { ...createUserRecord(), maxStage: 5, attempts: 4, bestScores: {} };
    const fail = applyRoundResult(rec, 5, 799, "t");
    expect(fail.record.title).toBeNull();
    const win = applyRoundResult(rec, 5, 800, "t");
    expect(win.record.title).toBe("설계 마스터");
    expect(win.becameMaster).toBe(true);
    expect(win.record.maxStage).toBe(5);
  });
});
