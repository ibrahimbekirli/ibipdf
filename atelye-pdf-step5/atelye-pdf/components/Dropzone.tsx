"use client";

import { useRef, useState } from "react";
import { Plus, Upload } from "lucide-react";

type Props = {
  accept: string;            // məs. ".pdf,application/pdf"
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  title?: string;
  hint?: string;
  compact?: boolean;         // kiçik düymə rejimi
  label?: string;            // compact üçün mətn
};

const matches = (accept: string, f: File) =>
  accept
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .some((t) =>
      t.startsWith(".") ? f.name.toLowerCase().endsWith(t)
      : t.endsWith("/*") ? f.type.startsWith(t.slice(0, -1))
      : f.type === t
    );

export default function Dropzone({
  accept, multiple = false, onFiles,
  title = "PDF faylını bura sürüklə", hint, compact = false, label = "Fayl əlavə et",
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handle = (list: FileList | null) => {
    if (!list) return;
    const all = Array.from(list);
    const ok = all.filter((f) => matches(accept, f));
    setError(ok.length < all.length ? "Bəzi fayllar uyğun formatda deyil və buraxıldı." : null);
    if (ok.length) onFiles(multiple ? ok : ok.slice(0, 1));
  };

  const input = (
    <input
      ref={inputRef}
      type="file"
      accept={accept}
      multiple={multiple}
      className="sr-only"
      tabIndex={-1}
      onChange={(e) => {
        handle(e.target.files);
        e.target.value = ""; // eyni faylı yenidən seçmək mümkün olsun
      }}
    />
  );

  if (compact) {
    return (
      <>
        <button type="button" className="btn btn-ghost" onClick={() => inputRef.current?.click()}>
          <Plus size={16} aria-hidden /> {label}
        </button>
        {input}
      </>
    );
  }

  return (
    <div>
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), inputRef.current?.click())}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); handle(e.dataTransfer.files); }}
        className={`flex min-h-[260px] cursor-pointer flex-col items-center justify-center gap-3 border border-dashed px-6 py-10 text-center transition-colors ${
          over ? "border-accent bg-accent-soft" : "border-neutral-300 bg-surface hover:border-ink"
        }`}
      >
        <span className="grid h-11 w-11 place-items-center border border-neutral-200 bg-paper">
          <Upload size={20} strokeWidth={1.75} aria-hidden />
        </span>
        <p className="text-[16px] font-semibold">{title}</p>
        <p className="text-[14px] text-neutral-600">{hint ?? "və ya kompüterindən seç"}</p>
        <span className="btn btn-primary mt-1">Fayl seç</span>
        {input}
      </div>
      {error && <p className="alert mt-3" role="alert">{error}</p>}
    </div>
  );
}
