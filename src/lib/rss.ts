import type { Episode } from "./episodes";

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatDuration(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** ポッドキャスト用 RSS。配信日時は日本時間の朝7時半として扱う */
export function buildPodcastRss(params: {
  episodes: Episode[];
  feedUrl: string;
  siteUrl: string;
  coverUrl?: string;
}): string {
  const { episodes, feedUrl, siteUrl, coverUrl } = params;
  const title = "AI開発ニュース（毎朝ダイジェスト）";
  const description =
    "毎朝のAI・LLM開発ニュースを、聞き流せる音声でお届けする個人用ポッドキャストです。";

  const items = episodes
    .map((ep) => {
      const pubDate = new Date(`${ep.date}T07:30:00+09:00`).toUTCString();
      return `
    <item>
      <title>${escapeXml(ep.title)}</title>
      <description>${escapeXml(ep.highlight || ep.title)}</description>
      <itunes:summary>${escapeXml(ep.highlight || ep.title)}</itunes:summary>
      <enclosure url="${escapeXml(ep.audioUrl)}" length="${ep.audioBytes}" type="audio/mpeg"/>
      <guid isPermaLink="false">ai-news-${ep.date}-${escapeXml(ep.createdAt)}</guid>
      <pubDate>${pubDate}</pubDate>
      <itunes:duration>${formatDuration(ep.durationSeconds)}</itunes:duration>
      <itunes:explicit>false</itunes:explicit>
    </item>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"
  xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(title)}</title>
    <link>${escapeXml(siteUrl)}</link>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml"/>
    <language>ja</language>
    <description>${escapeXml(description)}</description>
    <itunes:author>AI開発ニュース</itunes:author>
    <itunes:summary>${escapeXml(description)}</itunes:summary>
    <itunes:explicit>false</itunes:explicit>
    <itunes:category text="Technology"/>
    <itunes:block>Yes</itunes:block>
    ${coverUrl ? `<itunes:image href="${escapeXml(coverUrl)}"/>` : ""}${items}
  </channel>
</rss>
`;
}
