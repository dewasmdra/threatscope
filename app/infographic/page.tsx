import type { Metadata } from "next";
import { InfographicViewer } from "@/components/infographic-viewer";

export const metadata: Metadata = {
  title: "Infographic",
  description: "A shareable daily infographic of new CVEs, CISA KEV additions and top security news.",
};

export default function InfographicPage() {
  return (
    <>
      <header className="rise mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-neon/80">Share</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink sm:text-4xl">
          Infografis harian
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
          Kartu siap bagikan berisi CVE baru tujuh hari terakhir, entri CISA KEV, dan berita utama.
          Angka, nomor CVE, dan judul berita diambil langsung dari sumber; judul, ringkasan, dan poin
          penting ditulis oleh AI bila aktif, atau dari template bila tidak.
        </p>
      </header>
      <InfographicViewer />
    </>
  );
}
