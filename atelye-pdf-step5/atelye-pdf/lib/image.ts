// Şəkil köməkçiləri (brauzerdə): ölçü, EXIF istiqaməti, yenidən kodlaşdırma

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image load failed"));
    img.src = url;
  });
}

// JPEG EXIF Orientation (1 = normal). Telefon şəkilləri tez-tez 6 və ya 8 olur.
export async function jpegOrientation(file: File): Promise<number> {
  try {
    const v = new DataView(await file.slice(0, 65536).arrayBuffer());
    if (v.byteLength < 4 || v.getUint16(0) !== 0xffd8) return 1;
    let off = 2;
    while (off + 4 < v.byteLength) {
      const marker = v.getUint16(off);
      const len = v.getUint16(off + 2);
      if (marker === 0xffe1) {
        if (v.getUint32(off + 4) !== 0x45786966) return 1; // "Exif"
        const t = off + 10;
        const little = v.getUint16(t) === 0x4949;
        const ifd = t + v.getUint32(t + 4, little);
        const n = v.getUint16(ifd, little);
        for (let i = 0; i < n; i++) {
          const e = ifd + 2 + i * 12;
          if (e + 10 > v.byteLength) break;
          if (v.getUint16(e, little) === 0x0112) return v.getUint16(e + 8, little);
        }
        return 1;
      }
      if ((marker & 0xff00) !== 0xff00) return 1;
      off += 2 + len;
    }
  } catch {
    /* ignore */
  }
  return 1;
}

// Brauzerin göstərdiyi (istiqaməti düzəldilmiş) şəkli yeni JPEG kimi yazır
export async function reencodeJpeg(url: string, w: number, h: number, quality = 0.95): Promise<Uint8Array> {
  const img = await loadImage(url);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const blob: Blob = await new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode failed"))), "image/jpeg", quality)
  );
  canvas.width = canvas.height = 0;
  return new Uint8Array(await blob.arrayBuffer());
}
