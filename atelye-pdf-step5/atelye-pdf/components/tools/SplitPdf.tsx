"use client";

import { useMemo, useState } from "react";
import { Split } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
import Dropzone from "../Dropzone";
import FileBar from "../FileBar";
import { baseName, downloadBlob, friendlyError, parseRangeGroups, readBytes } from "@/lib/pdf";
import { usePdfInfo } from "@/lib/usePdfPages";

type Mode = "ranges" | "each";

const label = (g: number[]) => (g.length === 1 ? `${g[0]}` : `${g[0]}-${g[g.length - 1]}`);

export default function SplitPdf() {
  const [file, setFile] = useState<File | null>(null);
  const info = usePdfInfo(file);
  const [mode, setMode] = useState<Mode>("ranges");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const n = info.pageCount;

  const parsed = useMemo(() => {
    if (!n) return { groups: [] as number[][], error: null as string | null };
    if (mode === "each") return { groups: Array.from({ length: n }, (_, i) => [i + 1]), error: null };
    if (!text.trim()) return { groups: [], error: null };
    try {
      return { groups: parseRangeGroups(text, n), error: null };
    } catch (e) {
      return { groups: [], error: (e as Error).message };
    }
  }, [mode, text, n]);

  const replace = (f: File) => { setFile(f); setText(""); setDone(false); setError(null); };

  const run = async () => {
    if (!file || !parsed.groups.length) return;
    setBusy(true);
    setError(null);
    setDone(false);
    try {
      const src = await PDFDocument.load(await readBytes(file));
      const zip = new JSZip();
      const base = baseName(file.name);
      const pad = String(parsed.groups.length).length;
      for (let i = 0; i < parsed.groups.length; i++) {
        const g = parsed.groups[i];
        const doc = await PDFDocument.create();
        const pages = await doc.copyPages(src, g.map((p) => p - 1));
        pages.forEach((p) => doc.addPage(p));
        zip.file(`${base}_${String(i + 1).padStart(pad, "0")}_s${label(g)}.pdf`, await doc.save());
      }
      const blob = await zip.generateAsync({ type: "blob" });
      downloadBlob(blob, `${base}_split.zip`, "application/zip");
      setDone(true);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  if (!file) {
    return <Dropzone accept=".pdf,application/pdf" onFiles={(f) => replace(f[0])} title="Bölmək istədiyin PDF-i bura sürüklə" />;
  }

  return (
    <div className="space-y-4">
      <FileBar file={file} pages={n || undefined} onReplace={replace} />
      {info.status === "error" && <p className="alert" role="alert">{info.error}</p>}

      {info.status === "ready" && (
        <div className="grid gap-4 md:grid-cols-[1fr_1.2fr]">
          <div className="panel space-y-4 p-4">
            <div role="radiogroup" aria-label="Bölmə üsulu" className="inline-flex border border-neutral-300">
              {([["ranges", "Aralıqlara görə"], ["each", "Hər səhifə ayrı"]] as [Mode, string][]).map(([v, l]) => (
                <button
                  key={v}
                  role="radio"
                  aria-checked={mode === v}
                  onClick={() => { setMode(v); setDone(false); }}
                  className={`h-9 px-3 text-[13px] font-medium transition-colors ${mode === v ? "bg-ink text-white" : "bg-surface text-neutral-700 hover:text-ink"}`}
                >
                  {l}
                </button>
              ))}
            </div>

            {mode === "ranges" ? (
              <div>
                <label htmlFor="ranges" className="mb-1.5 block text-[13px] font-medium">Səhifə aralıqları</label>
                <input
                  id="ranges"
                  className="field num"
                  value={text}
                  onChange={(e) => { setText(e.target.value); setDone(false); }}
                  placeholder="1-3, 5, 8-10"
                  autoComplete="off"
                  spellCheck={false}
                />
                <p className="mt-1.5 text-[12px] text-neutral-500">
                  Hər aralıq ayrı PDF olacaq. Sənəddə <span className="num">{n}</span> səhifə var.
                </p>
                {parsed.error && <p className="alert mt-3" role="alert">{parsed.error}</p>}
              </div>
            ) : (
              <p className="text-[13px] text-neutral-600">Hər səhifə ayrıca PDF faylı olacaq ({n} fayl).</p>
            )}
          </div>

          <div className="panel">
            <p className="border-b border-neutral-200 px-4 py-2.5 text-[13px] font-medium">
              Nəticə: <span className="num">{parsed.groups.length}</span> fayl ZIP içində
            </p>
            {parsed.groups.length === 0 ? (
              <p className="px-4 py-8 text-center text-[13px] text-neutral-500">Aralıq yazdıqca hissələr burada görünəcək.</p>
            ) : (
              <ul className="max-h-[260px] divide-y divide-neutral-100 overflow-auto">
                {parsed.groups.slice(0, 60).map((g, i) => (
                  <li key={i} className="num flex items-center justify-between px-4 py-2 text-[13px]">
                    <span className="text-neutral-500">Hissə {i + 1}</span>
                    <span>səh. {label(g)}</span>
                    <span className="text-neutral-500">{g.length} səhifə</span>
                  </li>
                ))}
                {parsed.groups.length > 60 && (
                  <li className="px-4 py-2 text-[12px] text-neutral-500">və daha {parsed.groups.length - 60} hissə</li>
                )}
              </ul>
            )}
          </div>
        </div>
      )}

      {error && <p className="alert" role="alert">{error}</p>}
      {done && <p className="success" role="status">ZIP endirildi.</p>}

      <div className="actionbar justify-end">
        <button className="btn btn-primary" disabled={busy || !parsed.groups.length} onClick={run}>
          <Split size={16} aria-hidden /> {busy ? "Bölünür..." : "Böl və ZIP endir"}
        </button>
      </div>
    </div>
  );
}
