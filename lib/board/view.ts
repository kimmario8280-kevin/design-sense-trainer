import { WORLD, type Point } from "@/lib/game/types";

export type LineStyle = { color: string; width?: number; dash?: number[] };

/** CAD 도면 느낌의 캔버스 색 (CSS 토큰은 캔버스에서 직접 쓸 수 없어 상수로 둔다). */
export const COLORS = {
  background: "#0a1a24",
  gridMinor: "rgba(45, 212, 191, 0.10)",
  gridMajor: "rgba(45, 212, 191, 0.26)",
  line: "#2dd4bf",
  answer: "#fbbf24",
  user: "#7dd3fc",
  text: "#cbd5e1",
} as const;

export type GridLevel = "full" | "major" | "none";

export type View = ReturnType<typeof createView>;

/**
 * 캔버스를 가상 도면(mm) 좌표계로 감싼다. 캔버스의 CSS 크기에 맞춰 축척을 정하고,
 * 크기가 바뀌면(ResizeObserver) onResize로 다시 그리게 한다.
 * px 변환은 이 모듈만 한다.
 */
export function createView(canvas: HTMLCanvasElement, onResize?: () => void) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas를 쓸 수 없습니다.");
  let scale = 2; // CSS px per mm

  function fit() {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (w === 0 || h === 0) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    scale = Math.min(w / WORLD.width, h / WORLD.height);
  }

  const observer = new ResizeObserver(() => {
    fit();
    onResize?.();
  });
  observer.observe(canvas);
  fit();

  const toPx = (mm: number) => mm / scale;

  function stroke(style: LineStyle) {
    ctx!.strokeStyle = style.color;
    ctx!.lineWidth = toPx(style.width ?? 2);
    ctx!.setLineDash((style.dash ?? []).map(toPx));
    ctx!.lineCap = "round";
    ctx!.lineJoin = "round";
    ctx!.stroke();
    ctx!.setLineDash([]);
  }

  const view = {
    get scale() {
      return scale;
    },
    dispose() {
      observer.disconnect();
    },
    pxToMm(p: Point): Point {
      return { x: p.x / scale, y: p.y / scale };
    },
    mmToPx(p: Point): Point {
      return { x: p.x * scale, y: p.y * scale };
    },
    clear() {
      const dpr = window.devicePixelRatio || 1;
      ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
      ctx.fillStyle = COLORS.background;
      ctx.fillRect(0, 0, canvas.width / (dpr * scale), canvas.height / (dpr * scale));
    },
    /** 주 격자 10mm, 보조 격자 2mm */
    drawGrid(level: GridLevel) {
      if (level === "none") return;
      const lines = (step: number, color: string) => {
        ctx.beginPath();
        for (let x = 0; x <= WORLD.width; x += step) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, WORLD.height);
        }
        for (let y = 0; y <= WORLD.height; y += step) {
          ctx.moveTo(0, y);
          ctx.lineTo(WORLD.width, y);
        }
        stroke({ color, width: 1 });
      };
      if (level === "full") lines(2, COLORS.gridMinor);
      lines(10, COLORS.gridMajor);
    },
    drawLine(a: Point, b: Point, style: LineStyle) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      stroke(style);
    },
    drawPolyline(points: Point[], style: LineStyle) {
      if (points.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      stroke(style);
    },
    drawDot(p: Point, color: string, radiusPx = 4) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, toPx(radiusPx), 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    },
    drawText(text: string, p: Point, color: string = COLORS.text, sizePx = 14) {
      ctx.fillStyle = color;
      ctx.font = `${toPx(sizePx)}px ui-monospace, Menlo, Consolas, monospace`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, p.x, p.y);
    },
    /** 치수선: 선에서 offset(mm)만큼 띄워 양끝 보조선과 화살표 눈금, 가운데 치수 문자를 그린다. */
    drawDimension(a: Point, b: Point, label: string, color: string = COLORS.text, offset = 9) {
      const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const nx = -(b.y - a.y) / len;
      const ny = (b.x - a.x) / len;
      const a2 = { x: a.x + nx * offset, y: a.y + ny * offset };
      const b2 = { x: b.x + nx * offset, y: b.y + ny * offset };
      const ext = offset + 2;
      const style = { color, width: 1 };
      view.drawLine({ x: a.x + nx * 2, y: a.y + ny * 2 }, { x: a.x + nx * ext, y: a.y + ny * ext }, style);
      view.drawLine({ x: b.x + nx * 2, y: b.y + ny * 2 }, { x: b.x + nx * ext, y: b.y + ny * ext }, style);
      view.drawLine(a2, b2, style);
      const ux = (b.x - a.x) / len;
      const uy = (b.y - a.y) / len;
      for (const [p, dir] of [[a2, 1], [b2, -1]] as const) {
        const tip = { x: p.x + ux * dir * 3, y: p.y + uy * dir * 3 };
        view.drawLine(p, { x: tip.x + nx * 1.2, y: tip.y + ny * 1.2 }, style);
        view.drawLine(p, { x: tip.x - nx * 1.2, y: tip.y - ny * 1.2 }, style);
      }
      view.drawText(label, { x: (a2.x + b2.x) / 2 + nx * 5, y: (a2.y + b2.y) / 2 + ny * 5 }, color);
    },
  };
  return view;
}
