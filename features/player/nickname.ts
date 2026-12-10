export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 10;

/** 통과하면 null, 아니면 화면에 보여 줄 이유를 돌려준다 (U-01). */
export function validateNickname(name: string): string | null {
  if (/\s/u.test(name)) return "별명에는 공백을 쓸 수 없습니다.";
  const length = [...name].length;
  if (length < NICKNAME_MIN || length > NICKNAME_MAX) {
    return `별명은 ${NICKNAME_MIN}–${NICKNAME_MAX}자로 입력해 주세요.`;
  }
  return null;
}
