import { degrees, type PDFImage, type PDFPage } from "pdf-lib";

export const mod360 = (d: number) => ((d % 360) + 360) % 360;

// Səhifənin həndəsəsi. vw/vh: gözlə görünən (döndərilmiş) ölçü, W/H: səhifənin öz ölçüsü
export function pageGeom(page: PDFPage) {
  const r = mod360(page.getRotation().angle);
  const box = page.getCropBox();
  const W = box.width, H = box.height;
  return { r, box, W, H, vw: r % 180 ? H : W, vh: r % 180 ? W : H };
}
export type Geom = ReturnType<typeof pageGeom>;

// Görünən koordinat (sol-alt başlanğıc) -> səhifənin öz koordinatı
export function visualToPage(g: Geom, x: number, y: number): [number, number] {
  switch (g.r) {
    case 90: return [g.W - y, x];
    case 180: return [g.W - x, g.H - y];
    case 270: return [y, g.H - x];
    default: return [x, y];
  }
}

// Şəkli görünən koordinatda (cx, cy) mərkəzi ətrafında, angleDeg (saat əksi) bucağı ilə çəkir
export function drawImageVisual(
  page: PDFPage, img: PDFImage,
  cx: number, cy: number, w: number, h: number,
  angleDeg = 0, opacity = 1
) {
  const g = pageGeom(page);
  const [X, Y] = visualToPage(g, cx, cy);
  const total = angleDeg + g.r;
  const a = (total * Math.PI) / 180;
  const x = g.box.x + X - ((w / 2) * Math.cos(a) - (h / 2) * Math.sin(a));
  const y = g.box.y + Y - ((w / 2) * Math.sin(a) + (h / 2) * Math.cos(a));
  page.drawImage(img, { x, y, width: w, height: h, rotate: degrees(total), opacity });
}
