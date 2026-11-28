"use client";

import { useMemo, useState } from "react";
import { Images } from "lucide-react";
import JSZip from "jszip";
import Dropzone from "../Dropzone";
import FileBar from "../FileBar";
import Segmented from "../Segmented";
import { baseName, downloadBlob, getPdfjs, parseRangeGroups, readBytes, renderPageToBlob } from "@/lib/pdf";
import { usePdfInfo } from "@/lib/usePdfPages";

type Fmt = "jpg" | "png";
type Dpi = "72" | "150" | "300";

export default function PdfToImage() {
  const [file, setFile] = useState<File | null>(null);
  const info = usePdfInfo(file);
  const [fmt, setFmt] = useState<Fmt>("jpg");
  const [dpi, setDpi] = useState<Dpi>("150");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const n = info.pageCount;

  const sel = useMemo(() => {
    if (!n) return { pages: [] as number[], error: null as string | null };
    if (!text.trim()) return { pages: Array.from({ length: n }, (_, i) => i + 1), error: null };
    try {
      const pages = [...new Set(parseRangeGroups(text, n).flat())].sort((a, b) => a - b);
      return { pages, error: null };
    } catch (e) {
      return { pages: [], error: (e as Error).message };
    }
  }, [text, n]);

  const replace = (f: File) => { setFile(f); setText(""); setDone(null); setError(null); setProgress(0); };

  const run = async () => {
    if (!file || !sel.pages.length) return;
    setBusy(true); setError(null); setDone(null); setProgress(0);
    let doc: any;
    try {
      const pdfjs = await getPdfjs();
      doc = await pdfjs.getDocument({ data: await readBytes(file) }).promise;
      const mime = fmt === "png" ? "image/png" : "image/jpeg";
      const base = baseName(file.name);
      const pad = String(n).length;
      const out: { name: string; blob: Blob }[] = [];
      for (let i = 0; i < sel.pages.length; i++) {
        const p = sel.pages[i];
        const blob = await renderPageToBlob(doc, p, Number(dpi) / 72, mime);
        out.push({ name: `${base}_page-${String(p).padStart(pad, "0")}.${fmt}`, blob });
        setProgress(i + 1);
      }
      if (out.length === 1) {
        downloadBlob(out[0].blob, out[0].name, mime);
        setDone(out[0].name);
      } else {
        const zip = new JSZip();
        out.forEach((o) => zip.file(o.name, o.blob));
        downloadBlob(await zip.generateAsync({ type: "blob" }), `${base}_images.zip`, "application/zip");
        setDone(`${base}_images.zip`);
      }
    } catch {
      setError("Çevirmə alınmadı. Yaddaş çatmaya bilər: aşağı DPI seç və ya daha az səhifə yaz.");
    } finally {
      doc?.destroy?.();
      setBusy(false);
    }
  };

  if (!file) {
    return <Dropzone accept=".pdf,application/pdf" onFiles={(f) => replace(f[0])} title="Şəkilə çevirmək istədiyin PDF-i bura sürüklə" />;
  }

  const pct = sel.pages.length ? Math.round((progress / sel.pages.length) * 100) : 0;

  return (
    <div className="space-y-4">
      <FileBar file={file} pages={n || undefined} onReplace={replace} />
      {info.status === "error" && <p className="alert" role="alert">{info.error}</p>}

      {info.status === "ready" && (
        <div className="panel grid gap-6 p-4 md:grid-cols-[180px_1fr]">
          {info.thumb && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={info.thumb} alt="Birinci səhifənin önizləməsi" className="w-[180px] border border-neutral-200" />
          )}
          <div className="space-y-4">
            <div className="flex flex-wrap gap-x-8 gap-y-4">
              <Segmented<Fmt> label="Format" value={fmt} onChange={setFmt} options={[{ value: "jpg", label: "JPG" }, { value: "png", label: "PNG" }]} />
              <Segmented<Dpi>
                label="Keyfiyyət" value={dpi} onChange={setDpi}
                options={[{ value: "72", label: "72 dpi, ekran" }, { value: "150", label: "150 dpi" }, { value: "300", label: "300 dpi, çap" }]}
              />
            </div>
            <div className="max-w-sm">
              <label htmlFor="pages" className="mb-1.5 block text-[13px] font-medium">Səhifələr (boş qalsa, hamısı)</label>
              <input id="pages" className="field num" value={text} placeholder="məs. 1-3, 7" spellCheck={false} autoComplete="off" onChange={(e) => { setText(e.target.value); setDone(null); }} />
              {sel.error && <p className="alert mt-3" role="alert">{sel.error}</p>}
            </div>
            <p className="text-[12px] text-neutral-500">
              PNG itkisizdir, JPG daha kiçik faylla nəticələnir. Çox böyük səhifələr brauzer limitinə görə avtomatik kiçildilə bilər.
            </p>
          </div>
        </div>
      )}

      {busy && (
        <div role="status" aria-live="polite">
          <div className="h-1 bg-neutral-200"><div className="h-full bg-accent transition-[width]" style={{ width: `${pct}%` }} /></div>
          <p className="num mt-1.5 text-[12px] text-neutral-500">{progress} / {sel.pages.length} səhifə</p>
        </div>
      )}
      {error && <p className="alert" role="alert">{error}</p>}
      {done && <p className="success" role="status">{done} endirildi.</p>}

      <div className="actionbar">
        <p className="num text-[13px] text-neutral-600">
          {sel.pages.length} səhifə, {fmt.toUpperCase()}, {dpi} dpi
        </p>
        <button className="btn btn-primary" disabled={busy || !sel.pages.length} onClick={run}>
          <Images size={16} aria-hidden /> {busy ? "Çevrilir..." : sel.pages.length > 1 ? "Çevir və ZIP endir" : "Çevir və endir"}
        </button>
      </div>
    </div>
  );
}
