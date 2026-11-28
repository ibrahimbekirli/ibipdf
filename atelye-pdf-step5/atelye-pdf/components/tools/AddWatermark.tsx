"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Stamp } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import Dropzone from "../Dropzone";
import FileBar from "../FileBar";
import Range from "../Range";
import Segmented from "../Segmented";
import { baseName, downloadBlob, friendlyError, parseRangeGroups, readBytes } from "@/lib/pdf";
import { drawImageVisual, pageGeom } from "@/lib/pdfplace";
import { usePdfInfo, usePdfPreview } from "@/lib/usePdfPages";
import { textToPng, tilePositions, type WmImage } from "@/lib/watermark";

type Mode = "text" | "image";
type Layout = "center" | "tile";
type Angle = "0" | "45";
type Col = "#737373" | "#111111" | "#FF4F00" | "#059669";

const rad = (d: number) => (d * Math.PI) / 180;
const bounds = (w: number, h: number, deg: number) => ({
  bw: Math.abs(w * Math.cos(rad(deg))) + Math.abs(h * Math.sin(rad(deg))),
  bh: Math.abs(w * Math.sin(rad(deg))) + Math.abs(h * Math.cos(rad(deg))),
});

export default function AddWatermark() {
  const [file, setFile] = useState<File | null>(null);
  const info = usePdfInfo(file);
  const pv = usePdfPreview(file, 1, 360);

  const [mode, setMode] = useState<Mode>("text");
  const [text, setText] = useState("MƏXFİ");
  const [color, setColor] = useState<Col>("#737373");
  const [imgWm, setImgWm] = useState<WmImage | null>(null);
  const [txtWm, setTxtWm] = useState<WmImage | null>(null);
  const [layout, setLayout] = useState<Layout>("center");
  const [angle, setAngle] = useState<Angle>("45");
  const [size, setSize] = useState(50);
  const [opacity, setOpacity] = useState(25);
  const [pagesText, setPagesText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const n = info.pageCount;
  const theta = Number(angle);
  const wm = mode === "text" ? txtWm : imgWm;

  // Mətn su nişanını yenilə
  useEffect(() => {
    if (mode !== "text" || !text.trim()) { setTxtWm(null); return; }
    let cancelled = false;
    textToPng(text.trim(), color).then((r) => !cancelled && setTxtWm(r)).catch(() => {});
    return () => { cancelled = true; };
  }, [mode, text, color]);

  // Şəkil su nişanı: object URL təmizlənsin
  const lastUrl = useRef<string | null>(null);
  useEffect(() => () => { if (lastUrl.current) URL.revokeObjectURL(lastUrl.current); }, []);
  const pickImage = (f: File) => {
    const url = URL.createObjectURL(f);
    if (lastUrl.current) URL.revokeObjectURL(lastUrl.current);
    lastUrl.current = url;
    const im = new Image();
    im.onload = () => { setImgWm({ url, blob: null, file: f, w: im.naturalWidth, h: im.naturalHeight }); setDone(false); };
    im.onerror = () => setError("Şəkil oxunmadı.");
    im.src = url;
  };

  const sel = useMemo(() => {
    if (!n) return { set: new Set<number>(), error: null as string | null };
    if (!pagesText.trim()) return { set: new Set(Array.from({ length: n }, (_, i) => i + 1)), error: null };
    try { return { set: new Set(parseRangeGroups(pagesText, n).flat()), error: null }; }
    catch (e) { return { set: new Set<number>(), error: (e as Error).message }; }
  }, [pagesText, n]);

  const touch = () => setDone(false);

  const run = async () => {
    if (!file || !wm || !sel.set.size) return;
    setBusy(true); setError(null); setDone(false);
    try {
      const doc = await PDFDocument.load(await readBytes(file));
      let bytes: Uint8Array, png: boolean;
      if (mode === "text") { bytes = new Uint8Array(await wm.blob!.arrayBuffer()); png = true; }
      else { bytes = await readBytes(wm.file!); png = wm.file!.type === "image/png" || /\.png$/i.test(wm.file!.name); }
      const img = png ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
      const op = opacity / 100;

      doc.getPages().forEach((page, i) => {
        if (!sel.set.has(i + 1)) return;
        const g = pageGeom(page);
        const w = g.vw * (size / 100);
        const h = (w * wm.h) / wm.w;
        const pts = layout === "tile"
          ? (() => { const b = bounds(w, h, theta); return tilePositions(g.vw, g.vh, b.bw, b.bh); })()
          : ([[g.vw / 2, g.vh / 2]] as [number, number][]);
        pts.forEach(([cx, cy]) => drawImageVisual(page, img, cx, cy, w, h, theta, op));
      });

      downloadBlob(await doc.save(), `${baseName(file.name)}_watermarked.pdf`, "application/pdf");
      setDone(true);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(false);
    }
  };

  if (!file) {
    return <Dropzone accept=".pdf,application/pdf" onFiles={(f) => { setFile(f[0]); setDone(false); }} title="Su nişanı vurmaq istədiyin PDF-i bura sürüklə" />;
  }

  // Önizləmə: virtual səhifə eni 595 pt
  const VW = 595, VH = VW * pv.ratio;
  const pw = VW * (size / 100);
  const ph = wm ? (pw * wm.h) / wm.w : 0;
  const pts: [number, number][] = !wm ? [] : layout === "tile"
    ? (() => { const b = bounds(pw, ph, theta); return tilePositions(VW, VH, b.bw, b.bh); })()
    : [[VW / 2, VH / 2]];

  return (
    <div className="space-y-4">
      <FileBar file={file} pages={n || undefined} onReplace={(f) => { setFile(f); setPagesText(""); setDone(false); }} />
      {info.status === "error" && <p className="alert" role="alert">{info.error}</p>}

      {info.status === "ready" && (
        <div className="panel grid gap-6 p-4 md:grid-cols-[1fr_auto]">
          <div className="space-y-4">
            <Segmented<Mode> label="Növ" value={mode} onChange={(v) => { setMode(v); touch(); }} options={[{ value: "text", label: "Yazı" }, { value: "image", label: "Şəkil" }]} />

            {mode === "text" ? (
              <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
                <div className="min-w-[220px] max-w-sm flex-1">
                  <label htmlFor="wmtext" className="mb-1.5 block text-[13px] font-medium">Yazı</label>
                  <input id="wmtext" className="field" maxLength={40} value={text} onChange={(e) => { setText(e.target.value); touch(); }} autoComplete="off" />
                </div>
                <Segmented<Col>
                  label="Rəng" value={color} onChange={(v) => { setColor(v); touch(); }}
                  options={[{ value: "#737373", label: "Boz" }, { value: "#111111", label: "Qara" }, { value: "#FF4F00", label: "Narıncı" }, { value: "#059669", label: "Yaşıl" }]}
                />
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-3">
                <Dropzone accept=".png,.jpg,.jpeg,image/png,image/jpeg" compact label={imgWm ? "Şəkli dəyiş" : "Şəkil seç (PNG, JPG)"} onFiles={(f) => pickImage(f[0])} />
                {imgWm?.file && <span className="num text-[12px] text-neutral-500">{imgWm.file.name}, {imgWm.w}×{imgWm.h}</span>}
              </div>
            )}

            <div className="flex flex-wrap gap-x-8 gap-y-4">
              <Segmented<Layout> label="Yerləşmə" value={layout} onChange={(v) => { setLayout(v); setSize(v === "tile" ? 25 : 50); touch(); }} options={[{ value: "center", label: "Mərkəz" }, { value: "tile", label: "Mozaika" }]} />
              <Segmented<Angle> label="Bucaq" value={angle} onChange={(v) => { setAngle(v); touch(); }} options={[{ value: "0", label: "Düz" }, { value: "45", label: "Çəp, 45°" }]} />
            </div>

            <div className="flex flex-wrap gap-x-8 gap-y-4">
              <Range label="Ölçü (səhifə eninə görə)" value={size} min={10} max={100} step={5} onChange={(v) => { setSize(v); touch(); }} />
              <Range label="Şəffaflıq (nə qədər görünür)" value={opacity} min={5} max={100} step={5} onChange={(v) => { setOpacity(v); touch(); }} />
            </div>

            <div className="max-w-sm">
              <label htmlFor="wmpages" className="mb-1.5 block text-[13px] font-medium">Səhifələr (boş qalsa, hamısı)</label>
              <input id="wmpages" className="field num" value={pagesText} placeholder="məs. 1-3, 7" spellCheck={false} autoComplete="off" onChange={(e) => { setPagesText(e.target.value); touch(); }} />
              {sel.error && <p className="alert mt-3" role="alert">{sel.error}</p>}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-[12px] text-neutral-500">Önizləmə (birinci səhifə)</p>
            <div className="relative w-[240px] overflow-hidden border border-neutral-200 bg-paper" style={{ aspectRatio: `1 / ${pv.ratio}` }}>
              {pv.src && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={pv.src} alt="" className="absolute inset-0 h-full w-full" draggable={false} />
              )}
              {wm && pts.map(([cx, cy], i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i} src={wm.url} alt="" draggable={false}
                  className="pointer-events-none absolute"
                  style={{
                    left: `${(cx / VW) * 100}%`, top: `${((VH - cy) / VH) * 100}%`, width: `${(pw / VW) * 100}%`,
                    transform: `translate(-50%, -50%) rotate(${-theta}deg)`, opacity: opacity / 100,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {error && <p className="alert" role="alert">{error}</p>}
      {done && <p className="success" role="status">Su nişanlı PDF endirildi.</p>}

      <div className="actionbar">
        <p className="num text-[13px] text-neutral-600">{sel.set.size} səhifəyə tətbiq olunacaq</p>
        <button className="btn btn-primary" disabled={busy || !wm || !sel.set.size} onClick={run}>
          <Stamp size={16} aria-hidden /> {busy ? "Hazırlanır..." : "Su nişanı vur və endir"}
        </button>
      </div>
    </div>
  );
}
