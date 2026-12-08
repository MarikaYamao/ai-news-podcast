import { optionalEnv, requireEnv } from "./env";
import type { ScriptPart } from "./script";

const TTS_ENDPOINT = "https://texttospeech.googleapis.com/v1/text:synthesize";

/**
 * Google TTS は1回のリクエストで送れる入力が 5000 バイトまで。
 * SSML のタグや日本語（1文字3バイト）を考慮して余裕を持たせる。
 */
const MAX_SSML_BYTES = 4500;

function byteLength(s: string): number {
  return new TextEncoder().encode(s).length;
}

function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function partToSsml(part: ScriptPart): string {
  const pause = part.pauseAfterMs > 0 ? `<break time="${part.pauseAfterMs}ms"/>` : "";
  return `${escapeXml(part.text)}${pause}`;
}

/** 長すぎる1かたまりを、句点の位置で分ける */
function splitLongPart(part: ScriptPart): ScriptPart[] {
  if (byteLength(partToSsml(part)) <= MAX_SSML_BYTES - 32) return [part];

  const sentences = part.text.match(/[^。！？!?]+[。！？!?]?/g) ?? [part.text];
  const out: ScriptPart[] = [];
  let buf = "";
  for (const sentence of sentences) {
    if (buf && byteLength(escapeXml(buf + sentence)) > MAX_SSML_BYTES - 64) {
      out.push({ text: buf, pauseAfterMs: 300 });
      buf = "";
    }
    // 句点がないまま極端に長い文は、文字数で機械的に切る
    if (byteLength(escapeXml(sentence)) > MAX_SSML_BYTES - 64) {
      for (let i = 0; i < sentence.length; i += 1000) {
        out.push({ text: sentence.slice(i, i + 1000), pauseAfterMs: 0 });
      }
      continue;
    }
    buf += sentence;
  }
  if (buf) out.push({ text: buf, pauseAfterMs: part.pauseAfterMs });
  else if (out.length) out[out.length - 1].pauseAfterMs = part.pauseAfterMs;
  return out;
}

/** 原稿を、1リクエストに収まる SSML のかたまりに分ける */
export function chunkScript(parts: ScriptPart[]): string[] {
  const chunks: string[] = [];
  let body = "";
  const wrap = (inner: string) => `<speak>${inner}</speak>`;

  for (const part of parts.flatMap(splitLongPart)) {
    const piece = partToSsml(part);
    if (body && byteLength(wrap(body + piece)) > MAX_SSML_BYTES) {
      chunks.push(wrap(body));
      body = "";
    }
    body += piece;
  }
  if (body) chunks.push(wrap(body));
  return chunks;
}

async function synthesizeChunk(ssml: string): Promise<Uint8Array> {
  const apiKey = requireEnv("GOOGLE_TTS_API_KEY");
  const voiceName = optionalEnv("GOOGLE_TTS_VOICE") ?? "ja-JP-Neural2-B";
  const speakingRate = Number(optionalEnv("GOOGLE_TTS_SPEAKING_RATE") ?? "1.1");

  const res = await fetch(`${TTS_ENDPOINT}?key=${encodeURIComponent(apiKey)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input: { ssml },
      voice: { languageCode: "ja-JP", name: voiceName },
      audioConfig: { audioEncoding: "MP3", speakingRate },
    }),
  });
  if (!res.ok) {
    throw new Error(`Google TTS エラー (${res.status}): ${await res.text()}`);
  }
  const json = (await res.json()) as { audioContent: string };
  return Uint8Array.from(Buffer.from(json.audioContent, "base64"));
}

/**
 * 原稿全体を音声化して、1つの MP3 にまとめる。
 * Google TTS の MP3 は同じ形式のフレームの連続なので、順番に連結すれば再生できる。
 */
export async function synthesizeScript(parts: ScriptPart[]): Promise<Uint8Array> {
  const chunks = chunkScript(parts);
  const audios: Uint8Array[] = [];
  // 順番を保ちつつ、少しずつ並列に処理する
  const CONCURRENCY = 3;
  for (let i = 0; i < chunks.length; i += CONCURRENCY) {
    const batch = chunks.slice(i, i + CONCURRENCY);
    audios.push(...(await Promise.all(batch.map(synthesizeChunk))));
  }
  const total = audios.reduce((n, a) => n + a.length, 0);
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const a of audios) {
    merged.set(a, offset);
    offset += a.length;
  }
  return merged;
}

/** Google TTS の MP3 は 32kbps。ファイルサイズから再生時間（秒）を見積もる */
export function estimateDurationSeconds(byteSize: number): number {
  return Math.round((byteSize * 8) / 32_000);
}
