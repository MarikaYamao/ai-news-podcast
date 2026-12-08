import { episodeExists, saveEpisode, type Episode } from "./episodes";
import { fetchDigest } from "./notion";
import { buildScript } from "./script";
import { estimateDurationSeconds, synthesizeScript } from "./tts";

export type GenerateResult =
  | { status: "created"; episode: Episode }
  | { status: "skipped"; reason: "already_exists" | "no_digest_yet" };

/** 指定日のダイジェストを音声にして保存する。何度呼んでも二重には作らない */
export async function generateEpisode(
  date: string,
  options: { force?: boolean } = {},
): Promise<GenerateResult> {
  if (!options.force && (await episodeExists(date))) {
    return { status: "skipped", reason: "already_exists" };
  }

  const digest = await fetchDigest(date);
  if (!digest) {
    // 朝のダイジェスト作成がまだ終わっていない。次の Cron で再挑戦する
    return { status: "skipped", reason: "no_digest_yet" };
  }

  const script = buildScript(digest, date);
  const audio = await synthesizeScript(script);
  const episode = await saveEpisode(
    {
      date,
      title: digest.title || `AI開発ニュース ${date}`,
      highlight: digest.highlight,
      durationSeconds: estimateDurationSeconds(audio.byteLength),
    },
    audio,
  );
  return { status: "created", episode };
}
