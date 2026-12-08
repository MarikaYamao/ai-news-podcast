import { list, put } from "@vercel/blob";

/**
 * エピソードの保存場所（Vercel Blob）。
 * - 音声:   audio/YYYY-MM-DD-<ランダム>.mp3
 * - 情報:   episodes/YYYY-MM-DD-<ランダム>.json
 * ファイル名にランダムな文字列が付くので、URLを推測されることはありません。
 * URLは、秘密のトークン付きのフィードからしか分からないようになっています。
 */
export type Episode = {
  date: string;
  title: string;
  highlight: string;
  audioUrl: string;
  audioBytes: number;
  durationSeconds: number;
  createdAt: string;
};

const EPISODE_PREFIX = "episodes/";

/** すでにその日のエピソードがあるか */
export async function episodeExists(date: string): Promise<boolean> {
  const { blobs } = await list({ prefix: `${EPISODE_PREFIX}${date}-`, limit: 1 });
  return blobs.length > 0;
}

export async function saveEpisode(
  meta: Omit<Episode, "audioUrl" | "audioBytes" | "createdAt">,
  audio: Uint8Array,
): Promise<Episode> {
  const audioBlob = await put(`audio/${meta.date}.mp3`, Buffer.from(audio), {
    access: "public",
    addRandomSuffix: true,
    contentType: "audio/mpeg",
  });
  const episode: Episode = {
    ...meta,
    audioUrl: audioBlob.url,
    audioBytes: audio.byteLength,
    createdAt: new Date().toISOString(),
  };
  await put(`${EPISODE_PREFIX}${meta.date}.json`, JSON.stringify(episode), {
    access: "public",
    addRandomSuffix: true,
    contentType: "application/json",
  });
  return episode;
}

/** 新しい順にエピソードを返す */
export async function listEpisodes(limit = 30): Promise<Episode[]> {
  type Meta = { pathname: string; url: string; uploadedAt: Date };
  const metas: Meta[] = [];
  let cursor: string | undefined;
  do {
    const res = await list({ prefix: EPISODE_PREFIX, cursor, limit: 1000 });
    metas.push(...res.blobs);
    cursor = res.hasMore ? res.cursor : undefined;
  } while (cursor);

  // 同じ日付が複数ある場合（再生成したときなど）は、あとから作ったものを優先する
  const latestByDate = new Map<string, Meta>();
  const byUploadTime = metas.sort(
    (a, b) => new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime(),
  );
  for (const blob of byUploadTime) {
    const date = blob.pathname.slice(EPISODE_PREFIX.length, EPISODE_PREFIX.length + 10);
    latestByDate.set(date, blob);
  }

  const targets = [...latestByDate.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .slice(0, limit);

  const episodes = await Promise.all(
    targets.map(async ([, blob]) => {
      const res = await fetch(blob.url, { cache: "no-store" });
      return res.ok ? ((await res.json()) as Episode) : null;
    }),
  );
  return episodes
    .filter((e): e is Episode => e !== null)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}
