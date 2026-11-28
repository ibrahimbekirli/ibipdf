import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ToolGrid from "@/components/ToolGrid";

export default function HomePage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-6xl px-5 pt-6">
        <h1 className="sr-only">PDF alətləri</h1>
        <ToolGrid />
      </main>
      <Footer />
    </>
  );
}
