import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ToolRunner from "@/components/ToolRunner";
import { PRIVACY_TEXT, TOOLS, getTool } from "@/lib/tools";

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }) {
  const t = getTool(params.slug);
  return t ? { title: `${t.name}: Atelye.pdf`, description: t.description } : {};
}

export default function ToolPage({ params }: { params: { slug: string } }) {
  const tool = getTool(params.slug);
  if (!tool) notFound();
  const Icon = tool.icon;

  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-5 pt-6">
        <Link href="/" className="inline-flex items-center gap-1.5 text-[14px] text-neutral-600 hover:text-ink">
          <ArrowLeft size={15} aria-hidden /> Bütün alətlər
        </Link>

        <div className="mt-5 flex items-start gap-4">
          <span className="tool-icon h-11 w-11"><Icon size={20} strokeWidth={1.75} aria-hidden /></span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tightest">{tool.name}</h1>
            <p className="mt-1 max-w-[62ch] text-[14px] text-neutral-600">{tool.description}</p>
            <span className="privacy-badge mt-3">
              <ShieldCheck size={13} strokeWidth={2.25} aria-hidden /> {PRIVACY_TEXT}
            </span>
          </div>
        </div>

        <div className="mt-7"><ToolRunner slug={tool.slug} /></div>
      </main>
      <Footer />
    </>
  );
}
