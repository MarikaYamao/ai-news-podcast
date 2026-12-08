import { isValidFeedToken } from "@/lib/auth";
import { optionalEnv, requireEnv } from "@/lib/env";
import { listEpisodes } from "@/lib/episodes";
import { buildPodcastRss } from "@/lib/rss";

export const dynamic = "force-dynamic";

/** ポッドキャストアプリに登録する URL: https://<サイト>/feed/<FEED_TOKEN> */
export async function GET(_req: Request, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  if (!isValidFeedToken(token)) {
    return new Response("Not Found", { status: 404 });
  }

  const siteUrl = requireEnv("SITE_URL").replace(/\/$/, "");
  const xml = buildPodcastRss({
    episodes: await listEpisodes(30),
    feedUrl: `${siteUrl}/feed/${token}`,
    siteUrl,
    coverUrl: optionalEnv("PODCAST_COVER_URL"),
  });

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "private, max-age=300",
    },
  });
}
