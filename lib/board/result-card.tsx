import { feedbackFor } from "@/lib/game/feedback";
import type { ModeResult } from "@/lib/game/types";
import { cn } from "@/lib/utils";

/** 문제 결과 오버레이(1.5초): 오차에 따른 반응 한마디와 목표값 / 사용자값 / 오차 / 점수 */
export function ResultCard({ target, result, className }: { target: number; result: ModeResult; className?: string }) {
  const feedback = feedbackFor(result);
  return (
    <div
      role="status"
      data-testid="problem-result"
      className={cn(
        "absolute top-3 left-3 flex flex-col gap-1 rounded-md border border-primary/40 bg-background/85 px-4 py-3 font-mono text-sm backdrop-blur",
        className,
      )}
    >
      <p
        data-testid="problem-feedback"
        data-tier={feedback.tier}
        className={cn("flex items-center gap-2 text-lg font-bold", feedback.tier === "perfect" && "text-xl tracking-wide text-amber-600")}
      >
        <span aria-hidden className="text-3xl leading-none">
          {feedback.emoji}
        </span>
        {feedback.message}
      </p>
      <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5">
        <dt className="text-muted-foreground">목표값</dt>
        <dd>{target} mm</dd>
        <dt className="text-muted-foreground">내 답</dt>
        <dd>{result.userValue === null ? "답 없음" : `${result.userValue.toFixed(1)} mm`}</dd>
        <dt className="text-muted-foreground">오차</dt>
        <dd>{result.errorPercent === null ? "-" : `${result.errorPercent.toFixed(1)}%`}</dd>
        <dt className="text-muted-foreground">점수</dt>
        <dd className="font-bold text-primary">
          {result.accuracy}점{result.penalty > 0 && <span className="ml-1 text-xs text-destructive">(직선도 −{Math.round(result.penalty)})</span>}
        </dd>
      </dl>
    </div>
  );
}
