/** 점 (mm). 이 앱의 모든 좌표와 길이는 가상 도면 mm 단위이고, y는 아래로 증가한다. */
export type Point = { x: number; y: number };

export type StageNumber = 1 | 2 | 3 | 4 | 5;

export type StageConfig = {
  stage: StageNumber;
  title: "인턴" | "사원" | "대리" | "과장" | "수석 엔지니어";
  fullTol: number; // 만점 허용 오차(%)
  zeroTol: number; // 0점 오차(%)
  grid: "full" | "major" | "none";
  passScore: number;
};

/** Requirement.md 5.3 스테이지 표 */
export const STAGES: readonly StageConfig[] = [
  { stage: 1, title: "인턴", fullTol: 3, zeroTol: 30, grid: "full", passScore: 600 },
  { stage: 2, title: "사원", fullTol: 2, zeroTol: 25, grid: "full", passScore: 650 },
  { stage: 3, title: "대리", fullTol: 1.5, zeroTol: 20, grid: "major", passScore: 700 },
  { stage: 4, title: "과장", fullTol: 1, zeroTol: 15, grid: "major", passScore: 750 },
  { stage: 5, title: "수석 엔지니어", fullTol: 0.5, zeroTol: 10, grid: "none", passScore: 800 },
];

export const MAX_STAGE: StageNumber = 5;
export const MASTER_TITLE = "설계 마스터";

export function getStage(stage: number): StageConfig {
  const cfg = STAGES[stage - 1];
  if (!cfg) throw new RangeError(`unknown stage: ${stage}`);
  return cfg;
}

/** 이번 범위에서는 길이 문제만 출제한다. */
export type Problem = {
  id: string;
  mode: "draw" | "estimate";
  type: "length";
  target: number; // 목표값 (mm)
  unit: "mm";
  prompt: string;
  geometry: {
    origin: Point; // 눈대중 선의 시작점
    baseAngle: number; // 눈대중 선의 방향(°, 화면 기준 시계 방향 양수)
  };
  /** 눈대중 슬라이더의 무작위 시작값. 그리기에서는 0. */
  sliderStart: number;
  timeLimitMs: number; // 그리기 5000, 눈대중은 관찰 3000 + 답변 5000
};

export type ModeResult = {
  problemId: string;
  status: "submitted" | "timeout" | "invalid";
  userValue: number | null;
  errorPercent: number | null;
  accuracy: number; // 0~100, 품질 감점 반영 후
  penalty: number;
  timeLeftRatio: number; // 0~1
  detail: Record<string, unknown>;
};

export type ModeProps = {
  problem: Problem;
  stageCfg: StageConfig;
  onFinish: (result: ModeResult) => void;
};

/** localStorage에 저장하는 사용자 기록 (Requirement.md 7.3) */
export type UserRecord = {
  maxStage: StageNumber;
  attempts: number;
  attemptsToMaxStage: number;
  bestScores: Partial<Record<StageNumber, number>>;
  maxStageAchievedAt: string | null;
  title: string | null;
};

export type StoreData = {
  users: Record<string, UserRecord>;
  recentNicknames: string[];
  settings: { sound: boolean };
};

/** 가상 도면 크기(mm). 화면 크기에 맞춰 축척만 바뀐다. */
export const WORLD = { width: 300, height: 170 } as const;
