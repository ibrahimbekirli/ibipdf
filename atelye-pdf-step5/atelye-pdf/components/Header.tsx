import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export default function Header() {
  return (
    <header className="border-b border-neutral-200 bg-surface">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2.5" aria-label="Ana səhifə">
          <span className="grid h-6 w-6 place-items-center bg-accent text-[13px] font-bold text-white">A</span>
          <span className="text-[15px] font-semibold tracking-tight">
            Atelye<span className="font-mono font-medium text-accent">.pdf</span>
          </span>
        </Link>
        <p className="hidden items-center gap-1.5 text-[13px] text-neutral-600 sm:flex">
          <ShieldCheck size={15} className="text-ok" aria-hidden />
          Fayllar cihazından çıxmır, hesab da lazım deyil
        </p>
      </div>
    </header>
  );
}
