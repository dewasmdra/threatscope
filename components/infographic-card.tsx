import type { ReactNode } from "react";
import type { InfographicCopy, InfographicData } from "@/lib/infographic";
import type { SummaryLocale } from "@/lib/report-summary";
import type { Severity } from "@/lib/types";
import { SEVERITY_STYLES } from "@/lib/format";

/**
 * The infographic as a Satori element tree, rendered to PNG by app/infographic/image/[lang].
 *
 * Satori supports only flexbox and a CSS subset: every element with more than one child needs
 * `display: flex`, and there is no grid. Colours are the site's theme tokens, written out as hex
 * because CSS variables do not exist here.
 */

export const CARD = { width: 1080, height: 1350 };

const C = {
  void: "#05070d",
  panel: "#0b0f1a",
  edge: "#1b2436",
  muted: "#7d8aa3",
  ink: "#e8edf7",
  neon: "#22e5c8",
};

const SEV_ORDER: Severity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "NONE"];

const T: Record<
  SummaryLocale,
  {
    kicker: string;
    date: (d: string) => string;
    statCve: (days: number) => string;
    statHigh: string;
    statKev: (days: number) => string;
    severity: string;
    sev: Record<Severity, string>;
    topCve: string;
    news: string;
    points: string;
    unavailable: string;
    sources: string;
    byAi: (engine: string) => string;
    byTemplate: string;
  }
> = {
  id: {
    kicker: "INFOGRAFIS KEAMANAN SIBER",
    date: (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
    statCve: (n) => `CVE baru, ${n} hari`,
    statHigh: "Tinggi + kritis",
    statKev: (n) => `Masuk CISA KEV, ${n} hari`,
    severity: "Sebaran tingkat keparahan",
    sev: { CRITICAL: "Kritis", HIGH: "Tinggi", MEDIUM: "Sedang", LOW: "Rendah", NONE: "Tanpa skor" },
    topCve: "CVE dengan skor tertinggi",
    news: "Berita utama",
    points: "Poin penting",
    unavailable: "Data NVD tidak tersedia saat infografis disusun.",
    sources: "Sumber: NVD (NIST), CISA KEV, The Hacker News, BleepingComputer, Krebs on Security",
    byAi: (e) => `Teks ringkasan disusun dengan AI (${e}); angka dan data langsung dari sumber.`,
    byTemplate: "Teks ringkasan otomatis berbasis template; angka dan data langsung dari sumber.",
  },
  en: {
    kicker: "CYBERSECURITY INFOGRAPHIC",
    date: (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }),
    statCve: (n) => `New CVEs, ${n} days`,
    statHigh: "High + critical",
    statKev: (n) => `Added to CISA KEV, ${n} days`,
    severity: "Severity mix",
    sev: { CRITICAL: "Critical", HIGH: "High", MEDIUM: "Medium", LOW: "Low", NONE: "Unscored" },
    topCve: "Highest-scored CVEs",
    news: "Top stories",
    points: "Key points",
    unavailable: "NVD data was unavailable when this card was built.",
    sources: "Sources: NVD (NIST), CISA KEV, The Hacker News, BleepingComputer, Krebs on Security",
    byAi: (e) => `Summary text written with AI (${e}); figures and data come straight from the sources.`,
    byTemplate: "Summary text generated from a template; figures and data come straight from the sources.",
  },
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", marginTop: 34 }}>
      <div style={{ display: "flex", fontSize: 17, fontWeight: 600, letterSpacing: 2.5, color: C.neon, marginBottom: 14 }}>
        {title.toUpperCase()}
      </div>
      {children}
    </div>
  );
}

function Stat({ value, label, accent }: { value: string; label: string; accent: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        padding: "22px 24px",
        borderRadius: 18,
        background: C.panel,
        border: `1px solid ${C.edge}`,
        borderTop: `3px solid ${accent}`,
      }}
    >
      <div style={{ display: "flex", fontSize: 52, fontWeight: 700, color: C.ink, lineHeight: 1 }}>{value}</div>
      <div style={{ display: "flex", fontSize: 19, color: C.muted, marginTop: 10 }}>{label}</div>
    </div>
  );
}

const fmt = (n: number, locale: SummaryLocale) => n.toLocaleString(locale === "id" ? "id-ID" : "en-GB");

export function InfographicCard({
  data,
  copy,
  locale,
}: {
  data: InfographicData;
  copy: InfographicCopy;
  locale: SummaryLocale;
}) {
  const t = T[locale];
  const sev = data.cve.severity;
  const scored = SEV_ORDER.reduce((sum, s) => sum + sev[s], 0);
  const hi = sev.CRITICAL + sev.HIGH;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width: "100%",
        height: "100%",
        padding: "56px 60px 44px",
        background: `linear-gradient(160deg, #0a1322 0%, ${C.void} 55%)`,
        color: C.ink,
        fontFamily: "Geist",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <div
            style={{
              display: "flex",
              width: 46,
              height: 46,
              borderRadius: 12,
              border: `2px solid ${C.neon}66`,
              background: `${C.neon}1a`,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {/* A plain shape, not a glyph: Satori has only the Geist faces loaded. */}
            <div style={{ display: "flex", width: 16, height: 16, borderRadius: 4, background: C.neon }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", marginLeft: 14 }}>
            <div style={{ display: "flex", fontSize: 22, fontWeight: 700 }}>
              <span>THREAT</span>
              <span style={{ color: C.neon }}>SCOPE</span>
            </div>
            <div style={{ display: "flex", fontSize: 14, letterSpacing: 2.5, color: C.muted }}>{t.kicker}</div>
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 19, color: C.muted }}>{t.date(data.day)}</div>
      </div>

      {/* Headline */}
      <div style={{ display: "flex", width: "100%", fontSize: 50, fontWeight: 700, lineHeight: 1.12, marginTop: 40, letterSpacing: -1 }}>
        {copy.headline}
      </div>
      <div style={{ display: "flex", width: "100%", fontSize: 23, lineHeight: 1.45, color: "#b9c3d6", marginTop: 16 }}>{copy.summary}</div>

      {/* Stats */}
      <div style={{ display: "flex", gap: 16, marginTop: 32 }}>
        <Stat value={data.cve.ok ? fmt(data.cve.total, locale) : "–"} label={t.statCve(data.windowDays)} accent={C.neon} />
        <Stat
          value={data.cve.ok && data.cve.total ? `${Math.round((hi / data.cve.total) * 100)}%` : "–"}
          label={t.statHigh}
          accent={SEVERITY_STYLES.HIGH.hex}
        />
        <Stat value={data.kev.ok ? fmt(data.kev.added.length, locale) : "–"} label={t.statKev(data.windowDays)} accent={SEVERITY_STYLES.CRITICAL.hex} />
      </div>

      {/* Severity mix: one stacked bar with 2px surface gaps, legend with counts below */}
      <Section title={t.severity}>
        {data.cve.ok && scored > 0 ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", height: 18, gap: 2 }}>
              {SEV_ORDER.filter((s) => sev[s] > 0).map((s, i, arr) => (
                <div
                  key={s}
                  style={{
                    display: "flex",
                    width: `${(sev[s] / scored) * 100}%`,
                    minWidth: 4,
                    background: SEVERITY_STYLES[s].hex,
                    borderTopLeftRadius: i === 0 ? 4 : 0,
                    borderBottomLeftRadius: i === 0 ? 4 : 0,
                    borderTopRightRadius: i === arr.length - 1 ? 4 : 0,
                    borderBottomRightRadius: i === arr.length - 1 ? 4 : 0,
                  }}
                />
              ))}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", marginTop: 14, gap: 26 }}>
              {SEV_ORDER.map((s) => (
                <div key={s} style={{ display: "flex", alignItems: "center", fontSize: 18 }}>
                  <div style={{ display: "flex", width: 12, height: 12, borderRadius: 3, background: SEVERITY_STYLES[s].hex, marginRight: 8 }} />
                  <span style={{ color: C.muted }}>{t.sev[s]}</span>
                  <span style={{ color: C.ink, marginLeft: 6, fontWeight: 600 }}>{fmt(sev[s], locale)}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", fontSize: 19, color: C.muted }}>{t.unavailable}</div>
        )}
      </Section>

      {/* Top CVEs */}
      <Section title={t.topCve}>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {data.cve.top.map((c) => (
            <div key={c.id} style={{ display: "flex", alignItems: "center" }}>
              <div
                style={{
                  display: "flex",
                  width: 64,
                  justifyContent: "center",
                  padding: "4px 0",
                  borderRadius: 8,
                  fontFamily: "Geist Mono",
                  fontSize: 19,
                  color: C.void,
                  background: SEVERITY_STYLES[c.severity].hex,
                }}
              >
                {c.score?.toFixed(1)}
              </div>
              <div style={{ display: "flex", fontFamily: "Geist Mono", fontSize: 19, color: C.ink, marginLeft: 14, width: 230 }}>{c.id}</div>
              <div style={{ display: "flex", width: 602, fontSize: 18, color: C.muted, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                {c.description.replace(/\s+/g, " ")}
              </div>
            </div>
          ))}
        </div>
      </Section>

      {/* News + takeaways side by side */}
      <div style={{ display: "flex", gap: 34 }}>
        <div style={{ display: "flex", width: 463 }}>
          <Section title={t.news}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {data.news.map((n) => (
                <div key={n.link} style={{ display: "flex", flexDirection: "column" }}>
                  <div style={{ display: "flex", fontSize: 14, letterSpacing: 1, color: C.muted }}>{n.source.toUpperCase()}</div>
                  <div style={{ display: "flex", width: "100%", fontSize: 19, lineHeight: 1.3, color: C.ink, marginTop: 3, maxHeight: 50, overflow: "hidden" }}>
                    {n.title}
                  </div>
                </div>
              ))}
            </div>
          </Section>
        </div>
        <div style={{ display: "flex", width: 463 }}>
          <Section title={t.points}>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {copy.points.map((p, i) => (
                <div key={i} style={{ display: "flex", width: "100%", fontSize: 19, lineHeight: 1.35, color: C.ink }}>
                  <span style={{ display: "flex", width: 22, color: C.neon, fontWeight: 700 }}>{i + 1}</span>
                  <span style={{ display: "flex", width: 441 }}>{p}</span>
                </div>
              ))}
            </div>
          </Section>
        </div>
      </div>

      {/* Footer pinned to the bottom */}
      <div style={{ display: "flex", flexDirection: "column", marginTop: "auto", paddingTop: 18, borderTop: `1px solid ${C.edge}` }}>
        <div style={{ display: "flex", fontSize: 15, color: C.muted }}>{t.sources}</div>
        <div style={{ display: "flex", fontSize: 15, color: C.muted, marginTop: 4 }}>
          {copy.engine ? t.byAi(copy.engine) : t.byTemplate}
        </div>
      </div>
    </div>
  );
}
