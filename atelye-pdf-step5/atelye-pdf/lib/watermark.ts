export type WmImage = { url: string; blob: Blob | null; file?: File; w: number; h: number };

// Mətni brauzerin öz şrifti ilə şəffaf PNG-yə çevirir. Beləliklə ə, ı, ş, ç, ö, ü, ğ problemsiz işləyir.
export async function textToPng(text: string, color: string, px = 220): Promise<WmImage> {
  if (document.fonts?.ready) await document.fonts.ready;
  const family = getComputedStyle(document.body).fontFamily || "sans-serif";
  const font = `700 ${px}px ${family}`;
  const probe = document.createElement("canvas").getContext("2d")!;
  probe.font = font;
  const tw = probe.measureText(text).width;
  const pad = px * 0.2;
  const w = Math.min(8000, Math.ceil(tw + pad * 2));
  const h = Math.ceil(px * 1.5);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2);
  const blob: Blob = await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("png failed"))), "image/png"));
  return { url: c.toDataURL("image/png"), blob, w, h };
}

// Mozaika rejimi üçün mərkəz nöqtələri (görünən koordinat, sol-alt başlanğıc)
export function tilePositions(vw: number, vh: number, bw: number, bh: number): [number, number][] {
  const sx = Math.max(bw * 1.5, 30);
  const sy = Math.max(bh * 2.2, 30);
  const pts: [number, number][] = [];
  let row = 0;
  for (let y = sy / 2; y < vh + sy / 2; y += sy, row++) {
    for (let x = row % 2 ? 0 : sx / 2; x < vw + sx / 2; x += sx) {
      pts.push([x, y]);
      if (pts.length >= 800) return pts;
    }
  }
  return pts;
}
