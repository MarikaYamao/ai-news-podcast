import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildScript, cleanLine } from "./script";
import { chunkScript } from "./tts";
import { applyReadings } from "./readings";
import { spokenDate } from "./date";
import { buildPodcastRss } from "./rss";
import { markdownToBlocks } from "../../scripts/markdown-blocks";

test("出典の行とURLは読まない", () => {
  assert.equal(cleanLine("出典：Next.js 16.5"), "");
  assert.equal(cleanLine("https://example.com"), "");
  assert.equal(cleanLine("詳しくは https://example.com を見てください"), "詳しくは を見てください。");
});

test("星マークは読まずにラベルだけ残す", () => {
  assert.equal(cleanLine("関係度：★★★ すぐ使える"), "関係度、すぐ使える。");
  assert.equal(cleanLine("★★★ すぐ使える"), "すぐ使える。");
});

test("ラベルだけの行や疑問符のあとの読点を整える", () => {
  assert.equal(cleanLine("くわしく："), "くわしく。");
  assert.equal(cleanLine("開発でどう使える？：試してみましょう"), "開発でどう使える？試してみましょう。");
});

test("英語の製品名を読み仮名にする", () => {
  assert.equal(applyReadings("Claude CodeとNext.jsでMCPを使う"), "クロードコードとネクストジェイエスでエムシーピーを使う");
  // 単語の一部にはヒットしない
  assert.equal(applyReadings("MCPServer"), "MCPServer");
  assert.equal(applyReadings("やAGENTS.mdにも"), "やエージェンツ・エムディーにも");
});

test("日付を読み上げ用にする", () => {
  assert.equal(spokenDate("2026-12-09"), "12月9日、水曜日");
});

test("サンプルのダイジェストから原稿を作れる", () => {
  const blocks = markdownToBlocks(readFileSync("fixtures/sample-digest.md", "utf8"));
  const script = buildScript({ id: "x", title: "t", highlight: "今日のハイライト", blocks }, "2026-12-08");
  const all = script.map((p) => p.text).join("");
  assert.match(all, /^おはようございます。12月8日、火曜日の/);
  assert.ok(!all.includes("http"), "URLが残っている");
  assert.ok(!all.includes("★"), "星マークが残っている");
  assert.ok(!all.includes("出典"), "出典が残っている");
  assert.match(all, /今日のニュースは以上です/);
});

test("長い原稿は5000バイト未満のかたまりに分かれ、順番も保たれる", () => {
  const long = Array.from({ length: 400 }, (_, i) => ({
    text: `これは${i}番目の、少し長めのテスト用の文章です。`,
    pauseAfterMs: 500,
  }));
  const chunks = chunkScript(long);
  assert.ok(chunks.length > 1);
  for (const c of chunks) {
    assert.ok(new TextEncoder().encode(c).length <= 4500);
    assert.ok(c.startsWith("<speak>") && c.endsWith("</speak>"));
  }
  const joined = chunks.join("");
  assert.ok(joined.indexOf("これは0番目") < joined.indexOf("これは399番目"));
});

test("句点のない極端に長い文も分割される", () => {
  const chunks = chunkScript([{ text: "あ".repeat(5000), pauseAfterMs: 0 }]);
  for (const c of chunks) assert.ok(new TextEncoder().encode(c).length <= 4500);
  assert.equal(chunks.join("").replace(/<[^>]+>/g, "").length, 5000);
});

test("SSMLの特殊文字はエスケープされる", () => {
  const [chunk] = chunkScript([{ text: "A&B <tag>", pauseAfterMs: 0 }]);
  assert.equal(chunk, "<speak>A&amp;B &lt;tag&gt;</speak>");
});

test("RSSにエピソードが入る", () => {
  const xml = buildPodcastRss({
    episodes: [
      {
        date: "2026-12-08",
        title: "AI開発ニュース 2026-12-08",
        highlight: "Next.js & AI",
        audioUrl: "https://blob.example.com/audio/2026-12-08-abc.mp3",
        audioBytes: 1234,
        durationSeconds: 754,
        createdAt: "2026-12-07T22:31:00.000Z",
      },
    ],
    feedUrl: "https://example.com/feed/secret",
    siteUrl: "https://example.com",
  });
  assert.match(xml, /<enclosure url="https:\/\/blob\.example\.com\/audio\/2026-12-08-abc\.mp3" length="1234" type="audio\/mpeg"\/>/);
  assert.match(xml, /<itunes:duration>12:34<\/itunes:duration>/);
  assert.match(xml, /Next\.js &amp; AI/);
  assert.match(xml, /<pubDate>Mon, 07 Dec 2026 22:30:00 GMT<\/pubDate>/);
});
