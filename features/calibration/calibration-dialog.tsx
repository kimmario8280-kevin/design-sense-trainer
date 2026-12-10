"use client";

import { MinusIcon, PlusIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import {
  clearCalibration,
  DEFAULT_PX_PER_MM,
  pxPerMmFromRuler,
  RULER_MM,
  RULER_PX_MAX,
  RULER_PX_MIN,
  saveCalibration,
} from "@/lib/board/calibration";
import { useCalibration } from "@/lib/board/use-calibration";

const TICKS = Array.from({ length: RULER_MM / 10 + 1 }, (_, i) => i);

/** 막대 길이가 자의 100mm와 같아질 때까지 슬라이더로 맞춘다. */
function CalibrationBody({ onClose }: { onClose: () => void }) {
  const { status, pxPerMm } = useCalibration();
  const [lengthPx, setLengthPx] = useState(Math.round((pxPerMm ?? DEFAULT_PX_PER_MM) * RULER_MM));
  const change = (next: number) => setLengthPx(Math.min(RULER_PX_MAX, Math.max(RULER_PX_MIN, Math.round(next))));

  return (
    <>
      <DialogHeader>
        <DialogTitle>화면 보정</DialogTitle>
        <DialogDescription>
          자를 화면에 대고, 아래 막대가 자의 100mm(10cm)와 같아지도록 슬라이더를 움직이세요. 맞추면 도면이 실제 크기로 그려집니다.
        </DialogDescription>
      </DialogHeader>

      {status === "stale" && (
        <p role="status" className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
          브라우저 배율이나 화면이 바뀌어 이전 보정이 해제되었습니다. 다시 맞춰 주세요.
        </p>
      )}

      <div className="overflow-x-auto py-2">
        <div data-testid="calibration-ruler" className="relative h-14 rounded-sm border border-primary bg-primary/10" style={{ width: lengthPx }}>
          {TICKS.map((i) => (
            <span
              key={i}
              className="absolute top-0 h-3 w-px bg-primary"
              style={{ left: `${(i / (TICKS.length - 1)) * 100}%`, height: i % 5 === 0 ? 20 : 12 }}
            />
          ))}
          <span className="absolute bottom-1 left-1 font-mono text-xs text-primary">0</span>
          <span className="absolute right-1 bottom-1 font-mono text-xs text-primary">{RULER_MM} mm</span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" aria-label="1px 줄이기" onClick={() => change(lengthPx - 1)}>
          <MinusIcon />
        </Button>
        <Slider
          aria-label="막대 길이"
          min={RULER_PX_MIN}
          max={RULER_PX_MAX}
          step={1}
          largeStep={10}
          value={[lengthPx]}
          onValueChange={(v) => change(Array.isArray(v) ? v[0] : v)}
        />
        <Button variant="outline" size="icon" aria-label="1px 늘리기" onClick={() => change(lengthPx + 1)}>
          <PlusIcon />
        </Button>
      </div>
      <p data-testid="calibration-value" className="font-mono text-sm text-muted-foreground">
        1 mm = {pxPerMmFromRuler(lengthPx).toFixed(2)} px
      </p>
      <p className="text-xs text-muted-foreground">브라우저 확대·축소를 바꾸거나 다른 모니터로 옮기면 다시 맞춰야 합니다.</p>

      <DialogFooter>
        {status === "active" && (
          <Button
            variant="outline"
            onClick={() => {
              clearCalibration();
              onClose();
            }}
          >
            보정 해제
          </Button>
        )}
        <Button variant="ghost" onClick={onClose}>
          취소
        </Button>
        <Button
          onClick={() => {
            saveCalibration(pxPerMmFromRuler(lengthPx));
            onClose();
          }}
        >
          적용
        </Button>
      </DialogFooter>
    </>
  );
}

export function CalibrationDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <CalibrationBody onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
