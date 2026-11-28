"use client";

import { useEffect, useState } from "react";
import { RotateCcw, RotateCw } from "lucide-react";
import { PDFDocument, degrees } from "pdf-lib";
import Dropzone from "../Dropzone";
import FileBar from "../FileBar";
import { baseName, downloadBlob, friendlyError, readBytes } from "@/lib/pdf";
import { usePdfPages } from "@/lib/usePdfPages";

const mod = (d: number) => ((d % 360) + 360) % 360;

export default function RotatePdf() {
  const [file, setFile] = useState<File | null>(null);
  const pdf = usePdfPages(file, 220);
  const [rot, setRot] = useState<Record<number, number>>({}); // səhifə nömrəsi -> əlavə dərəcə
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => { setRot({}); setDone(false); setError(null); }, [file]);

  const total = pdf.pageCount;
  const changed = Object.values(rot).some((v) => mod(v) !== 0);

  const spin = (n: number, d: number) => { setRot((r) => ({ ...r, [n]: mod((r[n] ?? 0) + d) })); setDone(false); };
  const spinAll = (d: number) => {
    setRot((r) => {
      const next: Record<number, number> = {};
      for (let i = 1; i <= total; i++) next[i] = mod((r[i] ?? 0) + d);
      return next;
    });
    setDone(false);
  };

  const run = async () => {
    if (!file) return;
    setBusy(true); setError(null); setDone(false);
    try {
      const doc = await PDFDocument.load(await readBytes(file));
      doc.getPages().forEach((p, i) => {
        const add = rot[i + 1] ?? 0;
        if (add) p.setRotation(degrees(mod(p.getRotation().angle + add)));
      });
      downloadBlob(await doc.save(), `${baseName(file.name)}_rotated.pdf`, "application/pdf");
      setDone(true);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  if (!file) {
    return <Dropzone accept=".pdf,application/pdf" onFiles={(f) => setFile(f[0])} title="Döndərmək istədiyin PDF-i bura sürüklə" />;
  }

  return (
    <div className="space-y-4">
      <FileBar file={file} pages={total || undefined} onReplace={setFile} />
      {pdf.status === "error" && <p className="alert" role="alert">{pdf.error}</p>}

      {total > 0 && (
        <>
          <div className="panel flex flex-wrap items-center gap-2 p-4">
            <p className="mr-2 text-[13px] font-medium">Bütün səhifələr</p>
            <button className="btn btn-ghost" onClick={() => spinAll(-90)}><RotateCcw size={16} aria-hidden /> 90° sola</button>
            <button className="btn btn-ghost" onClick={() => spinAll(90)}><RotateCw size={16} aria-hidden /> 90° sağa</button>
            <button className="btn btn-ghost" onClick={() => spinAll(180)}>180°</button>
            <button className="btn btn-ghost" disabled={!changed} onClick={() => setRot({})}>Sıfırla</button>
          </div>

          <div className="panel p-4">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
              {pdf.thumbs.map((src, i) => {
                const n = i + 1;
                const a = rot[n] ?? 0;
                return (
                  <div key={n} className={`border bg-surface p-1.5 ${a ? "border-accent" : "border-neutral-200"}`}>
                    {/* Kvadrat qutu: döndərilmiş səhifə həmişə sığır */}
                    <div className="relative aspect-square overflow-hidden bg-paper">
                      {src ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={src} alt="" draggable={false}
                          className="h-full w-full object-contain transition-transform duration-200"
                          style={{ transform: `rotate(${a}deg)` }}
                        />
                      ) : (
                        <div className="absolute inset-0 animate-pulse bg-neutral-100" aria-hidden />
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between">
                      <button type="button" aria-label={`Səhifə ${n}: 90° sola`} onClick={() => spin(n, -90)} className="grid h-7 w-7 place-items-center border border-neutral-200 hover:border-ink">
                        <RotateCcw size={14} />
                      </button>
                      <span className={`num text-[12px] ${a ? "font-medium text-accent-dark" : "text-neutral-600"}`}>
                        {n}{a ? `, +${a}°` : ""}
                      </span>
                      <button type="button" aria-label={`Səhifə ${n}: 90° sağa`} onClick={() => spin(n, 90)} className="grid h-7 w-7 place-items-center border border-neutral-200 hover:border-ink">
                        <RotateCw size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {error && <p className="alert" role="alert">{error}</p>}
      {done && <p className="success" role="status">Döndərilmiş PDF endirildi.</p>}

      <div className="actionbar">
        <p className="num text-[13px] text-neutral-600">
          {Object.values(rot).filter((v) => mod(v) !== 0).length} / {total} səhifə dəyişib
        </p>
        <button className="btn btn-primary" disabled={busy || !changed} onClick={run}>
          <RotateCw size={16} aria-hidden /> {busy ? "Hazırlanır..." : "Tətbiq et və endir"}
        </button>
      </div>
    </div>
  );
}
