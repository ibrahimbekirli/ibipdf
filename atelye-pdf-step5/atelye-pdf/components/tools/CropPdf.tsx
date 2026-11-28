"use client";

import { useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Crop } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import Dropzone from "../Dropzone";
import FileBar from "../FileBar";
import Segmented from "../Segmented";
import { baseName, downloadBlob, friendlyError, readBytes } from "@/lib/pdf";
import { pageGeom } from "@/lib/pdfplace";
import { usePdfPreview } from "@/lib/usePdfPages";

type Side = "l" | "r" | "t" | "b";
type Crop = Record<Side, number>; // faiz (0-100), səhifənin gözlə görünən kənarlarından
type Scope = "all" | "one";

const ZERO: Crop = { l: 0, r: 0, t: 0, b: 0 };
const MIN = 10; // kəsilmiş sahə ən azı 10% qalmalıdır
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
const round1 = (v: number) => Math.round(v * 10) / 10;

const HANDLES: { id: string; sides: Side[]; style: CSSProperties; cursor: string; label: string }[] = [
  { id: "nw", sides: ["l", "t"], style: { left: 0, top: 0 }, cursor: "nwse-resize", label: "yuxarı-sol künc" },
  { id: "n", sides: ["t"], style: { left: "50%", top: 0 }, cursor: "ns-resize", label: "yuxarı kənar" },
  { id: "ne", sides: ["r", "t"], style: { left: "100%", top: 0 }, cursor: "nesw-resize", label: "yuxarı-sağ künc" },
  { id: "e", sides: ["r"], style: { left: "100%", top: "50%" }, cursor: "ew-resize", label: "sağ kənar" },
  { id: "se", sides: ["r", "b"], style: { left: "100%", top: "100%" }, cursor: "nwse-resize", label: "aşağı-sağ künc" },
  { id: "s", sides: ["b"], style: { left: "50%", top: "100%" }, cursor: "ns-resize", label: "aşağı kənar" },
  { id: "sw", sides: ["l", "b"], style: { left: 0, top: "100%" }, cursor: "nesw-resize", label: "aşağı-sol künc" },
  { id: "w", sides: ["l"], style: { left: 0, top: "50%" }, cursor: "ew-resize", label: "sol kənar" },
];

export default function CropPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [page, setPage] = useState(1);
  const pv = usePdfPreview(file, page, 720);
  const [crop, setCrop] = useState<Crop>(ZERO);
  const [scope, setScope] = useState<Scope>("all");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const boxRef = useRef<HTMLDivElement>(null);
  const dragging = useRef<Side[] | null>(null);

  const changed = crop.l + crop.r + crop.t + crop.b > 0;

  const apply = (sides: Side[], fx: number, fy: number) =>
    setCrop((c) => {
      const n = { ...c };
      if (sides.includes("l")) n.l = round1(clamp(fx, 0, 100 - c.r - MIN));
      if (sides.includes("r")) n.r = round1(clamp(100 - fx, 0, 100 - c.l - MIN));
      if (sides.includes("t")) n.t = round1(clamp(fy, 0, 100 - c.b - MIN));
      if (sides.includes("b")) n.b = round1(clamp(100 - fy, 0, 100 - c.t - MIN));
      return n;
    });

  const onMove = (e: React.PointerEvent) => {
    if (!dragging.current || !boxRef.current) return;
    const r = boxRef.current.getBoundingClientRect();
    apply(dragging.current, ((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
    setDone(false);
  };

  const nudge = (sides: Side[], e: React.KeyboardEvent) => {
    const d = e.key === "ArrowLeft" ? [-1, 0] : e.key === "ArrowRight" ? [1, 0] : e.key === "ArrowUp" ? [0, -1] : e.key === "ArrowDown" ? [0, 1] : null;
    if (!d) return;
    e.preventDefault();
    setCrop((c) => {
      const n = { ...c };
      if (sides.includes("l")) n.l = round1(clamp(c.l + d[0], 0, 100 - c.r - MIN));
      if (sides.includes("r")) n.r = round1(clamp(c.r - d[0], 0, 100 - c.l - MIN));
      if (sides.includes("t")) n.t = round1(clamp(c.t + d[1], 0, 100 - c.b - MIN));
      if (sides.includes("b")) n.b = round1(clamp(c.b - d[1], 0, 100 - c.t - MIN));
      return n;
    });
    setDone(false);
  };

  const setField = (s: Side, raw: string) => {
    const v = Math.max(0, Math.min(90, Number(raw) || 0));
    setCrop((c) => {
      const n = { ...c, [s]: v };
      const opp: Side = s === "l" ? "r" : s === "r" ? "l" : s === "t" ? "b" : "t";
      if (n[s] + n[opp] > 100 - MIN) n[s] = 100 - MIN - n[opp];
      return n;
    });
    setDone(false);
  };

  const run = async () => {
    if (!file || !changed) return;
    setBusy(true); setError(null); setDone(false);
    try {
      const doc = await PDFDocument.load(await readBytes(file));
      doc.getPages().forEach((p, i) => {
        if (scope === "one" && i + 1 !== page) return;
        const g = pageGeom(p);
        // Görünən kənarlardakı kəsilmə miqdarı (pt)
        const ml = (crop.l / 100) * g.vw, mr = (crop.r / 100) * g.vw;
        const mt = (crop.t / 100) * g.vh, mb = (crop.b / 100) * g.vh;
        // Səhifə döndərilibsə, kənarları öz koordinatına uyğunlaşdır
        let left = ml, right = mr, top = mt, bottom = mb;
        if (g.r === 90) { bottom = ml; top = mr; left = mt; right = mb; }
        else if (g.r === 180) { right = ml; left = mr; bottom = mt; top = mb; }
        else if (g.r === 270) { top = ml; bottom = mr; right = mt; left = mb; }
        const x = g.box.x + left, y = g.box.y + bottom;
        const w = g.W - left - right, h = g.H - top - bottom;
        p.setCropBox(x, y, w, h);
        p.setMediaBox(x, y, w, h);
      });
      downloadBlob(await doc.save(), `${baseName(file.name)}_cropped.pdf`, "application/pdf");
      setDone(true);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  if (!file) {
    return <Dropzone accept=".pdf,application/pdf" onFiles={(f) => setFile(f[0])} title="Kəsmək istədiyin PDF-i bura sürüklə" />;
  }

  const total = pv.numPages;

  return (
    <div className="space-y-4">
      <FileBar file={file} pages={total || undefined} onReplace={(f) => { setFile(f); setPage(1); setCrop(ZERO); setDone(false); }} />
      {pv.error && <p className="alert" role="alert">{pv.error}</p>}

      {total > 0 && (
        <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
          <div className="panel p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[13px] text-neutral-600">Çərçivənin kənarlarını və ya künclərini sürüklə.</p>
              <div className="flex items-center gap-1">
                <button className="btn btn-ghost h-8 px-2" aria-label="Əvvəlki səhifə" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={16} /></button>
                <span className="num w-16 text-center text-[12px]">{page} / {total}</span>
                <button className="btn btn-ghost h-8 px-2" aria-label="Növbəti səhifə" disabled={page >= total} onClick={() => setPage((p) => p + 1)}><ChevronRight size={16} /></button>
              </div>
            </div>

            <div
              ref={boxRef}
              className="relative mx-auto w-full max-w-[560px] select-none border border-neutral-200 bg-paper"
              style={{ aspectRatio: `1 / ${pv.ratio}` }}
              onPointerMove={onMove}
              onPointerUp={() => (dragging.current = null)}
              onPointerCancel={() => (dragging.current = null)}
            >
              {pv.src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={pv.src} alt={`Səhifə ${page}`} draggable={false} className="absolute inset-0 h-full w-full" />
              ) : (
                <div className="absolute inset-0 animate-pulse bg-neutral-100" aria-hidden />
              )}

              {/* Kəsilən sahələrin tündləşməsi */}
              <div className="pointer-events-none absolute inset-x-0 top-0 bg-ink/50" style={{ height: `${crop.t}%` }} />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-ink/50" style={{ height: `${crop.b}%` }} />
              <div className="pointer-events-none absolute bg-ink/50" style={{ left: 0, width: `${crop.l}%`, top: `${crop.t}%`, bottom: `${crop.b}%` }} />
              <div className="pointer-events-none absolute bg-ink/50" style={{ right: 0, width: `${crop.r}%`, top: `${crop.t}%`, bottom: `${crop.b}%` }} />

              {/* Çərçivə və tutacaqlar */}
              <div className="pointer-events-none absolute border border-accent" style={{ left: `${crop.l}%`, right: `${crop.r}%`, top: `${crop.t}%`, bottom: `${crop.b}%` }}>
                {HANDLES.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    aria-label={`Kəsmə: ${h.label}`}
                    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); dragging.current = h.sides; }}
                    onKeyDown={(e) => nudge(h.sides, e)}
                    className="pointer-events-auto absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 touch-none border border-accent bg-surface"
                    style={{ ...h.style, cursor: h.cursor }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="panel space-y-4 p-4">
            <p className="text-[13px] font-medium">Kəsilən kənarlar (%)</p>
            <div className="grid grid-cols-2 gap-3">
              {([["t", "Yuxarı"], ["b", "Aşağı"], ["l", "Sol"], ["r", "Sağ"]] as [Side, string][]).map(([s, l]) => (
                <div key={s}>
                  <label htmlFor={`c-${s}`} className="mb-1 block text-[12px] text-neutral-600">{l}</label>
                  <input id={`c-${s}`} type="number" min={0} max={90} step={0.5} className="field num" value={crop[s]} onChange={(e) => setField(s, e.target.value)} />
                </div>
              ))}
            </div>
            <Segmented<Scope> label="Tətbiq et" value={scope} onChange={(v) => { setScope(v); setDone(false); }} options={[{ value: "all", label: "Bütün səhifələr" }, { value: "one", label: `Yalnız ${page}-ci` }]} />
            <button className="btn btn-ghost w-full" disabled={!changed} onClick={() => { setCrop(ZERO); setDone(false); }}>Sıfırla</button>
            <p className="text-[12px] leading-relaxed text-neutral-500">
              Kəsmə səhifənin görünən sahəsini daraldır. Kəsilən məzmun fayl daxilində qala bilər, ona görə həssas məlumatı gizlətmək üçün Redact PDF-dən istifadə et.
            </p>
          </div>
        </div>
      )}

      {error && <p className="alert" role="alert">{error}</p>}
      {done && <p className="success" role="status">Kəsilmiş PDF endirildi.</p>}

      <div className="actionbar justify-end">
        <button className="btn btn-primary" disabled={busy || !changed} onClick={run}>
          <Crop size={16} aria-hidden /> {busy ? "Hazırlanır..." : "Kəs və endir"}
        </button>
      </div>
    </div>
  );
}
