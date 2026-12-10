/** 점 (mm). 이 앱의 모든 좌표와 길이는 가상 도면 mm 단위이고, y는 아래로 증가한다. */
export type Point = { x: number; y: number };

export type StageNumber = 1 | 2 | 3 | 4 | 5;

export type StageConfig = {
  stage: StageNumber;
  title: "인턴" | "사원" | "대리" | "과장" | "수석 엔지니어";
  fullTol: number; // 만점 허용 오차(%)
  zeroTol: number; // 0점 오차(%)
  passScore: number;
};

/** Requirement.md 5.3 스테이지 표 */
export const STAGES: readonly StageConfig[] = [
  { stage: 1, title: "인턴", fullTol: 3, zeroTol: 30, passScore: 600 },
  { stage: 2, title: "사원", fullTol: 2, zeroTol: 25, passScore: 650 },
  { stage: 3, title: "대리", fullTol: 1.5, zeroTol: 20, passScore: 700 },
  { stage: 4, title: "과장", fullTol: 1, zeroTol: 15, passScore: 750 },
  { stage: 5, title: "수석 엔지니어", fullTol: 0.5, zeroTol: 10, passScore: 800 },
];

export const MAX_STAGE: StageNumber = 5;
export const MASTER_TITLE = "설계 마스터";

export function getStage(stage: number): StageConfig {
  const cfg = STAGES[stage - 1];
  if (!cfg) throw new RangeError(`unknown stage: ${stage}`);
  return cfg;
}

/** 길이와 원 지름 문제를 출제한다(각도는 범위 밖). */
export type Problem = {
  id: string;
  mode: "draw" | "estimate";
  type: "length" | "circle";
  target: number; // 목표값 (mm)
  unit: "mm";
  prompt: string;
  /** 이 문제를 그리는 도면 크기(mm). 화면 보정 중이면 창에 실제 크기로 들어가는 만큼으로 줄어든다. */
  world: World;
  geometry: {
    /** 눈대중 길이는 왼쪽 블록의 오른쪽 면 중심(거리의 기준점), 눈대중 원은 원의 중심 */
    origin: Point;
    baseAngle: number; // 눈대중은 항상 0(가로 방향)
    blockSize?: number; // 눈대중 원을 감싸는 정사각 블록의 한 변(mm)
  };
  /** 눈대중 슬라이더의 무작위 시작값. 그리기에서는 0. */
  sliderStart: number;
  /** 눈대중 슬라이더의 최댓값. 그리기에서는 0. */
  sliderMax: number;
  timeLimitMs: number; // 그리기 10000, 눈대중 10000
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
  /** true면 타이머가 멈추고 입력을 받지 않는다(일시정지). */
  paused?: boolean;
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
export type World = { width: number; height: number };
export const WORLD: World = { width: 300, height: 170 };
