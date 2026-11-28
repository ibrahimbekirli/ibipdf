"use client";

import { useEffect, useState } from "react";
import { friendlyError, getPdfjs, inspectPdf, readBytes, renderPage } from "./pdf";

type PagesState = {
  status: "idle" | "loading" | "ready" | "error";
  pageCount: number;
  thumbs: (string | null)[];
  error?: string;
};

const IDLE: PagesState = { status: "idle", pageCount: 0, thumbs: [] };

// Bütün səhifələrin önizləməsi (ardıcıl və tədricən yüklənir)
export function usePdfPages(file: File | null, thumbWidth = 260): PagesState {
  const [state, setState] = useState<PagesState>(IDLE);

  useEffect(() => {
    if (!file) {
      setState(IDLE);
      return;
    }
    let cancelled = false;
    let doc: any;
    (async () => {
      try {
        setState({ status: "loading", pageCount: 0, thumbs: [] });
        const pdfjs = await getPdfjs();
        doc = await pdfjs.getDocument({ data: await readBytes(file) }).promise;
        if (cancelled) return;
        const n: number = doc.numPages;
        setState({ status: "ready", pageCount: n, thumbs: Array(n).fill(null) });
        for (let i = 1; i <= n; i++) {
          if (cancelled) return;
          const url = await renderPage(doc, i, thumbWidth);
          if (cancelled) return;
          setState((s) => {
            const thumbs = s.thumbs.slice();
            thumbs[i - 1] = url;
            return { ...s, thumbs };
          });
        }
      } catch (e) {
        if (!cancelled) setState({ status: "error", pageCount: 0, thumbs: [], error: friendlyError(e) });
      }
    })();
    return () => {
      cancelled = true;
      doc?.destroy?.();
    };
  }, [file, thumbWidth]);

  return state;
}

type InfoState = { status: "idle" | "loading" | "ready" | "error"; pageCount: number; thumb: string | null; error?: string };

// Yalnız səhifə sayı və ilk səhifənin önizləməsi (yüngül)
export function usePdfInfo(file: File | null): InfoState {
  const [state, setState] = useState<InfoState>({ status: "idle", pageCount: 0, thumb: null });

  useEffect(() => {
    if (!file) {
      setState({ status: "idle", pageCount: 0, thumb: null });
      return;
    }
    let cancelled = false;
    setState({ status: "loading", pageCount: 0, thumb: null });
    inspectPdf(file)
      .then((r) => !cancelled && setState({ status: "ready", pageCount: r.pages, thumb: r.thumb }))
      .catch((e) => !cancelled && setState({ status: "error", pageCount: 0, thumb: null, error: friendlyError(e) }));
    return () => {
      cancelled = true;
    };
  }, [file]);

  return state;
}

// Bir səhifənin böyük önizləməsi (Crop və Sign üçün). ratio = hündürlük / en
export function usePdfPreview(file: File | null, page: number, width = 640) {
  const [doc, setDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState(0);
  const [src, setSrc] = useState<string | null>(null);
  const [ratio, setRatio] = useState(1.414);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!file) { setDoc(null); setNumPages(0); setSrc(null); setError(null); return; }
    let cancelled = false;
    let d: any;
    (async () => {
      try {
        const pdfjs = await getPdfjs();
        d = await pdfjs.getDocument({ data: await readBytes(file) }).promise;
        if (cancelled) { d.destroy(); return; }
        setDoc(d); setNumPages(d.numPages); setError(null);
      } catch (e) {
        if (!cancelled) setError(friendlyError(e));
      }
    })();
    return () => { cancelled = true; d?.destroy?.(); };
  }, [file]);

  useEffect(() => {
    if (!doc) return;
    let cancelled = false;
    setSrc(null);
    (async () => {
      try {
        const p = Math.min(Math.max(page, 1), doc.numPages);
        const pg = await doc.getPage(p);
        const vp = pg.getViewport({ scale: 1 });
        if (!cancelled) setRatio(vp.height / vp.width);
        const url = await renderPage(doc, p, width, "image/jpeg", 0.85);
        if (!cancelled) setSrc(url);
      } catch { /* sənəd bağlanıbsa sakitcə keç */ }
    })();
    return () => { cancelled = true; };
  }, [doc, page, width]);

  return { numPages, src, ratio, error };
}
