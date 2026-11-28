"use client";

import { useEffect, useState } from "react";
import { FileMinus, Trash2 } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import Dropzone from "../Dropzone";
import FileBar from "../FileBar";
import PageThumb from "../PageThumb";
import { baseName, downloadBlob, friendlyError, readBytes } from "@/lib/pdf";
import { usePdfPages } from "@/lib/usePdfPages";

export default function RemovePages() {
  const [file, setFile] = useState<File | null>(null);
  const pdf = usePdfPages(file);
  const [marked, setMarked] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => { setMarked(new Set()); setDone(false); setError(null); }, [file]);

  const toggle = (n: number) => {
    setDone(false);
    setMarked((prev) => {
      const s = new Set(prev);
      s.has(n) ? s.delete(n) : s.add(n);
      return s;
    });
  };

  const total = pdf.pageCount;
  const keep = total - marked.size;
  const canRun = !busy && marked.size > 0 && keep > 0;

  const run = async () => {
    if (!file) return;
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      const src = await PDFDocument.load(await readBytes(file));
      // Yeni sənədə yalnız qalan səhifələr köçürülür: silinən məzmun fayla düşmür
      const keepIdx = src.getPageIndices().filter((i) => !marked.has(i + 1));
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, keepIdx);
      pages.forEach((p) => out.addPage(p));
      downloadBlob(await out.save(), `${baseName(file.name)}_edited.pdf`, "application/pdf");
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
          <p className="text-[13px] text-neutral-600">Silmək istədiyin səhifələrə klik et. Yenidən klik etsən, seçim ləğv olunur.</p>
          <div className="panel p-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
              {pdf.thumbs.map((src, i) => {
                const n = i + 1;
                const on = marked.has(n);
                return (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={on}
                    aria-label={`Səhifə ${n}${on ? ", silinəcək" : ""}`}
                    onClick={() => toggle(n)}
                    className={`relative border bg-surface p-1.5 text-left transition-colors ${on ? "border-accent" : "border-neutral-200 hover:border-ink"}`}
                  >
                    <div className="relative">
                      <PageThumb src={src} dim={on} />
                      {on && (
                        <span className="absolute inset-0 grid place-items-center">
                          <span className="grid h-9 w-9 place-items-center bg-accent text-white"><Trash2 size={18} aria-hidden /></span>
                        </span>
                      )}
                    </div>
                    <p className={`num mt-1.5 text-[12px] ${on ? "font-medium text-accent-dark" : "text-neutral-600"}`}>{n}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {error && <p className="alert" role="alert">{error}</p>}
      {done && <p className="success" role="status">Yeni PDF endirildi.</p>}
      {total > 0 && marked.size === total && (
        <p className="alert" role="alert">Bütün səhifələri silmək olmaz. Ən azı birini saxla.</p>
      )}

      <div className="actionbar">
        <p className="num text-[13px] text-neutral-600">
          {marked.size} səhifə silinəcək, {Math.max(keep, 0)} qalacaq
        </p>
        <div className="flex gap-2">
          <button className="btn btn-ghost" disabled={marked.size === 0} onClick={() => setMarked(new Set())}>Seçimi təmizlə</button>
          <button className="btn btn-primary" disabled={!canRun} onClick={run}>
            <FileMinus size={16} aria-hidden /> {busy ? "Hazırlanır..." : "Sil və endir"}
          </button>
        </div>
      </div>
    </div>
  );
}
