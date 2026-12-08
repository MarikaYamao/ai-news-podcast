/**
 * 読み上げ原稿を、音声にする前に確認するためのスクリプト。
 *
 *   npm run preview-script -- 2026-12-09          … Notion から取得（.env.local が必要）
 *   npm run preview-script -- fixtures/sample-digest.md  … 手元の Markdown から作る
 *   npm run preview-script -- 2026-12-09 --audio  … 実際に音声化して preview-YYYY-MM-DD.mp3 に保存
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { buildScript, scriptToText } from "../src/lib/script";
import { chunkScript, estimateDurationSeconds, synthesizeScript } from "../src/lib/tts";
import { isIsoDate, todayInTokyo } from "../src/lib/date";
import { markdownToBlocks } from "./markdown-blocks";

function loadEnvFile(path: string) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

async function main() {
  loadEnvFile(".env.local");
  const args = process.argv.slice(2);
  const target = args.find((a) => !a.startsWith("--")) ?? todayInTokyo();
  const withAudio = args.includes("--audio");

  let date = todayInTokyo();
  let page;
  if (isIsoDate(target)) {
    date = target;
    const { fetchDigest } = await import("../src/lib/notion");
    page = await fetchDigest(date);
    if (!page) {
      console.error(`${date} のダイジェストが Notion に見つかりませんでした`);
      process.exit(1);
    }
  } else {
    page = {
      id: "local",
      title: "ローカル確認",
      highlight: "",
      blocks: markdownToBlocks(readFileSync(target, "utf8")),
    };
  }

  const script = buildScript(page, date);
  const text = scriptToText(script);
  const chunks = chunkScript(script);
  console.log(text);
  console.log("\n----");
  console.log(`文字数: ${text.length} / TTS リクエスト数: ${chunks.length}`);

  if (withAudio) {
    const audio = await synthesizeScript(script);
    const file = `preview-${date}.mp3`;
    writeFileSync(file, audio);
    console.log(`保存しました: ${file}（約${Math.round(estimateDurationSeconds(audio.byteLength) / 60)}分）`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
