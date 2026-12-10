import { beforeEach, describe, expect, test, vi } from "vitest";

import { validateNickname } from "./nickname";
import { __resetForTest, enterUser, getSnapshot, parseStore, resetAll, STORAGE_KEY, updateUser } from "./store";

describe("별명 검증", () => {
  test("2–10자이고 공백이 없을 때만 통과", () => {
    expect(validateNickname("태광")).toBeNull();
    expect(validateNickname("a".repeat(10))).toBeNull();
    expect(validateNickname("")).not.toBeNull();
    expect(validateNickname("a")).not.toBeNull();
    expect(validateNickname("a".repeat(11))).not.toBeNull();
    expect(validateNickname("태 광")).not.toBeNull();
    expect(validateNickname(" 태광")).not.toBeNull();
  });
});

describe("저장 데이터 읽기", () => {
  test("깨진 값은 빈 저장소로 취급한다", () => {
    expect(parseStore("{not json").users).toEqual({});
    expect(parseStore(null).recentNicknames).toEqual([]);
    expect(parseStore('{"users":5,"recentNicknames":"x"}').users).toEqual({});
  });
});

describe("저장소", () => {
  beforeEach(() => {
    localStorage.clear();
    __resetForTest();
  });

  test("별명으로 들어오면 기록이 만들어지고 최근 별명 맨 앞에 쌓인다", () => {
    enterUser("태광");
    enterUser("민수");
    enterUser("태광");
    const s = getSnapshot();
    expect(s.recentNicknames).toEqual(["태광", "민수"]);
    expect(s.users["태광"].maxStage).toBe(1);
  });

  test("기록은 새로고침(저장소 다시 읽기) 뒤에도 이어진다", () => {
    enterUser("태광");
    updateUser("태광", (r) => ({ ...r, attempts: 4, maxStage: 3, bestScores: { 1: 700 } }));
    __resetForTest(); // 메모리 캐시를 버리고 localStorage에서 다시 읽는다
    const rec = getSnapshot().users["태광"];
    expect(rec.attempts).toBe(4);
    expect(rec.maxStage).toBe(3);
    expect(rec.bestScores[1]).toBe(700);
  });

  test("초기화하면 모든 사용자와 최근 별명이 지워진다", () => {
    enterUser("태광");
    resetAll();
    expect(getSnapshot().users).toEqual({});
    expect(getSnapshot().recentNicknames).toEqual([]);
    expect(localStorage.getItem(STORAGE_KEY)).not.toContain("태광");
  });

  test("localStorage를 쓸 수 없어도 메모리에서 계속 동작한다", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("denied");
    });
    const get = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("denied");
    });
    __resetForTest();
    expect(() => enterUser("태광")).not.toThrow();
    updateUser("태광", (r) => ({ ...r, attempts: 2 }));
    expect(getSnapshot().users["태광"].attempts).toBe(2);
    spy.mockRestore();
    get.mockRestore();
  });
});
