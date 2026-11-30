"use client";

import { useState } from "react";
import { SectionHeading } from "@/components/ui";
import { useCopyText } from "@/components/use-copy-text";
import type { SummaryLocale } from "@/lib/report-summary";
import type { DailySummary, SummaryDay } from "@/lib/news-summary";

const BTN =
  "rounded-xl border border-edge px-4 py-2 text-sm text-ink transition hover:border-neon/50 hover:text-neon";

const toggle = (on: boolean) =>
  `rounded-xl border px-3 py-2 text-sm transition ${
    on ? "border-neon/60 text-neon" : "border-edge text-muted hover:border-neon/50 hover:text-neon"
  }`;

const LABELS: Record<
  SummaryLocale,
  {
    eyebrow: string;
    title: string;
    day: string;
    days: Record<SummaryDay, string>;
    lang: string;
    copy: string;
    copied: string;
    failed: string;
    area: string;
    hint: string;
    error: string;
    engineAi: (engine: string) => string;
    engineNone: string;
  }
> = {
  id: {
    eyebrow: "Salin dan tempel",
    title: "Ringkasan harian",
    day: "Tanggal ringkasan",
    days: { today: "Hari ini", yesterday: "Kemarin" },
    lang: "Bahasa ringkasan",
    copy: "Salin ke clipboard",
    copied: "Tersalin",
    failed: "Gagal menyalin",
    area: "Ringkasan berita harian",
    hint: "Teks biasa tanpa markdown, siap ditempel ke Word, email, atau chat. Tanggal mengikuti WIB.",
    engineAi: (e: string) => `Ringkasan eksekutif oleh AI: ${e}`,
    engineNone: "Template saja (AI tidak aktif atau sedang gagal)",
    error: "Salin gagal. Pilih teks di atas lalu tekan Ctrl+C.",
  },
  en: {
    eyebrow: "Copy and paste",
    title: "Daily summary",
    day: "Summary date",
    days: { today: "Today", yesterday: "Yesterday" },
    lang: "Summary language",
    copy: "Copy to clipboard",
    copied: "Copied",
    failed: "Copy failed",
    area: "Daily news summary",
    hint: "Plain text with no markdown, ready to paste into Word, email or chat. Dates follow WIB (UTC+7).",
    engineAi: (e: string) => `Executive summary by AI: ${e}`,
    engineNone: "Template only (AI is off or failing)",
    error: "Copy failed. Select the text above and press Ctrl+C.",
  },
};

export function NewsSummary({
  summaries,
}: {
  summaries: Record<SummaryDay, DailySummary>;
}) {
  const [day, setDay] = useState<SummaryDay>("today");
  const [lang, setLang] = useState<SummaryLocale>("id");
  const { ref, status, copy, reset } = useCopyText();

  const t = LABELS[lang];
  const text = summaries[day].text[lang];
  const engine = summaries[day].engine[lang];
  const copyLabel = status === "copied" ? t.copied : status === "error" ? t.failed : t.copy;

  return (
    <section className="panel mb-10 p-5">
      <SectionHeading
        eyebrow={t.eyebrow}
        title={t.title}
        action={
          <button type="button" onClick={() => copy(text)} className={BTN}>
            {copyLabel}
          </button>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="flex gap-2" role="group" aria-label={t.day}>
          {(["today", "yesterday"] as const).map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={day === d}
              onClick={() => {
                setDay(d);
                reset();
              }}
              className={toggle(day === d)}
            >
              {t.days[d]}
            </button>
          ))}
        </div>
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
              className={toggle(lang === l)}
            >
              {l === "id" ? "Bahasa Indonesia" : "English"}
            </button>
          ))}
        </div>
      </div>

      <p className="mb-2 flex items-center gap-2 text-xs text-muted">
        <span className={`h-1.5 w-1.5 rounded-full ${engine ? "bg-lime" : "bg-muted"}`} />
        {engine ? t.engineAi(engine) : t.engineNone}
      </p>

      <textarea
        ref={ref}
        readOnly
        spellCheck={false}
        value={text}
        aria-label={t.area}
        className="h-[24rem] w-full resize-y rounded-xl border border-edge bg-panel px-4 py-3 font-mono text-xs leading-relaxed text-ink outline-none focus:border-neon/60"
      />

      <p className="mt-2 text-xs text-muted">{status === "error" ? t.error : t.hint}</p>
      <span aria-live="polite" className="sr-only">
        {status === "idle" ? "" : copyLabel}
      </span>
    </section>
  );
}
