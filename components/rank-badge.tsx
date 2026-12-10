import { getStage, type StageNumber } from "@/lib/game/types";
import { cn } from "@/lib/utils";

// 직급 배지는 색으로 구분한다 (Requirement.md 8장). 직급별 고유색이라 semantic token 대신 직접 지정한다.
const COLORS: Record<StageNumber, string> = {
  1: "bg-slate-200 text-slate-700 ring-slate-400/50",
  2: "bg-emerald-100 text-emerald-800 ring-emerald-500/40",
  3: "bg-sky-100 text-sky-800 ring-sky-500/40",
  4: "bg-violet-100 text-violet-800 ring-violet-500/40",
  5: "bg-amber-100 text-amber-800 ring-amber-500/50",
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
