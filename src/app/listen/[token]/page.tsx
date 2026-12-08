import { notFound } from "next/navigation";
import { isValidFeedToken } from "@/lib/auth";
import { requireEnv } from "@/lib/env";
import { listEpisodes } from "@/lib/episodes";

export const dynamic = "force-dynamic";

function minutes(seconds: number): string {
  return `約${Math.max(1, Math.round(seconds / 60))}分`;
}

/** ブラウザで直接聞くためのページ: https://<サイト>/listen/<FEED_TOKEN> */
export default async function ListenPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!isValidFeedToken(token)) notFound();

  const episodes = await listEpisodes(14);
  const feedUrl = `${requireEnv("SITE_URL").replace(/\/$/, "")}/feed/${token}`;

  return (
    <main style={{ maxWidth: 560, margin: "0 auto", padding: "32px 16px 64px" }}>
      <h1 style={{ fontSize: 22, marginBottom: 4 }}>AI開発ニュース</h1>
      <p style={{ marginTop: 0, color: "#666", fontSize: 14 }}>毎朝7時半ごろに更新されます</p>

      {episodes.length === 0 && <p>まだエピソードがありません。</p>}

      {episodes.map((ep) => (
        <section
          key={`${ep.date}-${ep.createdAt}`}
          style={{
            background: "#fff",
            borderRadius: 12,
            padding: 16,
            margin: "16px 0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
          }}
        >
          <h2 style={{ fontSize: 17, margin: "0 0 4px" }}>{ep.title}</h2>
          <p style={{ fontSize: 13, color: "#666", margin: "0 0 8px" }}>
            {ep.date}・{minutes(ep.durationSeconds)}
          </p>
          {ep.highlight && <p style={{ fontSize: 14, margin: "0 0 12px" }}>{ep.highlight}</p>}
          <audio controls preload="none" src={ep.audioUrl} style={{ width: "100%" }} />
        </section>
      ))}

      <details style={{ marginTop: 32, fontSize: 13, color: "#555" }}>
        <summary>ポッドキャストアプリに登録するURL</summary>
        <p style={{ wordBreak: "break-all" }}>{feedUrl}</p>
      </details>
    </main>
  );
}
