/**
 * Renders a day of headlines (plus that day's CISA KEV additions) as pasteable plain text.
 *
 * Same output contract as lib/report-summary.ts: no markdown, ASCII hyphen bullets, one line per
 * bullet, CRLF endings — so the text drops cleanly into Word, email or chat. Pure and synchronous;
 * the news page builds every variant on the server and hands the strings to the client.
 *
 * Template-only by design: grouping is keyword-based, and every bullet is the feed's own title and
 * excerpt. An AI-written narrative can later sit on top of this, with this text as its fallback.
 */
import type { SummaryLocale } from "@/lib/report-summary";
import type { KevItem, NewsItem } from "@/lib/types";

/**
 * "Today" is judged in the reader's timezone, not UTC: at 06:00 WIB the UTC date is still
 * yesterday, and a summary titled with the wrong day is worse than useless.
 */
export const SUMMARY_TIMEZONE = "Asia/Jakarta";

export const SUMMARY_DAYS = ["today", "yesterday"] as const;
export type SummaryDay = (typeof SUMMARY_DAYS)[number];

/** Keeps a busy day readable; the full list is one click away on the page itself. */
const MAX_PER_TOPIC = 6;
const KEV_LIST_MAX = 10;

type Topic = "ransomware" | "vuln" | "breach" | "malware" | "other";

/**
 * First match wins, so order matters: a "ransomware gang leaks data" story belongs under
 * ransomware, not breach. Patterns are matched against title + excerpt, lowercased.
 */
const TOPIC_RULES: { topic: Exclude<Topic, "other">; pattern: RegExp }[] = [
  { topic: "ransomware", pattern: /ransomware|extortion|lockbit|akira|qilin|blackcat|alphv|clop/ },
  {
    topic: "vuln",
    pattern:
      /\bcve-\d{4}-\d+|vulnerab|zero-day|0-day|\bpatch|flaw|exploit|security update|\brce\b|remote code/,
  },
  { topic: "breach", pattern: /breach|leak|stolen data|data theft|exposed|compromised|hacked/ },
  {
    topic: "malware",
    pattern:
      /malware|botnet|phishing|trojan|backdoor|infostealer|stealer|spyware|campaign|\bapt\b|threat actor|hackers?/,
  },
];

export function topicOf(item: NewsItem): Topic {
  const hay = `${item.title} ${item.summary}`.toLowerCase();
  return TOPIC_RULES.find((r) => r.pattern.test(hay))?.topic ?? "other";
}

const TOPIC_ORDER: Topic[] = ["ransomware", "vuln", "breach", "malware", "other"];

interface Copy {
  dates: string;
  title: (date: string) => string;
  sources: (names: string) => string;
  overview: (n: string, topics: string) => string;
  overviewEmpty: string;
  topicCount: (label: string, n: string) => string;
  topics: Record<Topic, string>;
  more: (n: string) => string;
  hKev: string;
  kevEntry: (cve: string, vendorProduct: string, name: string, ransomware: boolean) => string;
  kevMore: (n: string) => string;
  kevNone: string;
  kevError: string;
  hExec: string;
  execByline: (engine: string) => string;
  hNote: string;
  note: string;
  noteFeedsDown: (names: string) => string;
}

const COPY: Record<SummaryLocale, Copy> = {
  id: {
    dates: "id-ID",
    title: (date) => `Ringkasan Berita Keamanan Siber - ${date}`,
    sources: (names) => `Sumber: ${names}, dan katalog CISA KEV.`,
    overview: (n, topics) => `Pada tanggal ini terbit ${n} berita keamanan siber: ${topics}.`,
    overviewEmpty: "Belum ada berita keamanan siber yang terbit dari sumber yang dipantau untuk tanggal ini.",
    topicCount: (label, n) => `${label.toLowerCase()} (${n})`,
    topics: {
      ransomware: "Ransomware",
      vuln: "Kerentanan dan Patch",
      breach: "Kebocoran Data",
      malware: "Malware dan Kampanye Serangan",
      other: "Berita Lainnya",
    },
    more: (n) => `- Dan ${n} berita lain dalam kategori ini.`,
    hKev: "Kerentanan yang Dieksploitasi Aktif (CISA KEV)",
    kevEntry: (cve, vp, name, ransomware) =>
      `- ${cve} - ${vp}: ${name}${ransomware ? " (terkait ransomware)" : ""}`,
    kevMore: (n) => `- Dan ${n} entri lain.`,
    kevNone: "- CISA tidak menambahkan entri baru ke katalog KEV pada tanggal ini.",
    kevError: "- Katalog CISA KEV tidak dapat dihubungi saat ringkasan ini disusun.",
    hExec: "Ringkasan Eksekutif",
    execByline: (engine) =>
      `(Disusun dengan AI - ${engine} - dari berita di bawah. Periksa kembali ke tautan sumber sebelum dikutip.)`,
    hNote: "Catatan",
    note: "Ringkasan disusun otomatis dari judul dan cuplikan feed RSS; pengelompokan topik berdasarkan kata kunci. Buka tautan sumber untuk detail lengkap.",
    noteFeedsDown: (names) => `Feed berikut tidak dapat dihubungi dan tidak tercakup: ${names}.`,
  },
  en: {
    dates: "en-GB",
    title: (date) => `Cybersecurity News Summary - ${date}`,
    sources: (names) => `Sources: ${names}, and the CISA KEV catalog.`,
    overview: (n, topics) => `${n} security stories were published on this date: ${topics}.`,
    overviewEmpty: "No security stories have been published by the monitored sources for this date yet.",
    topicCount: (label, n) => `${label.toLowerCase()} (${n})`,
    topics: {
      ransomware: "Ransomware",
      vuln: "Vulnerabilities and Patches",
      breach: "Data Breaches",
      malware: "Malware and Attack Campaigns",
      other: "Other News",
    },
    more: (n) => `- Plus ${n} more stories in this category.`,
    hKev: "Actively Exploited Vulnerabilities (CISA KEV)",
    kevEntry: (cve, vp, name, ransomware) =>
      `- ${cve} - ${vp}: ${name}${ransomware ? " (ransomware-linked)" : ""}`,
    kevMore: (n) => `- Plus ${n} more entries.`,
    kevNone: "- CISA added no new entries to the KEV catalog on this date.",
    kevError: "- The CISA KEV catalog was unreachable when this summary was built.",
    hExec: "Executive Summary",
    execByline: (engine) =>
      `(Written with AI - ${engine} - from the stories below. Check the source links before quoting.)`,
    hNote: "Note",
    note: "Built automatically from RSS titles and excerpts; topics are grouped by keyword. Follow the source links for full details.",
    noteFeedsDown: (names) => `These feeds were unreachable and are not covered: ${names}.`,
  },
};

/** `YYYY-MM-DD` of an instant, as seen in SUMMARY_TIMEZONE. en-CA formats as ISO dates. */
const dayKeyFmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: SUMMARY_TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function dayKey(d: Date) {
  return dayKeyFmt.format(d);
}

/** The calendar day a `SummaryDay` refers to, relative to `now`. */
export function resolveDay(day: SummaryDay, now = new Date()) {
  const offset = day === "today" ? 0 : 1;
  return dayKey(new Date(now.getTime() - offset * 86_400_000));
}

/** Same rationale as lib/report-summary.ts: Intl's no-break spaces misbehave once pasted. */
const sanitize = (s: string) => s.replace(/[  ]/g, " ").replace(/\r/g, "");

/**
 * Feed excerpts arrive cut at a fixed length (lib/sources/news.ts) and BleepingComputer appends its
 * own "[...]". Drop that marker and, when the cut landed mid-word, back up to the last whole word.
 */
const EXCERPT_CUT = 255;
function tidyExcerpt(s: string) {
  const text = s.replace(/\s*\[(\.\.\.|…)\]\s*$/, "").trim();
  if (text.length < EXCERPT_CUT || /[.!?]$/.test(text)) return text;
  const space = text.lastIndexOf(" ");
  return `${(space > 0 ? text.slice(0, space) : text).replace(/[,;:]$/, "")}...`;
}

const finish = (lines: string[]) =>
  sanitize(lines.join("\n")).replace(/\n{3,}/g, "\n\n").trim().replace(/\n/g, "\r\n");

/** The key is already a calendar date, so format it pinned to UTC to avoid a timezone shift. */
function dateLabel(key: string, c: Copy) {
  return new Date(`${key}T00:00:00Z`).toLocaleDateString(c.dates, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export interface NewsSummaryInput {
  news: NewsItem[];
  feeds: { name: string; ok: boolean }[];
  kev: KevItem[] | null;
}

/** Stories published on calendar day `key` (in SUMMARY_TIMEZONE), newest first. */
export function storiesOn(news: NewsItem[], key: string) {
  return news
    .filter((n) => {
      const t = new Date(n.pubDate);
      return !Number.isNaN(t.getTime()) && dayKey(t) === key;
    })
    .sort((a, b) => +new Date(b.pubDate) - +new Date(a.pubDate));
}

/** An AI-written executive summary to place above the digest, and the engine that wrote it. */
export interface ExecutiveSection {
  text: string;
  engine: string;
}

/** One day's summary in both languages, as handed to the client component. */
export interface DailySummary {
  date: string;
  text: Record<SummaryLocale, string>;
  /** "Gemini gemini-3.8-flash" when the AI section is present in that language, else null. */
  engine: Record<SummaryLocale, string | null>;
}

export function newsToText(
  input: NewsSummaryInput,
  key: string,
  locale: SummaryLocale,
  executive?: ExecutiveSection | null,
): string {
  const c = COPY[locale];
  const stories = storiesOn(input.news, key);

  const groups = new Map<Topic, NewsItem[]>();
  for (const s of stories) {
    const t = topicOf(s);
    groups.set(t, [...(groups.get(t) ?? []), s]);
  }
  const present = TOPIC_ORDER.filter((t) => groups.has(t));

  const live = input.feeds.filter((f) => f.ok).map((f) => f.name);
  const down = input.feeds.filter((f) => !f.ok).map((f) => f.name);

  const out: string[] = [c.title(dateLabel(key, c)), c.sources(live.join(", ") || "-"), ""];

  out.push(
    stories.length
      ? c.overview(
          String(stories.length),
          present.map((t) => c.topicCount(c.topics[t], String(groups.get(t)!.length))).join(", "),
        )
      : c.overviewEmpty,
  );

  // Sections are numbered as they are emitted, so an empty topic never leaves a gap.
  let n = 0;
  if (executive) {
    out.push("", `${++n}. ${c.hExec}`, "", executive.text, "", c.execByline(executive.engine));
  }
  for (const t of present) {
    const items = groups.get(t)!;
    out.push("", `${++n}. ${c.topics[t]}`, "");
    for (const s of items.slice(0, MAX_PER_TOPIC)) {
      out.push(`- [${s.source}] ${s.title}`);
      if (s.summary) out.push(`  ${tidyExcerpt(s.summary)}`);
      out.push(`  ${s.link}`);
    }
    if (items.length > MAX_PER_TOPIC) out.push(c.more(String(items.length - MAX_PER_TOPIC)));
  }

  out.push("", `${++n}. ${c.hKev}`, "");
  if (input.kev === null) {
    out.push(c.kevError);
  } else {
    const added = input.kev.filter((k) => k.dateAdded === key);
    if (!added.length) out.push(c.kevNone);
    for (const k of added.slice(0, KEV_LIST_MAX)) {
      out.push(c.kevEntry(k.cveID, `${k.vendorProject} ${k.product}`, k.vulnerabilityName, k.ransomware));
    }
    if (added.length > KEV_LIST_MAX) out.push(c.kevMore(String(added.length - KEV_LIST_MAX)));
  }

  out.push("", `${++n}. ${c.hNote}`, "", `- ${c.note}`);
  if (down.length) out.push(`- ${c.noteFeedsDown(down.join(", "))}`);

  return finish(out);
}
