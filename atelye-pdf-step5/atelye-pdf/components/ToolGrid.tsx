"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, ShieldCheck, X } from "lucide-react";
import { CATEGORIES, PRIVACY_TEXT, TOOLS, type CategoryId } from "@/lib/tools";

// Azərbaycan hərflərini sadələşdirir: "Böl" -> "bol", "şəkil" -> "sekil"
const norm = (s: string) =>
  s
    .toLocaleLowerCase("az")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/ə/g, "e");

export default function ToolGrid() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<CategoryId | "all">("all");
  const inputRef = useRef<HTMLInputElement>(null);

  // "/" düyməsi axtarışa fokuslanır
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      const typing = el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable;
      if (e.key === "/" && !typing) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const searched = useMemo(() => {
    const q = norm(query.trim());
    if (!q) return TOOLS;
    return TOOLS.filter((t) =>
      norm([t.name, t.description, t.io, ...t.keywords].join(" ")).includes(q)
    );
  }, [query]);

  const visible = searched.filter((t) => category === "all" || t.category === category);
  const countFor = (id: CategoryId | "all") =>
    id === "all" ? searched.length : searched.filter((t) => t.category === id).length;

  const reset = () => {
    setQuery("");
    setCategory("all");
    inputRef.current?.focus();
  };

  return (
    <section aria-label="PDF alətləri">
      {/* Axtarış */}
      <div className="relative">
        <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400" aria-hidden />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setQuery("")}
          type="text"
          inputMode="search"
          placeholder="Alət axtar: birləşdir, böl, imza, şəkil..."
          aria-label="Alət axtar"
          className="h-12 w-full border border-neutral-200 bg-surface pl-11 pr-12 text-[15px] outline-none placeholder:text-neutral-400 focus:border-ink focus-visible:outline-none"
        />
        <div className="absolute right-3 top-1/2 -translate-y-1/2">
          {query ? (
            <button onClick={() => setQuery("")} aria-label="Axtarışı təmizlə" className="grid h-6 w-6 place-items-center text-neutral-500 hover:text-ink">
              <X size={16} />
            </button>
          ) : (
            <span className="kbd" aria-hidden>/</span>
          )}
        </div>
      </div>

      {/* Kateqoriya filtri */}
      <div className="mt-4 flex items-end justify-between gap-4 border-b border-neutral-200">
        <div role="tablist" aria-label="Kateqoriyalar" className="-mb-px flex gap-1 overflow-x-auto">
          {CATEGORIES.map((c) => {
            const active = category === c.id;
            return (
              <button
                key={c.id}
                role="tab"
                aria-selected={active}
                onClick={() => setCategory(c.id)}
                className={`flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-[14px] transition-colors ${
                  active
                    ? "border-accent font-semibold text-ink"
                    : "border-transparent text-neutral-600 hover:text-ink"
                }`}
              >
                {c.label}
                <span className={`num text-[11px] ${active ? "text-accent" : "text-neutral-400"}`}>{countFor(c.id)}</span>
              </button>
            );
          })}
        </div>
        <p className="num hidden pb-2.5 text-[12px] text-neutral-500 sm:block" aria-live="polite">
          {visible.length} / {TOOLS.length}
        </p>
      </div>

      {/* Alət şəbəkəsi */}
      {visible.length > 0 ? (
        <ul className="grid grid-cols-1 border-l border-t border-neutral-200 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((t) => {
            const Icon = t.icon;
            return (
              <li key={t.slug} className="contents">
                <Link href={`/tools/${t.slug}`} className="tool-cell group">
                  <div className="flex items-start justify-between gap-3">
                    <span className="tool-icon"><Icon size={18} strokeWidth={1.75} aria-hidden /></span>
                    <span className="num mt-1 text-[11px] text-neutral-400">{t.io}</span>
                  </div>
                  <div className="flex-1">
                    <h2 className="text-[16px] font-semibold leading-snug group-hover:underline group-hover:decoration-accent group-hover:decoration-2 group-hover:underline-offset-4">
                      {t.name}
                    </h2>
                    <p className="mt-1.5 max-w-[46ch] text-[14px] leading-relaxed text-neutral-600">{t.description}</p>
                  </div>
                  <span className="privacy-badge">
                    <ShieldCheck size={13} strokeWidth={2.25} aria-hidden />
                    {PRIVACY_TEXT}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="border-x border-b border-neutral-200 bg-surface px-6 py-14 text-center">
          <p className="text-[15px] font-medium">“{query}” üçün alət tapılmadı</p>
          <p className="mt-1 text-[14px] text-neutral-600">Başqa söz yaz və ya bütün alətlərə qayıt.</p>
          <button onClick={reset} className="mt-5 h-9 border border-ink bg-ink px-4 text-[14px] font-medium text-white hover:bg-accent hover:border-accent">
            Bütün alətləri göstər
          </button>
        </div>
      )}
    </section>
  );
}
