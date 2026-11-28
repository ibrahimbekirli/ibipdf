// Ortaq PDF köməkçiləri. Hamısı yalnız brauzerdə işləyir.

export const uid = () => Math.random().toString(36).slice(2, 10);

export const baseName = (name: string) => name.replace(/\.[^.]+$/, "");

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export async function readBytes(file: File): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}

export function downloadBlob(data: Uint8Array | Blob, filename: string, type: string) {
  const blob = data instanceof Blob ? data : new Blob([data as unknown as BlobPart], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

// pdf.js yalnız lazım olanda və yalnız brauzerdə yüklənir
export async function getPdfjs() {
  const pdfjs: any = await import("pdfjs-dist/build/pdf");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) {
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.js";
  }
  return pdfjs;
}

export async function renderPage(
  doc: any,
  pageNumber: number,
  width: number,
  type: "image/jpeg" | "image/png" = "image/jpeg",
  quality = 0.72
): Promise<string> {
  const page = await doc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: width / base.width });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;
  page.cleanup();
  const url = canvas.toDataURL(type, quality);
  canvas.width = canvas.height = 0;
  return url;
}

// Səhifə sayı və ilk səhifənin kiçik şəkli
export async function inspectPdf(file: File, thumbWidth = 220) {
  const pdfjs = await getPdfjs();
  const doc = await pdfjs.getDocument({ data: await readBytes(file) }).promise;
  try {
    const thumb = await renderPage(doc, 1, thumbWidth);
    return { pages: doc.numPages as number, thumb };
  } finally {
    doc.destroy();
  }
}

export function friendlyError(e: unknown): string {
  const msg = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  if (/password|encrypted/i.test(msg)) {
    return "Bu PDF parolla qorunur. Əvvəlcə parolunu çıxar, sonra yenidən yüklə.";
  }
  return "PDF oxuna bilmədi. Fayl zədəli ola bilər.";
}

// "1-3, 5, 8-10" -> [[1,2,3],[5],[8,9,10]]
export function parseRangeGroups(input: string, max: number): number[][] {
  const cleaned = input.replace(/[–—]/g, "-").replace(/\s*-\s*/g, "-");
  const parts = cleaned.split(/[,;\s]+/).filter(Boolean);
  if (!parts.length) throw new Error("Səhifə aralığı yaz, məsələn: 1-3, 5, 8-10");
  return parts.map((p) => {
    const m = p.match(/^(\d+)(?:-(\d+))?$/);
    if (!m) throw new Error(`“${p}” düzgün format deyil. Nümunə: 1-3, 5, 8-10`);
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    if (a < 1 || b < 1 || a > max || b > max) {
      throw new Error(`Səhifə nömrəsi 1 ilə ${max} arasında olmalıdır (“${p}”).`);
    }
    if (a > b) throw new Error(`“${p}” aralığı tərsdir. Kiçik nömrəni əvvələ yaz.`);
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  });
}

// Səhifəni tam ölçüdə JPG/PNG Blob-a çevirir. Brauzerlərin canvas limitinə (≈16 MP, iOS) görə ölçü məhdudlaşdırılır.
export async function renderPageToBlob(
  doc: any,
  pageNumber: number,
  scale: number,
  type: "image/jpeg" | "image/png",
  quality = 0.92
): Promise<Blob> {
  const MAX_PIXELS = 16000000;
  const page = await doc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  const s = Math.min(scale, Math.sqrt(MAX_PIXELS / (base.width * base.height)));
  const viewport = page.getViewport({ scale: s });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;
  page.cleanup();
  const blob: Blob = await new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode failed"))), type, quality)
  );
  canvas.width = canvas.height = 0;
  return blob;
}
