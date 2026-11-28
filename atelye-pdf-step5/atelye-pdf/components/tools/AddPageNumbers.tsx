"use client";

import { useState } from "react";
import { Hash } from "lucide-react";
import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import Dropzone from "../Dropzone";
import FileBar from "../FileBar";
import Segmented from "../Segmented";
import { baseName, downloadBlob, friendlyError, readBytes } from "@/lib/pdf";
import { usePdfInfo } from "@/lib/usePdfPages";

type V = "bottom" | "top";
type H = "left" | "center" | "right";
type Fmt = "n" | "n-of" | "dash" | "page-of";
type Size = "10" | "12" | "14" | "16";

const MARGIN = 28; // pt, təxminən 10 mm

// Standart Helvetica şrifti yalnız Latın (WinAnsi) simvollarını dəstəkləyir, ona görə formatlar ASCII-dir
const label = (f: Fmt, n: number, total: number) =>
  f === "n" ? `${n}` : f === "n-of" ? `${n} / ${total}` : f === "dash" ? `- ${n} -` : `Page ${n} of ${total}`;

const mod = (d: number) => ((d % 360) + 360) % 360;

export default function AddPageNumbers() {
  const [file, setFile] = useState<File | null>(null);
  const info = usePdfInfo(file);
  const [v, setV] = useState<V>("bottom");
  const [h, setH] = useState<H>("center");
  const [fmt, setFmt] = useState<Fmt>("n-of");
  const [size, setSize] = useState<Size>("12");
  const [start, setStart] = useState(1);
  const [from, setFrom] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const n = info.pageCount;
  const first = Math.min(Math.max(from, 1), Math.max(n, 1));
  const total = start + (n - first);
  const touch = () => setDone(false);

  const run = async () => {
    if (!file) return;
    setBusy(true); setError(null); setDone(false);
    try {
      const doc = await PDFDocument.load(await readBytes(file));
      const font = await doc.embedFont(StandardFonts.Helvetica);
      const fs = Number(size);
      const pages = doc.getPages();
      const last = start + (pages.length - first);

      pages.forEach((page, i) => {
        if (i + 1 < first) return;
        const text = label(fmt, start + (i + 1 - first), last);
        const r = mod(page.getRotation().angle);
        const box = page.getCropBox();
        const W = box.width, H = box.height;
        // Səhifənin gözlə görünən (döndərilmiş) ölçüsü
        const vw = r % 180 ? H : W;
        const vh = r % 180 ? W : H;
        const tw = font.widthOfTextAtSize(text, fs);
        const x = h === "left" ? MARGIN : h === "center" ? (vw - tw) / 2 : vw - MARGIN - tw;
        const y = v === "bottom" ? MARGIN : vh - MARGIN - fs * 0.72;
        // Görünən koordinatı səhifənin öz koordinatına çevir
        let X = x, Y = y;
        if (r === 90) { X = W - y; Y = x; }
        else if (r === 180) { X = W - x; Y = H - y; }
        else if (r === 270) { X = y; Y = H - x; }
        page.drawText(text, { x: box.x + X, y: box.y + Y, size: fs, font, color: rgb(0.15, 0.15, 0.15), rotate: degrees(r) });
      });

      downloadBlob(await doc.save(), `${baseName(file.name)}_numbered.pdf`, "application/pdf");
      setDone(true);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  if (!file) {
    return <Dropzone accept=".pdf,application/pdf" onFiles={(f) => { setFile(f[0]); setDone(false); }} title="Nömrələmək istədiyin PDF-i bura sürüklə" />;
  }

  // Önizləmə A4 (595 pt) enini əsas götürür, təxmini göstəricidir
  const PW = 220;
  const pxSize = Number(size) * (PW / 595);
  const pos: React.CSSProperties = {
    position: "absolute",
    [v]: `${(MARGIN / 842) * 100}%`,
    ...(h === "left" ? { left: `${(MARGIN / 595) * 100}%` } : h === "right" ? { right: `${(MARGIN / 595) * 100}%` } : { left: 0, right: 0, textAlign: "center" as const }),
    fontSize: pxSize,
    lineHeight: 1,
    color: "#262626",
  };

  return (
    <div className="space-y-4">
      <FileBar file={file} pages={n || undefined} onReplace={(f) => { setFile(f); setFrom(1); setDone(false); }} />
      {info.status === "error" && <p className="alert" role="alert">{info.error}</p>}

      {info.status === "ready" && (
        <div className="panel grid gap-6 p-4 md:grid-cols-[1fr_auto]">
          <div className="space-y-4">
            <div className="flex flex-wrap gap-x-8 gap-y-4">
              <Segmented<V> label="Şaquli mövqe" value={v} onChange={(x) => { setV(x); touch(); }} options={[{ value: "bottom", label: "Aşağı" }, { value: "top", label: "Yuxarı" }]} />
              <Segmented<H> label="Üfüqi mövqe" value={h} onChange={(x) => { setH(x); touch(); }} options={[{ value: "left", label: "Sol" }, { value: "center", label: "Mərkəz" }, { value: "right", label: "Sağ" }]} />
            </div>
            <Segmented<Fmt>
              label="Format" value={fmt} onChange={(x) => { setFmt(x); touch(); }}
              options={[{ value: "n", label: "1" }, { value: "n-of", label: "1 / N" }, { value: "dash", label: "- 1 -" }, { value: "page-of", label: "Page 1 of N" }]}
            />
            <Segmented<Size> label="Ölçü (pt)" value={size} onChange={(x) => { setSize(x); touch(); }} options={(["10", "12", "14", "16"] as Size[]).map((s) => ({ value: s, label: s }))} />
            <div className="flex flex-wrap gap-4">
              <div className="w-40">
                <label htmlFor="start" className="mb-1.5 block text-[13px] font-medium">İlk nömrə</label>
                <input id="start" type="number" min={0} className="field num" value={start} onChange={(e) => { setStart(Math.max(0, parseInt(e.target.value || "0", 10))); touch(); }} />
              </div>
              <div className="w-40">
                <label htmlFor="from" className="mb-1.5 block text-[13px] font-medium">Hansı səhifədən başla</label>
                <input id="from" type="number" min={1} max={n} className="field num" value={from} onChange={(e) => { setFrom(Math.max(1, parseInt(e.target.value || "1", 10))); touch(); }} />
              </div>
            </div>
            <p className="max-w-[60ch] text-[12px] text-neutral-500">
              Başlanğıc səhifədən əvvəlki səhifələr nömrələnmir (məsələn, titul vərəqi). Format adlarında “N” sonuncu nömrəni bildirir.
            </p>
          </div>

          {info.thumb && (
            <div>
              <p className="mb-1.5 text-[12px] text-neutral-500">Təxmini önizləmə</p>
              <div className="relative border border-neutral-200" style={{ width: PW }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={info.thumb} alt="" className="block w-full" draggable={false} />
                <span style={pos} className="num">{label(fmt, start, total)}</span>
              </div>
            </div>
          )}
        </div>
      )}

      {error && <p className="alert" role="alert">{error}</p>}
      {done && <p className="success" role="status">Nömrələnmiş PDF endirildi.</p>}

      <div className="actionbar">
        <p className="num text-[13px] text-neutral-600">
          {n ? `${Math.max(n - first + 1, 0)} səhifə nömrələnəcək` : ""}
        </p>
        <button className="btn btn-primary" disabled={busy || info.status !== "ready"} onClick={run}>
          <Hash size={16} aria-hidden /> {busy ? "Hazırlanır..." : "Nömrələ və endir"}
        </button>
      </div>
    </div>
  );
}
