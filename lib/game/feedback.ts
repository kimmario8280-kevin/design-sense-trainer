import type { ModeResult } from "./types";

/** 오차 10% 이하는 "눈치 있는" 답, 30% 이하는 "그냥 그냥", 그보다 크면 "에이". 경계값은 구간에 포함한다. */
export const GOOD_MAX = 10;
export const SOSO_MAX = 30;

export type FeedbackTier = "perfect" | "good" | "soso" | "miss" | "none";

export type Feedback = { tier: FeedbackTier; emoji: string; message: string };

const TIERS: Record<FeedbackTier, { emoji: string; messages: readonly string[] }> = {
  perfect: { emoji: "🎯", messages: ["PERFECT!"] },
  good: { emoji: "😎", messages: ["눈치 있네요!", "감 좋은데요?", "눈이 자네요!"] },
  soso: { emoji: "🙂", messages: ["그냥 그냥…", "나쁘지 않아요", "조금만 더!"] },
  miss: { emoji: "😅", messages: ["에이~", "눈을 비비고 다시!", "감이 휴가 갔나요?"] },
  none: { emoji: "😴", messages: ["시간이 다 됐어요…"] },
};

/** 답이 없으면 none, 정확도 100점이면 perfect, 나머지는 오차율 구간으로 나눈다. */
export function feedbackTier(result: Pick<ModeResult, "accuracy" | "errorPercent">): FeedbackTier {
  if (result.errorPercent === null) return "none";
  if (result.accuracy === 100) return "perfect";
  if (result.errorPercent <= GOOD_MAX) return "good";
  if (result.errorPercent <= SOSO_MAX) return "soso";
  return "miss";
}

function hash(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

/** 문제 하나의 반응. 같은 구간 안의 문구는 문제 id로 골라, 같은 문제는 늘 같은 문구가 나온다. */
export function feedbackFor(result: Pick<ModeResult, "problemId" | "accuracy" | "errorPercent"> & { status?: ModeResult["status"] }): Feedback {
  const tier = feedbackTier(result);
  // 제출은 했지만 도형이 완성되지 않은 경우(예: 덜 그린 원)는 시간 초과 문구 대신 이유를 알려 준다.
  if (tier === "none" && result.status === "invalid") return { tier, emoji: "🤔", message: "원이 완성되지 않았어요" };
  const { emoji, messages } = TIERS[tier];
  return { tier, emoji, message: messages[hash(result.problemId) % messages.length] };
}

/** 라운드 끝 한 줄 평. 답한 문제의 평균 오차율로 정한다. */
export function roundComment(results: readonly Pick<ModeResult, "errorPercent">[]): { emoji: string; message: string } {
  const errors = results.flatMap((r) => (r.errorPercent === null ? [] : [r.errorPercent]));
  if (errors.length === 0) return { emoji: "😴", message: "답을 거의 못 했어요. 다음엔 꼭 제출해 보세요." };
  const average = errors.reduce((sum, e) => sum + e, 0) / errors.length;
  if (average <= GOOD_MAX) return { emoji: "😎", message: "오늘 눈썰미가 제대로네요!" };
  if (average <= SOSO_MAX) return { emoji: "🙂", message: "무난한 하루였어요. 조금만 더 다듬어 봐요." };
  return { emoji: "😅", message: "다음엔 눈을 더 크게 떠 봐요!" };
}
