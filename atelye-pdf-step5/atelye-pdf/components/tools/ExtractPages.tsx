"use client";

import { useEffect, useState } from "react";
import { Check, FileOutput } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import Dropzone from "../Dropzone";
import FileBar from "../FileBar";
import PageThumb from "../PageThumb";
import { baseName, downloadBlob, friendlyError, parseRangeGroups, readBytes } from "@/lib/pdf";
import { usePdfPages } from "@/lib/usePdfPages";

export default function ExtractPages() {
  const [file, setFile] = useState<File | null>(null);
  const pdf = usePdfPages(file);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [rangeText, setRangeText] = useState("");
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    setPicked(new Set()); setRangeText(""); setRangeError(null); setDone(false); setError(null);
  }, [file]);

  const total = pdf.pageCount;

  const toggle = (n: number) => {
    setDone(false);
    setPicked((prev) => {
      const s = new Set(prev);
      s.has(n) ? s.delete(n) : s.add(n);
      return s;
    });
  };

  const applyRange = () => {
    try {
      const nums = parseRangeGroups(rangeText, total).flat();
      setPicked((prev) => new Set([...prev, ...nums]));
      setRangeError(null);
      setRangeText("");
      setDone(false);
    } catch (e) {
      setRangeError((e as Error).message);
    }
  };

  const run = async () => {
    if (!file || picked.size === 0) return;
    setBusy(true); setError(null); setDone(false);
    try {
      const src = await PDFDocument.load(await readBytes(file));
      const idx = [...picked].sort((a, b) => a - b).map((n) => n - 1);
      const out = await PDFDocument.create();
      const pages = await out.copyPages(src, idx);
      pages.forEach((p) => out.addPage(p));
      downloadBlob(await out.save(), `${baseName(file.name)}_extracted.pdf`, "application/pdf");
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
          <div className="panel flex flex-wrap items-end gap-3 p-4">
            <div className="min-w-[220px] flex-1">
              <label htmlFor="range" className="mb-1.5 block text-[13px] font-medium">Aralıqla seç</label>
              <input
                id="range"
                className="field num"
                value={rangeText}
                placeholder="1-3, 7, 10-12"
                spellCheck={false}
                autoComplete="off"
                onChange={(e) => setRangeText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && applyRange()}
              />
            </div>
            <button className="btn btn-ghost" disabled={!rangeText.trim()} onClick={applyRange}>Seçimə əlavə et</button>
            <button className="btn btn-ghost" onClick={() => setPicked(new Set(Array.from({ length: total }, (_, i) => i + 1)))}>Hamısını seç</button>
            <button className="btn btn-ghost" disabled={picked.size === 0} onClick={() => setPicked(new Set())}>Təmizlə</button>
            {rangeError && <p className="alert w-full" role="alert">{rangeError}</p>}
          </div>

          <div className="panel p-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
              {pdf.thumbs.map((src, i) => {
                const n = i + 1;
                const on = picked.has(n);
                return (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={on}
                    aria-label={`Səhifə ${n}${on ? ", seçilib" : ""}`}
                    onClick={() => toggle(n)}
                    className={`relative border bg-surface p-1.5 text-left transition-colors ${on ? "border-accent" : "border-neutral-200 hover:border-ink"}`}
                  >
                    <div className="relative">
                      <PageThumb src={src} />
                      {on && (
                        <span className="absolute right-1 top-1 grid h-6 w-6 place-items-center bg-accent text-white">
                          <Check size={15} strokeWidth={3} aria-hidden />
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

      <div className="actionbar">
        <p className="num text-[13px] text-neutral-600">{picked.size} / {total} səhifə seçilib</p>
        <button className="btn btn-primary" disabled={busy || picked.size === 0} onClick={run}>
          <FileOutput size={16} aria-hidden /> {busy ? "Hazırlanır..." : "Çıxar və endir"}
        </button>
      </div>
    </div>
  );
}
