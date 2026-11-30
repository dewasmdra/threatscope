"use client";

import { useState } from "react";
import { SectionHeading } from "@/components/ui";
import type { SummaryLocale } from "@/lib/report-summary";
import { useCopyText } from "@/components/use-copy-text";

/** The summary exists to be pasted into an Indonesian Word document; flip this if that changes. */
const DEFAULT_LOCALE: SummaryLocale = "id";

const BTN =
  "rounded-xl border border-edge px-4 py-2 text-sm text-ink transition hover:border-neon/50 hover:text-neon";

interface UiLabels {
  eyebrow: string;
  title: string;
  lang: string;
  copy: string;
  copied: string;
  failed: string;
  area: string;
  hint: string;
  error: string;
}

const LABELS: Record<SummaryLocale, UiLabels> = {
  id: {
    eyebrow: "Salin ke Word",
    title: "Ringkasan teks",
    lang: "Bahasa ringkasan",
    copy: "Salin ke clipboard",
    copied: "Tersalin",
    failed: "Gagal menyalin",
    area: "Ringkasan teks biasa",
    hint: "Teks ini sudah diformat untuk ditempel ke dokumen Word: tanpa markdown, satu poin satu baris.",
    error: "Salin gagal. Pilih teks di atas lalu tekan Ctrl+C.",
  },
  en: {
    eyebrow: "Copy for Word",
    title: "Plain-text summary",
    lang: "Summary language",
    copy: "Copy to clipboard",
    copied: "Copied",
    failed: "Copy failed",
    area: "Plain-text summary",
    hint: "This text is formatted for pasting into Word: no markdown, one bullet per line.",
    error: "Copy failed. Select the text above and press Ctrl+C.",
  },
};

export function ReportSummary({ summaries }: { summaries: Record<SummaryLocale, string> }) {
  const [lang, setLang] = useState<SummaryLocale>(DEFAULT_LOCALE);
  const { ref, status, copy: copyText, reset } = useCopyText();

  const t = LABELS[lang];
  const copy = () => copyText(summaries[lang]);

  const copyLabel = status === "copied" ? t.copied : status === "error" ? t.failed : t.copy;

  return (
    <section className="panel mb-10 p-5 print:hidden">
      <SectionHeading
        eyebrow={t.eyebrow}
        title={t.title}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-2" role="group" aria-label={t.lang}>
              {(["id", "en"] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  aria-pressed={lang === l}
                  onClick={() => {
                    setLang(l);
                    reset();
                  }}
                  className={`rounded-xl border px-3 py-2 text-sm transition ${
                    lang === l
                      ? "border-neon/60 text-neon"
                      : "border-edge text-muted hover:border-neon/50 hover:text-neon"
                  }`}
                >
                  {l === "id" ? "Bahasa Indonesia" : "English"}
                </button>
              ))}
            </div>
            <button type="button" onClick={copy} className={BTN}>
              {copyLabel}
            </button>
          </div>
        }
      />

      <textarea
        ref={ref}
        readOnly
        spellCheck={false}
        value={summaries[lang]}
        aria-label={t.area}
        className="h-[28rem] w-full resize-y rounded-xl border border-edge bg-panel px-4 py-3 font-mono text-xs leading-relaxed text-ink outline-none focus:border-neon/60"
      />

      <p className="mt-2 text-xs text-muted">{status === "error" ? t.error : t.hint}</p>
      {/* A screen reader will not necessarily re-announce the button's own label while focus sits on it. */}
      <span aria-live="polite" className="sr-only">
        {status === "idle" ? "" : copyLabel}
      </span>
    </section>
  );
}
