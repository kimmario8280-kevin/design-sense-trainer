import { getStage, type StageNumber } from "@/lib/game/types";
import { cn } from "@/lib/utils";

// 직급 배지는 색으로 구분한다 (Requirement.md 8장). 직급별 고유색이라 semantic token 대신 직접 지정한다.
const COLORS: Record<StageNumber, string> = {
  1: "bg-slate-400/20 text-slate-200 ring-slate-300/40",
  2: "bg-emerald-400/20 text-emerald-200 ring-emerald-300/40",
  3: "bg-sky-400/20 text-sky-200 ring-sky-300/40",
  4: "bg-violet-400/20 text-violet-200 ring-violet-300/40",
  5: "bg-amber-400/20 text-amber-200 ring-amber-300/50",
};

export function RankBadge({ stage, className }: { stage: StageNumber; className?: string }) {
  return (
    <span
      data-testid="rank-badge"
      className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset", COLORS[stage], className)}
    >
      {getStage(stage).title}
    </span>
  );
}
