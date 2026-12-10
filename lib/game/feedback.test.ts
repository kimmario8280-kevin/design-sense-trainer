import { describe, expect, test } from "vitest";

import { feedbackFor, feedbackTier, roundComment } from "./feedback";

describe("feedbackTier", () => {
  test("답이 없으면 none", () => {
    expect(feedbackTier({ accuracy: 0, errorPercent: null })).toBe("none");
  });

  test("정확도 100점이면 perfect", () => {
    expect(feedbackTier({ accuracy: 100, errorPercent: 1 })).toBe("perfect");
  });

  test("오차 10% 이하는 good, 30% 이하는 soso, 그보다 크면 miss (경계값 포함)", () => {
    expect(feedbackTier({ accuracy: 90, errorPercent: 5 })).toBe("good");
    expect(feedbackTier({ accuracy: 50, errorPercent: 10 })).toBe("good");
    expect(feedbackTier({ accuracy: 40, errorPercent: 10.1 })).toBe("soso");
    expect(feedbackTier({ accuracy: 10, errorPercent: 30 })).toBe("soso");
    expect(feedbackTier({ accuracy: 0, errorPercent: 30.1 })).toBe("miss");
  });

  test("높은 스테이지에서 0점이어도 오차가 10% 이하면 good", () => {
    expect(feedbackTier({ accuracy: 0, errorPercent: 8 })).toBe("good");
  });
});

describe("feedbackFor", () => {
  test("같은 문제는 늘 같은 문구, 구간에 맞는 이모티콘", () => {
    const r = { problemId: "abc-d3", accuracy: 80, errorPercent: 6 };
    expect(feedbackFor(r)).toEqual(feedbackFor(r));
    expect(feedbackFor(r).emoji).toBe("😎");
  });

  test("문제 id가 다르면 같은 구간에서도 여러 문구가 나온다", () => {
    const messages = new Set(
      Array.from({ length: 30 }, (_, i) => feedbackFor({ problemId: `p${i}`, accuracy: 80, errorPercent: 6 }).message),
    );
    expect(messages.size).toBeGreaterThan(1);
  });

  test("제출했지만 원이 완성되지 않았으면 이유를 알려 준다", () => {
    const f = feedbackFor({ problemId: "x", accuracy: 0, errorPercent: null, status: "invalid" });
    expect(f).toMatchObject({ tier: "none", message: "원이 완성되지 않았어요" });
    expect(feedbackFor({ problemId: "x", accuracy: 0, errorPercent: null, status: "timeout" }).message).toBe("시간이 다 됐어요…");
  });

  test("perfect 문구는 PERFECT!", () => {
    expect(feedbackFor({ problemId: "x", accuracy: 100, errorPercent: 0 }).message).toBe("PERFECT!");
  });
});

describe("roundComment", () => {
  test("답한 문제의 평균 오차로 정한다", () => {
    expect(roundComment([{ errorPercent: 4 }, { errorPercent: 8 }]).emoji).toBe("😎");
    expect(roundComment([{ errorPercent: 20 }, { errorPercent: 15 }]).emoji).toBe("🙂");
    expect(roundComment([{ errorPercent: 60 }, { errorPercent: 40 }]).emoji).toBe("😅");
  });

  test("답 없는 문제는 평균에서 뺀다", () => {
    expect(roundComment([{ errorPercent: 4 }, { errorPercent: null }]).emoji).toBe("😎");
  });

  test("모두 답이 없으면 안내 문구", () => {
    expect(roundComment([{ errorPercent: null }]).emoji).toBe("😴");
    expect(roundComment([]).emoji).toBe("😴");
  });
});
