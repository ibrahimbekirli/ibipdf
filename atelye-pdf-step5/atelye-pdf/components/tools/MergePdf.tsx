"use client";

import { useState } from "react";
import { GripVertical, Merge, Trash2, X } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import Dropzone from "../Dropzone";
import SortableGrid from "../SortableGrid";
import { downloadBlob, formatBytes, friendlyError, inspectPdf, readBytes, uid } from "@/lib/pdf";

type Item = { id: string; file: File; pages: number | null; thumb: string | null; error?: string };

export default function MergePdf() {
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const addFiles = async (files: File[]) => {
    setDone(false);
    const fresh: Item[] = files.map((file) => ({ id: uid(), file, pages: null, thumb: null }));
    setItems((p) => [...p, ...fresh]);
    for (const n of fresh) {
      try {
        const info = await inspectPdf(n.file);
        setItems((p) => p.map((i) => (i.id === n.id ? { ...i, pages: info.pages, thumb: info.thumb } : i)));
      } catch (e) {
        setItems((p) => p.map((i) => (i.id === n.id ? { ...i, error: friendlyError(e) } : i)));
      }
    }
  };

  const totalPages = items.reduce((s, i) => s + (i.pages ?? 0), 0);
  const hasError = items.some((i) => i.error);
  const loading = items.some((i) => i.pages === null && !i.error);
  const canMerge = items.length >= 2 && !hasError && !loading && !busy;

  const merge = async () => {
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      const out = await PDFDocument.create();
      for (const it of items) {
        const src = await PDFDocument.load(await readBytes(it.file));
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
      }
      downloadBlob(await out.save(), "merged.pdf", "application/pdf");
      setDone(true);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  if (items.length === 0) {
    return (
      <Dropzone
        accept=".pdf,application/pdf"
        multiple
        onFiles={addFiles}
        title="PDF fayllarını bura sürüklə"
        hint="İstədiyin qədər fayl seç, sonra sırasını dəyiş"
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="panel p-4">
        <SortableGrid
          items={items}
          onChange={setItems}
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
          renderItem={(it, idx, handle) => (
            <div className="border border-neutral-200 bg-surface">
              <div className="relative aspect-[3/4] bg-paper">
                {it.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.thumb} alt="" draggable={false} className="h-full w-full object-contain" />
                ) : (
                  <div className="grid h-full place-items-center text-[12px] text-neutral-400">
                    {it.error ? "Oxunmadı" : "Yüklənir"}
                  </div>
                )}
                <span className="num absolute left-0 top-0 bg-ink px-1.5 py-0.5 text-[11px] text-white">{idx + 1}</span>
                <button
                  type="button"
                  aria-label={`${it.file.name} faylını çıxar`}
                  onClick={() => { setItems((p) => p.filter((x) => x.id !== it.id)); setDone(false); }}
                  className="absolute right-1 top-1 grid h-6 w-6 place-items-center border border-neutral-200 bg-surface hover:border-accent hover:text-accent"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="flex items-center gap-1 border-t border-neutral-200 p-2">
                <button
                  type="button"
                  {...handle}
                  aria-label="Sürüklə və ya ox düymələri ilə sırasını dəyiş"
                  className="shrink-0 cursor-grab touch-none text-neutral-400 hover:text-ink"
                >
                  <GripVertical size={16} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium" title={it.file.name}>{it.file.name}</p>
                  <p className="num text-[11px] text-neutral-500">
                    {it.pages ?? "…"} səh., {formatBytes(it.file.size)}
                  </p>
                </div>
              </div>
              {it.error && <p className="border-t border-neutral-200 p-2 text-[11px] text-accent-dark">{it.error}</p>}
            </div>
          )}
        />
      </div>

      {error && <p className="alert" role="alert">{error}</p>}
      {done && <p className="success" role="status">merged.pdf endirildi.</p>}
      {items.length < 2 && <p className="text-[13px] text-neutral-600">Birləşdirmək üçün ən azı 2 PDF lazımdır.</p>}

      <div className="actionbar">
        <p className="num text-[13px] text-neutral-600">{items.length} fayl, {totalPages} səhifə</p>
        <div className="flex flex-wrap gap-2">
          <Dropzone accept=".pdf,application/pdf" multiple compact label="PDF əlavə et" onFiles={addFiles} />
          <button className="btn btn-ghost" onClick={() => { setItems([]); setDone(false); setError(null); }}>
            <Trash2 size={16} aria-hidden /> Hamısını təmizlə
          </button>
          <button className="btn btn-primary" disabled={!canMerge} onClick={merge}>
            <Merge size={16} aria-hidden /> {busy ? "Birləşdirilir..." : "Birləşdir və endir"}
          </button>
        </div>
      </div>
    </div>
  );
}
