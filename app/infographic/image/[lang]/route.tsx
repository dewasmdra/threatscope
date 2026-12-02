import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { InfographicCard, CARD } from "@/components/infographic-card";
import { getInfographicCopy, getInfographicData, INFOGRAPHIC_LOCALES } from "@/lib/infographic";
import type { SummaryLocale } from "@/lib/report-summary";

// Rendered per request from cached data (the NVD window and the AI copy each have their own
// cache), so a build never waits on an NVD walk or a model. The CDN holds the PNG briefly.
export const dynamic = "force-dynamic";
// A cold NVD walk plus the AI copy can take most of a minute.
export const maxDuration = 60;

const fonts = Promise.all(
  [
    ["Geist", "Geist-Regular.ttf", 400],
    ["Geist", "Geist-SemiBold.ttf", 600],
    ["Geist", "Geist-Bold.ttf", 700],
    ["Geist Mono", "GeistMono-Medium.ttf", 500],
  ].map(async ([name, file, weight]) => ({
    name: name as string,
    data: await readFile(join(process.cwd(), "assets/fonts", file as string)),
    weight: weight as 400 | 500 | 600 | 700,
    style: "normal" as const,
  })),
);

export async function GET(_req: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!(INFOGRAPHIC_LOCALES as readonly string[]).includes(lang)) {
    return new Response("Not found", { status: 404 });
  }
  const locale = lang as SummaryLocale;

  const data = await getInfographicData();
  const copy = await getInfographicCopy(data, locale);

  return new ImageResponse(<InfographicCard data={data} copy={copy} locale={locale} />, {
    ...CARD,
    fonts: await fonts,
    headers: {
      "Cache-Control": "public, max-age=0, s-maxage=900, stale-while-revalidate=3600",
      "Content-Disposition": `inline; filename="threatscope-infografis-${data.day}-${locale}.png"`,
    },
  });
}
