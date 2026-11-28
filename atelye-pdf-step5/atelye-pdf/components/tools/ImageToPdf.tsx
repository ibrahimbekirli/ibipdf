"use client";

import { useEffect, useRef, useState } from "react";
import { FileImage, GripVertical, Trash2, X } from "lucide-react";
import { PDFDocument } from "pdf-lib";
import Dropzone from "../Dropzone";
import Segmented from "../Segmented";
import SortableGrid from "../SortableGrid";
import { downloadBlob, formatBytes, readBytes, uid } from "@/lib/pdf";
import { jpegOrientation, loadImage, reencodeJpeg } from "@/lib/image";

type Item = { id: string; file: File; url: string; w: number; h: number; orient: number; error?: boolean };
type Size = "fit" | "a4" | "letter";
type Orient = "auto" | "portrait" | "landscape";
type Margin = "0" | "10" | "20";

const PAGE: Record<Exclude<Size, "fit">, [number, number]> = { a4: [595.28, 841.89], letter: [612, 792] };
const MM = 72 / 25.4;
const MAX_PT = 14400; // PDF səhifəsinin praktiki yuxarı həddi

const isPng = (f: File) => f.type === "image/png" || /\.png$/i.test(f.name);

export default function ImageToPdf() {
  const [items, setItems] = useState<Item[]>([]);
  const [size, setSize] = useState<Size>("a4");
  const [orient, setOrient] = useState<Orient>("auto");
  const [margin, setMargin] = useState<Margin>("10");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const urls = useRef<string[]>([]);
  useEffect(() => () => urls.current.forEach(URL.revokeObjectURL), []);

  const addFiles = async (files: File[]) => {
    setDone(false);
    for (const file of files) {
      const url = URL.createObjectURL(file);
      urls.current.push(url);
      const id = uid();
      try {
        const [img, o] = await Promise.all([loadImage(url), isPng(file) ? Promise.resolve(1) : jpegOrientation(file)]);
        setItems((p) => [...p, { id, file, url, w: img.naturalWidth, h: img.naturalHeight, orient: o }]);
      } catch {
        setItems((p) => [...p, { id, file, url, w: 0, h: 0, orient: 1, error: true }]);
      }
    }
  };

  const remove = (id: string) => {
    setItems((p) => p.filter((i) => i.id !== id));
    setDone(false);
  };

  const hasError = items.some((i) => i.error);

  const run = async () => {
    setBusy(true); setError(null); setDone(false);
    try {
      const doc = await PDFDocument.create();
      const m = Number(margin) * MM;
      for (const it of items) {
        const png = isPng(it.file);
        // EXIF istiqaməti olan JPG-lər düzgün dönmüş şəkildə yenidən kodlanır
        const bytes = !png && it.orient > 1 ? await reencodeJpeg(it.url, it.w, it.h) : await readBytes(it.file);
        const img = png ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);

        let pw: number, ph: number;
        if (size === "fit") {
          pw = img.width * 0.75 + 2 * m;
          ph = img.height * 0.75 + 2 * m;
          const k = Math.min(1, MAX_PT / Math.max(pw, ph));
          pw *= k; ph *= k;
        } else {
          [pw, ph] = PAGE[size];
          const landscape = orient === "landscape" || (orient === "auto" && img.width > img.height);
          if (landscape) [pw, ph] = [ph, pw];
        }
        const mm = size === "fit" ? Math.min(m, pw / 4) : m;
        const s = Math.min((pw - 2 * mm) / img.width, (ph - 2 * mm) / img.height);
        const w = img.width * s, h = img.height * s;
        doc.addPage([pw, ph]).drawImage(img, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
      }
      downloadBlob(await doc.save(), "images.pdf", "application/pdf");
      setDone(true);
    } catch {
      setError("PDF yaradılmadı. Şəkillərdən biri zədəli ola bilər. Çox böyük şəkillər də brauzer yaddaşını doldura bilər.");
    } finally {
      setBusy(false);
    }
  };

  if (items.length === 0) {
    return (
      <Dropzone
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        multiple
        onFiles={addFiles}
        title="JPG və ya PNG şəkillərini bura sürüklə"
        hint="Hər şəkil ayrı səhifə olacaq, sırasını dəyişə bilərsən"
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap gap-x-8 gap-y-4 p-4">
        <Segmented<Size>
          label="Səhifə ölçüsü" value={size} onChange={setSize}
          options={[{ value: "a4", label: "A4" }, { value: "letter", label: "Letter" }, { value: "fit", label: "Şəklin ölçüsü" }]}
        />
        {size !== "fit" && (
          <Segmented<Orient>
            label="İstiqamət" value={orient} onChange={setOrient}
            options={[{ value: "auto", label: "Avtomatik" }, { value: "portrait", label: "Portret" }, { value: "landscape", label: "Albom" }]}
          />
        )}
        <Segmented<Margin>
          label="Kənar boşluğu" value={margin} onChange={setMargin}
          options={[{ value: "0", label: "Yoxdur" }, { value: "10", label: "10 mm" }, { value: "20", label: "20 mm" }]}
        />
      </div>

      <div className="panel p-4">
        <SortableGrid
          items={items}
          onChange={(n) => { setItems(n); setDone(false); }}
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5"
          renderItem={(it, idx, handle) => (
            <div className="border border-neutral-200 bg-surface">
              <div className="relative aspect-[3/4] bg-paper">
                {it.error ? (
                  <div className="grid h-full place-items-center text-[12px] text-accent-dark">Oxunmadı</div>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.url} alt="" draggable={false} className="h-full w-full object-contain" />
                )}
                <span className="num absolute left-0 top-0 bg-ink px-1.5 py-0.5 text-[11px] text-white">{idx + 1}</span>
                <button
                  type="button"
                  aria-label={`${it.file.name} şəklini çıxar`}
                  onClick={() => remove(it.id)}
                  className="absolute right-1 top-1 grid h-6 w-6 place-items-center border border-neutral-200 bg-surface hover:border-accent hover:text-accent"
                >
                  <X size={14} />
                </button>
              </div>
              <div className="flex items-center gap-1 border-t border-neutral-200 p-2">
                <button type="button" {...handle} aria-label="Sürüklə və ya ox düymələri ilə sırasını dəyiş" className="shrink-0 cursor-grab touch-none text-neutral-400 hover:text-ink">
                  <GripVertical size={16} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] font-medium" title={it.file.name}>{it.file.name}</p>
                  <p className="num text-[11px] text-neutral-500">{it.w}×{it.h}, {formatBytes(it.file.size)}</p>
                </div>
              </div>
            </div>
          )}
        />
      </div>

      {hasError && <p className="alert" role="alert">Bəzi şəkillər oxunmadı. Onları çıxar, sonra davam et.</p>}
      {error && <p className="alert" role="alert">{error}</p>}
      {done && <p className="success" role="status">images.pdf endirildi.</p>}

      <div className="actionbar">
        <p className="num text-[13px] text-neutral-600">{items.length} şəkil, {items.length} səhifə</p>
        <div className="flex flex-wrap gap-2">
          <Dropzone accept=".jpg,.jpeg,.png,image/jpeg,image/png" multiple compact label="Şəkil əlavə et" onFiles={addFiles} />
          <button className="btn btn-ghost" onClick={() => { setItems([]); setDone(false); setError(null); }}>
            <Trash2 size={16} aria-hidden /> Hamısını təmizlə
          </button>
          <button className="btn btn-primary" disabled={busy || hasError || items.length === 0} onClick={run}>
            <FileImage size={16} aria-hidden /> {busy ? "Yaradılır..." : "PDF yarat və endir"}
          </button>
        </div>
      </div>
    </div>
  );
}
