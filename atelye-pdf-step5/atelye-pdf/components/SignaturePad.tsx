"use client";

import { useEffect, useRef, useState } from "react";

export type Signature = { url: string; blob: Blob; ar: number }; // ar = hündürlük / en

type Pt = { x: number; y: number };
const W = 1120, H = 360, LW = 5;
type Col = "#111111" | "#1E3A8A";

export default function SignaturePad({ onUse }: { onUse: (s: Signature) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const strokes = useRef<Pt[][]>([]);
  const drawing = useRef(false);
  const [color, setColor] = useState<Col>("#111111");
  const [hasInk, setHasInk] = useState(false);

  const paint = (ctx: CanvasRenderingContext2D, ox = 0, oy = 0, c: string = color) => {
    ctx.strokeStyle = c;
    ctx.fillStyle = c;
    ctx.lineWidth = LW;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const s of strokes.current) {
      if (s.length === 1) {
        ctx.beginPath();
        ctx.arc(s[0].x + ox, s[0].y + oy, LW / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(s[0].x + ox, s[0].y + oy);
      for (let i = 1; i < s.length - 1; i++) {
        const mx = (s[i].x + s[i + 1].x) / 2, my = (s[i].y + s[i + 1].y) / 2;
        ctx.quadraticCurveTo(s[i].x + ox, s[i].y + oy, mx + ox, my + oy);
      }
      const l = s[s.length - 1];
      ctx.lineTo(l.x + ox, l.y + oy);
      ctx.stroke();
    }
  };

  const redraw = () => {
    const c = ref.current!;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, W, H);
    paint(ctx);
  };

  useEffect(redraw, [color]); // eslint-disable-line react-hooks/exhaustive-deps

  const pt = (e: React.PointerEvent): Pt => {
    const r = ref.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  const down = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    strokes.current.push([pt(e)]);
    setHasInk(true);
    redraw();
  };
  const move = (e: React.PointerEvent) => {
    if (!drawing.current) return;
    strokes.current[strokes.current.length - 1].push(pt(e));
    redraw();
  };
  const up = () => { drawing.current = false; };

  const clear = () => { strokes.current = []; setHasInk(false); redraw(); };
  const undo = () => { strokes.current.pop(); setHasInk(strokes.current.length > 0); redraw(); };

  const use = async () => {
    const pts = strokes.current.flat();
    if (!pts.length) return;
    const pad = LW * 2;
    const minX = Math.min(...pts.map((p) => p.x)) - pad, maxX = Math.max(...pts.map((p) => p.x)) + pad;
    const minY = Math.min(...pts.map((p) => p.y)) - pad, maxY = Math.max(...pts.map((p) => p.y)) + pad;
    const w = Math.ceil(maxX - minX), h = Math.ceil(maxY - minY);
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    paint(c.getContext("2d")!, -minX, -minY);
    const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej()), "image/png"));
    onUse({ url: c.toDataURL("image/png"), blob, ar: h / w });
  };

  return (
    <div className="space-y-3">
      <div className="relative w-full max-w-[560px] border border-neutral-300 bg-surface">
        <canvas
          ref={ref} width={W} height={H}
          className="block aspect-[28/9] w-full cursor-crosshair touch-none"
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          aria-label="İmza sahəsi: barmağınla və ya siçanla çək"
        />
        <div className="pointer-events-none absolute inset-x-6 bottom-[26%] border-b border-neutral-300" />
        {!hasInk && <p className="pointer-events-none absolute inset-0 grid place-items-center text-[14px] text-neutral-400">İmzanı bura çək</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div role="radiogroup" aria-label="Mürəkkəb rəngi" className="inline-flex border border-neutral-300">
          {([["#111111", "Qara"], ["#1E3A8A", "Tünd mavi"]] as [Col, string][]).map(([v, l]) => (
            <button key={v} type="button" role="radio" aria-checked={color === v} onClick={() => setColor(v)}
              className={`h-10 px-3 text-[13px] font-medium ${color === v ? "bg-ink text-white" : "bg-surface text-neutral-700 hover:text-ink"}`}>{l}</button>
          ))}
        </div>
        <button className="btn btn-ghost" disabled={!hasInk} onClick={undo}>Geri al</button>
        <button className="btn btn-ghost" disabled={!hasInk} onClick={clear}>Təmizlə</button>
        <button className="btn btn-primary" disabled={!hasInk} onClick={use}>İmzanı istifadə et</button>
      </div>
    </div>
  );
}
