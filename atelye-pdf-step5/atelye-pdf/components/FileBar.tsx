"use client";

import { FileText } from "lucide-react";
import Dropzone from "./Dropzone";
import { formatBytes } from "@/lib/pdf";

export default function FileBar({
  file, pages, onReplace, accept = ".pdf,application/pdf",
}: { file: File; pages?: number; onReplace: (f: File) => void; accept?: string }) {
  return (
    <div className="panel flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="flex min-w-0 items-center gap-3">
        <FileText size={18} className="shrink-0 text-neutral-500" aria-hidden />
        <p className="truncate text-[14px] font-medium" title={file.name}>{file.name}</p>
        <p className="num shrink-0 text-[12px] text-neutral-500">
          {formatBytes(file.size)}{pages ? `, ${pages} səhifə` : ""}
        </p>
      </div>
      <Dropzone accept={accept} compact label="Faylı dəyiş" onFiles={(f) => onReplace(f[0])} />
    </div>
  );
}
