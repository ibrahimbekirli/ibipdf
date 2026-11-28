// pdf.js worker faylını public/ qovluğuna kopyalayır (bundler sehrinə ehtiyac qalmasın)
import { copyFileSync, mkdirSync, existsSync } from "node:fs";

const src = "node_modules/pdfjs-dist/build/pdf.worker.min.js";
if (existsSync(src)) {
  mkdirSync("public", { recursive: true });
  copyFileSync(src, "public/pdf.worker.min.js");
  console.log("pdf.worker.min.js -> public/");
} else {
  console.warn("pdfjs-dist tapılmadı, əvvəlcə `npm install` işlət.");
}
