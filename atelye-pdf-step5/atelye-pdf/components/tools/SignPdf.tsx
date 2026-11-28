"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, PenLine, Plus, Trash2, X } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import Dropzone from "../Dropzone";
import FileBar from "../FileBar";
import SignaturePad, { type Signature } from "../SignaturePad";
import { baseName, downloadBlob, friendlyError, readBytes, uid } from "@/lib/pdf";
import { drawImageVisual, pageGeom } from "@/lib/pdfplace";
import { usePdfPreview } from "@/lib/usePdfPages";

// x, y, w: görünən səhifənin hissəsi kimi (0-1), x/y yuxarı-sol küncdən
type Place = { id: string; page: number; x: number; y: number; w: number };
type Drag = { mode: "move" | "resize"; id: string; sx: number; sy: number; ox: number; oy: number; ow: number };

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

export default function SignPdf() {
  const [file, setFile] = useState<File | null>(null);
  const [page, setPage] = useState(1);
  const pv = usePdfPreview(file, page, 760);
  const [sig, setSig] = useState<Signature | null>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const boxRef = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);

  const hf = (w: number) => (sig ? (w * sig.ar) / pv.ratio : 0); // hündürlük hissəsi

  const add = () => {
    if (!sig) return;
    const w = 0.28;
    const p: Place = { id: uid(), page, x: 0.6, y: Math.max(0, 1 - hf(w) - 0.08), w };
    setPlaces((a) => [...a, p]);
    setSel(p.id);
    setDone(false);
  };

  const patch = (id: string, f: Partial<Place>) => setPlaces((a) => a.map((p) => (p.id === id ? { ...p, ...f } : p)));

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || !boxRef.current) return;
    const r = boxRef.current.getBoundingClientRect();
    const dx = (e.clientX - d.sx) / r.width, dy = (e.clientY - d.sy) / r.height;
    const cur = places.find((p) => p.id === d.id);
    if (!cur) return;
    if (d.mode === "move") {
      patch(d.id, { x: clamp(d.ox + dx, 0, 1 - cur.w), y: clamp(d.oy + dy, 0, 1 - hf(cur.w)) });
    } else {
      const maxW = Math.min(1 - cur.x, ((1 - cur.y) * pv.ratio) / (sig?.ar || 1));
      patch(d.id, { w: clamp(d.ow + dx, 0.05, maxW) });
    }
    setDone(false);
  };

  const start = (e: React.PointerEvent, mode: Drag["mode"], p: Place) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setSel(p.id);
    drag.current = { mode, id: p.id, sx: e.clientX, sy: e.clientY, ox: p.x, oy: p.y, ow: p.w };
  };

  const key = (e: React.KeyboardEvent, p: Place) => {
    const s = 0.01;
    const d = e.key === "ArrowLeft" ? [-s, 0] : e.key === "ArrowRight" ? [s, 0] : e.key === "ArrowUp" ? [0, -s] : e.key === "ArrowDown" ? [0, s] : null;
    if (e.key === "Delete" || e.key === "Backspace") { setPlaces((a) => a.filter((x) => x.id !== p.id)); return; }
    if (!d) return;
    e.preventDefault();
    patch(p.id, { x: clamp(p.x + d[0], 0, 1 - p.w), y: clamp(p.y + d[1], 0, 1 - hf(p.w)) });
  };

  const run = async () => {
    if (!file || !sig || !places.length) return;
    setBusy(true); setError(null); setDone(false);
    try {
      const doc = await PDFDocument.load(await readBytes(file));
      const img = await doc.embedPng(new Uint8Array(await sig.blob.arrayBuffer()));
      const pages = doc.getPages();
      for (const p of places) {
        const pg = pages[p.page - 1];
        if (!pg) continue;
        const g = pageGeom(pg);
        const w = p.w * g.vw, h = w * sig.ar;
        const cx = p.x * g.vw + w / 2;
        const cy = g.vh - p.y * g.vh - h / 2;
        drawImageVisual(pg, img, cx, cy, w, h, 0, 1);
      }
      downloadBlob(await doc.save(), `${baseName(file.name)}_signed.pdf`, "application/pdf");
      setDone(true);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  if (!file) {
    return <Dropzone accept=".pdf,application/pdf" onFiles={(f) => setFile(f[0])} title="İmzalamaq istədiyin PDF-i bura sürüklə" />;
  }

  const total = pv.numPages;
  const here = places.filter((p) => p.page === page);

  return (
    <div className="space-y-4">
      <FileBar file={file} pages={total || undefined} onReplace={(f) => { setFile(f); setPage(1); setPlaces([]); setSel(null); setDone(false); }} />
      {pv.error && <p className="alert" role="alert">{pv.error}</p>}

      <div className="panel p-4">
        <p className="mb-3 text-[13px] font-medium">{sig ? "İmzan" : "1. İmzanı çək"}</p>
        {!sig ? (
          <SignaturePad onUse={(s) => { setSig(s); setDone(false); }} />
        ) : (
          <div className="flex flex-wrap items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={sig.url} alt="İmzan" className="h-16 max-w-[220px] border border-neutral-200 bg-surface object-contain p-1" />
            <button className="btn btn-ghost" onClick={() => { setSig(null); setPlaces([]); setSel(null); }}>Yenidən çək</button>
            <button className="btn btn-primary" disabled={!total} onClick={add}><Plus size={16} aria-hidden /> İmzanı {page}-ci səhifəyə əlavə et</button>
          </div>
        )}
      </div>

      {sig && total > 0 && (
        <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
          <div className="panel p-4">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[13px] text-neutral-600">İmzanı sürüklə, küncündən böyüt və ya kiçilt.</p>
              <div className="flex items-center gap-1">
                <button className="btn btn-ghost h-8 px-2" aria-label="Əvvəlki səhifə" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}><ChevronLeft size={16} /></button>
                <span className="num w-16 text-center text-[12px]">{page} / {total}</span>
                <button className="btn btn-ghost h-8 px-2" aria-label="Növbəti səhifə" disabled={page >= total} onClick={() => setPage((p) => p + 1)}><ChevronRight size={16} /></button>
              </div>
            </div>

            <div
              ref={boxRef}
              className="relative mx-auto w-full max-w-[640px] select-none overflow-hidden border border-neutral-200 bg-paper"
              style={{ aspectRatio: `1 / ${pv.ratio}` }}
              onPointerMove={onMove}
              onPointerUp={() => (drag.current = null)}
              onPointerCancel={() => (drag.current = null)}
              onPointerDown={() => setSel(null)}
            >
              {pv.src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={pv.src} alt={`Səhifə ${page}`} draggable={false} className="absolute inset-0 h-full w-full" />
              ) : (
                <div className="absolute inset-0 animate-pulse bg-neutral-100" aria-hidden />
              )}

              {here.map((p) => {
                const on = sel === p.id;
                return (
                  <div
                    key={p.id}
                    tabIndex={0}
                    role="group"
                    aria-label="İmza yerləşməsi. Ox düymələri ilə yerini dəyiş, Delete ilə sil."
                    onPointerDown={(e) => start(e, "move", p)}
                    onKeyDown={(e) => key(e, p)}
                    onFocus={() => setSel(p.id)}
                    className={`absolute cursor-move touch-none border ${on ? "border-accent" : "border-transparent hover:border-neutral-400"}`}
                    style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%`, width: `${p.w * 100}%`, height: `${hf(p.w) * 100}%` }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={sig.url} alt="" draggable={false} className="pointer-events-none h-full w-full" />
                    {on && (
                      <>
                        <button
                          type="button" aria-label="İmzanı sil"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={() => { setPlaces((a) => a.filter((x) => x.id !== p.id)); setSel(null); }}
                          className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center border border-accent bg-surface text-accent"
                        >
                          <X size={12} />
                        </button>
                        <span
                          aria-hidden
                          onPointerDown={(e) => start(e, "resize", p)}
                          className="absolute -bottom-1.5 -right-1.5 h-3 w-3 cursor-nwse-resize touch-none border border-accent bg-surface"
                        />
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="panel p-4">
            <p className="mb-2 text-[13px] font-medium">Əlavə olunan imzalar</p>
            {places.length === 0 ? (
              <p className="text-[13px] text-neutral-500">Hələ imza yoxdur. “İmzanı əlavə et” düyməsinə bas.</p>
            ) : (
              <ul className="divide-y divide-neutral-100">
                {places.map((p, i) => (
                  <li key={p.id} className="flex items-center justify-between py-2">
                    <button className={`num text-left text-[13px] ${sel === p.id ? "font-medium text-accent-dark" : "text-neutral-700"}`} onClick={() => { setPage(p.page); setSel(p.id); }}>
                      İmza {i + 1}, səh. {p.page}
                    </button>
                    <button aria-label={`İmza ${i + 1} sil`} className="grid h-7 w-7 place-items-center text-neutral-500 hover:text-accent" onClick={() => { setPlaces((a) => a.filter((x) => x.id !== p.id)); setSel(null); }}>
                      <Trash2 size={15} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {error && <p className="alert" role="alert">{error}</p>}
      {done && <p className="success" role="status">İmzalanmış PDF endirildi.</p>}

      <div className="actionbar">
        <p className="num text-[13px] text-neutral-600">{places.length} imza</p>
        <button className="btn btn-primary" disabled={busy || !sig || !places.length} onClick={run}>
          <PenLine size={16} aria-hidden /> {busy ? "Hazırlanır..." : "İmzala və endir"}
        </button>
      </div>
    </div>
  );
}
