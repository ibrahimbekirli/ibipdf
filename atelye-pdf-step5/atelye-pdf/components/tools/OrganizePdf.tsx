"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, GripVertical, LayoutGrid, RotateCcw, ArrowDownUp } from "lucide-react";
import { arrayMove } from "@dnd-kit/sortable";
import { PDFDocument } from "pdf-lib";
import Dropzone from "../Dropzone";
import FileBar from "../FileBar";
import PageThumb from "../PageThumb";
import SortableGrid from "../SortableGrid";
import { baseName, downloadBlob, friendlyError, readBytes } from "@/lib/pdf";
import { usePdfPages } from "@/lib/usePdfPages";

export default function OrganizePdf() {
  const [file, setFile] = useState<File | null>(null);
  const pdf = usePdfPages(file);
  const [order, setOrder] = useState<number[]>([]); // orijinal səhifə nömrələri, yeni sıra ilə
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const total = pdf.pageCount;

  useEffect(() => {
    setOrder(Array.from({ length: total }, (_, i) => i + 1));
    setDone(false); setError(null);
  }, [file, total]);

  const items = useMemo(() => order.map((n) => ({ id: `p${n}`, n })), [order]);
  const changed = order.some((n, i) => n !== i + 1);

  const move = (idx: number, to: number) => {
    if (to < 0 || to >= order.length) return;
    setOrder((o) => arrayMove(o, idx, to));
    setDone(false);
  };

  const run = async () => {
    if (!file) return;
    setBusy(true); setError(null); setDone(false);
    try {
      const src = await PDFDocument.load(await readBytes(file));
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, order.map((n) => n - 1));
      pages.forEach((p) => out.addPage(p));
      downloadBlob(await out.save(), `${baseName(file.name)}_organized.pdf`, "application/pdf");
      setDone(true);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  if (!file) {
    return <Dropzone accept=".pdf,application/pdf" onFiles={(f) => setFile(f[0])} title="PDF faylını bura sürüklə" />;
  }

  return (
    <div className="space-y-4">
      <FileBar file={file} pages={total || undefined} onReplace={setFile} />
      {pdf.status === "error" && <p className="alert" role="alert">{pdf.error}</p>}

      {total > 0 && (
        <>
          <p className="text-[13px] text-neutral-600">
            Səhifəni tutub sürüklə və ya altındakı oxlardan istifadə et. Klaviaturada tutacağa fokuslanıb Space, sonra ox düymələri işləyir.
          </p>
          <div className="panel p-4">
            <SortableGrid
              items={items}
              onChange={(next) => { setOrder(next.map((i) => i.n)); setDone(false); }}
              className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6"
              renderItem={(it, idx, handle) => (
                <div className="border border-neutral-200 bg-surface p-1.5">
                  <div className="relative">
                    <PageThumb src={pdf.thumbs[it.n - 1] ?? null} />
                    <span className="num absolute left-0 top-0 bg-ink px-1.5 py-0.5 text-[11px] text-white">{idx + 1}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between">
                    <button type="button" {...handle} aria-label={`Səhifə ${it.n}: yerini dəyiş`} className="cursor-grab touch-none text-neutral-400 hover:text-ink">
                      <GripVertical size={16} />
                    </button>
                    <span className={`num text-[11px] ${it.n !== idx + 1 ? "font-medium text-accent-dark" : "text-neutral-500"}`}>səh. {it.n}</span>
                    <span className="flex">
                      <button type="button" aria-label="Sola apar" disabled={idx === 0} onClick={() => move(idx, idx - 1)} className="grid h-6 w-6 place-items-center text-neutral-500 hover:text-ink disabled:opacity-30">
                        <ArrowLeft size={14} />
                      </button>
                      <button type="button" aria-label="Sağa apar" disabled={idx === order.length - 1} onClick={() => move(idx, idx + 1)} className="grid h-6 w-6 place-items-center text-neutral-500 hover:text-ink disabled:opacity-30">
                        <ArrowRight size={14} />
                      </button>
                    </span>
                  </div>
                </div>
              )}
            />
          </div>
        </>
      )}

      {error && <p className="alert" role="alert">{error}</p>}
      {done && <p className="success" role="status">Yeni sıralı PDF endirildi.</p>}

      <div className="actionbar">
        <p className="num text-[13px] text-neutral-600">{total} səhifə{changed ? ", sıra dəyişib" : ""}</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-ghost" disabled={total < 2} onClick={() => { setOrder((o) => [...o].reverse()); setDone(false); }}>
            <ArrowDownUp size={16} aria-hidden /> Tərsinə çevir
          </button>
          <button className="btn btn-ghost" disabled={!changed} onClick={() => setOrder(Array.from({ length: total }, (_, i) => i + 1))}>
            <RotateCcw size={16} aria-hidden /> İlkin sıra
          </button>
          <button className="btn btn-primary" disabled={busy || !changed} onClick={run}>
            <LayoutGrid size={16} aria-hidden /> {busy ? "Hazırlanır..." : "Yadda saxla və endir"}
          </button>
        </div>
      </div>
    </div>
  );
}
