"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";

const Loading = () => <div className="panel grid min-h-[200px] place-items-center text-[14px] text-neutral-500">Yüklənir...</div>;
const load = (fn: () => Promise<{ default: ComponentType }>) => dynamic(fn, { ssr: false, loading: Loading });

// Yeni alət əlavə edəndə yalnız bura bir sətir yazılır
const registry: Record<string, ComponentType> = {
  "merge-pdf": load(() => import("./tools/MergePdf")),
  "split-pdf": load(() => import("./tools/SplitPdf")),
  "remove-pages": load(() => import("./tools/RemovePages")),
  "extract-pages": load(() => import("./tools/ExtractPages")),
  "organize-pdf": load(() => import("./tools/OrganizePdf")),
  "image-to-pdf": load(() => import("./tools/ImageToPdf")),
  "pdf-to-image": load(() => import("./tools/PdfToImage")),
  "rotate-pdf": load(() => import("./tools/RotatePdf")),
  "add-page-numbers": load(() => import("./tools/AddPageNumbers")),
  "add-watermark": load(() => import("./tools/AddWatermark")),
  "crop-pdf": load(() => import("./tools/CropPdf")),
  "sign-pdf": load(() => import("./tools/SignPdf")),
};

export default function ToolRunner({ slug }: { slug: string }) {
  const Tool = registry[slug];
  if (!Tool) {
    return (
      <div className="border border-dashed border-neutral-300 bg-surface p-10 text-center text-[14px] text-neutral-500">
        Bu alət növbəti mərhələdə əlavə olunacaq.
      </div>
    );
  }
  return <Tool />;
}
