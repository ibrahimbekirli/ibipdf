export default function Footer() {
  return (
    <footer className="mt-16 border-t border-neutral-200 bg-surface">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-8 text-[13px] text-neutral-600 sm:flex-row sm:items-center sm:justify-between">
        <p>
          Bütün əməliyyatlar brauzerində icra olunur. Yoxlamaq istəsən, brauzerin Network sekmesini aç:
          fayl göndərilməsi görməyəcəksən.
        </p>
        <p className="font-mono text-[12px] text-neutral-500">pdf-lib · pdf.js · JSZip</p>
      </div>
    </footer>
  );
}
