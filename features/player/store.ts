import { createUserRecord } from "@/features/ranking";
import type { StageNumber, StoreData, UserRecord } from "@/lib/game/types";

export const STORAGE_KEY = "design-sense-trainer:v1";
const MAX_RECENT = 5;

const EMPTY: StoreData = { users: {}, recentNicknames: [], settings: { sound: true } };

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function num(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function parseUser(raw: unknown): UserRecord | null {
  if (!isObject(raw)) return null;
  const base = createUserRecord();
  const bestScores: UserRecord["bestScores"] = {};
  if (isObject(raw.bestScores)) {
    for (const stage of [1, 2, 3, 4, 5] as StageNumber[]) {
      const v = raw.bestScores[stage];
      if (typeof v === "number" && Number.isFinite(v)) bestScores[stage] = v;
    }
  }
  const maxStage = Math.min(5, Math.max(1, Math.round(num(raw.maxStage, 1)))) as StageNumber;
  return {
    ...base,
    maxStage,
    attempts: Math.max(0, num(raw.attempts, 0)),
    attemptsToMaxStage: Math.max(0, num(raw.attemptsToMaxStage, 0)),
    bestScores,
    maxStageAchievedAt: typeof raw.maxStageAchievedAt === "string" ? raw.maxStageAchievedAt : null,
    title: typeof raw.title === "string" ? raw.title : null,
  };
}

/** localStorage 문자열을 안전하게 읽는다. 깨진 값은 빈 저장소로 취급한다. */
export function parseStore(raw: string | null): StoreData {
  if (!raw) return EMPTY;
  try {
    const data: unknown = JSON.parse(raw);
    if (!isObject(data)) return EMPTY;
    const users: Record<string, UserRecord> = {};
    if (isObject(data.users)) {
      for (const [name, value] of Object.entries(data.users)) {
        const user = parseUser(value);
        if (user) users[name] = user;
      }
    }
    const recentNicknames = Array.isArray(data.recentNicknames)
      ? data.recentNicknames.filter((n): n is string => typeof n === "string")
      : [];
    const sound = isObject(data.settings) && typeof data.settings.sound === "boolean" ? data.settings.sound : true;
    return { users, recentNicknames, settings: { sound } };
  } catch {
    return EMPTY;
  }
}

// useSyncExternalStore용 외부 저장소. 서버 렌더와 하이드레이션 중에는 빈 저장소를 보여 주고,
// 마운트 이후에 localStorage 내용으로 바뀐다 (하이드레이션 불일치 방지).
let cache: StoreData | null = null;
const listeners = new Set<() => void>();

export function getServerSnapshot(): StoreData {
  return EMPTY;
}

export function getSnapshot(): StoreData {
  if (cache === null) {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
    } catch {
      // 저장소를 쓸 수 없으면 이번 세션 동안 메모리에서만 동작한다.
    }
    cache = parseStore(raw);
  }
  return cache;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function commit(next: StoreData) {
  cache = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // 기록만 남지 않을 뿐 게임은 계속 진행한다.
  }
  listeners.forEach((l) => l());
}

/** 별명으로 들어온다. 처음이면 기록을 만들고, 최근 별명 맨 앞에 올린다. */
export function enterUser(nickname: string) {
  const s = getSnapshot();
  commit({
    ...s,
    users: s.users[nickname] ? s.users : { ...s.users, [nickname]: createUserRecord() },
    recentNicknames: [nickname, ...s.recentNicknames.filter((n) => n !== nickname)].slice(0, MAX_RECENT),
  });
}

export function updateUser(nickname: string, update: (r: UserRecord) => UserRecord) {
  const s = getSnapshot();
  const current = s.users[nickname] ?? createUserRecord();
  commit({ ...s, users: { ...s.users, [nickname]: update(current) } });
}

/** 랭킹 초기화: 이 브라우저의 모든 사용자 기록과 최근 별명을 지운다. */
export function resetAll() {
  commit({ ...getSnapshot(), users: {}, recentNicknames: [] });
}

/** 테스트 전용: 메모리 캐시를 버려 localStorage에서 다시 읽게 한다. */
export function __resetForTest() {
  cache = null;
}
