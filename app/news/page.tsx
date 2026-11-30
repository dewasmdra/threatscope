import type { Metadata } from "next";
import { getNews } from "@/lib/sources/news";
import { getKev } from "@/lib/sources/kev";
import { buildDailySummaries } from "@/lib/news-ai";
import { NewsSummary } from "@/components/news-summary";
import { SectionHeading, SourceStatus } from "@/components/ui";
import NewsList from "@/components/NewsList";

export const revalidate = 900;

// Regenerating this page waits on the AI executive summaries (up to 45s, see lib/news-ai.ts).
// Under a short platform default the regeneration is killed and the stale template-only page is
// served indefinitely, so raise the cap the same way the report routes do.
export const maxDuration = 60;

export const metadata: Metadata = {
  title: "Intel News",
  description: "Security headlines aggregated from leading independent security newsrooms.",
};

export default async function NewsPage() {
  // The summary needs every story from today and yesterday, not just the 40 the list shows.
  const [res, kev] = await Promise.all([getNews(200), getKev()]);
  const stories = res.data.slice(0, 40);
  const summaries = await buildDailySummaries({
    news: res.data,
    feeds: res.feeds,
    kev: kev.ok ? kev.data.items : null,
  });

  return (
    <>
      <header className="rise mb-8">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <SourceStatus label="RSS aggregator" ok={res.ok} error={res.error} />
          {res.feeds.map((f) => (
            <SourceStatus key={f.name} label={f.name} ok={f.ok} error={f.error} />
          ))}
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">Intel news</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
          Headlines merged from independent security newsrooms and sorted newest first. Stories
          often surface breaches and campaigns days before they reach a CVE or KEV entry.
        </p>
      </header>

      <NewsSummary summaries={summaries} />

      <SectionHeading eyebrow="Feed" title={`${stories.length} recent stories`} />
      <NewsList items={stories} />
    </>
  );
}
