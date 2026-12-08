/**
 * 音声合成が読み間違えやすい英語・略語の読み方辞書。
 * 聞いていて気になる読み方があれば、ここに追加してください。
 * 長い語から順に置き換えるので、順番は気にしなくて大丈夫です。
 */
export const READINGS: Record<string, string> = {
  "Claude Code": "クロードコード",
  Claude: "クロード",
  Anthropic: "アンスロピック",
  OpenAI: "オープンエーアイ",
  ChatGPT: "チャットジーピーティー",
  Codex: "コーデックス",
  Cursor: "カーソル",
  "GitHub Copilot": "ギットハブ・コパイロット",
  Copilot: "コパイロット",
  GitHub: "ギットハブ",
  Gemini: "ジェミニ",
  Google: "グーグル",
  Vercel: "バーセル",
  "Next.js": "ネクストジェイエス",
  React: "リアクト",
  TypeScript: "タイプスクリプト",
  JavaScript: "ジャバスクリプト",
  Notion: "ノーション",
  Devin: "デビン",
  Sonnet: "ソネット",
  Opus: "オーパス",
  Haiku: "ハイク",
  Fable: "フェイブル",
  Grok: "グロック",
  Turbopack: "ターボパック",
  "VS Code": "ブイエスコード",
  Slack: "スラック",
  Microsoft: "マイクロソフト",
  NVIDIA: "エヌビディア",
  Reddit: "レディット",
  "AGENTS.md": "エージェンツ・エムディー",
  "CLAUDE.md": "クロード・エムディー",
  "package.json": "パッケージ・ジェイソン",
  DeepSeek: "ディープシーク",
  Mistral: "ミストラル",
  "AI SDK": "エーアイ・エスディーケー",
  MCP: "エムシーピー",
  AI: "エーアイ",
  LLM: "エルエルエム",
  API: "エーピーアイ",
  SDK: "エスディーケー",
  CLI: "シーエルアイ",
  IDE: "アイディーイー",
  npm: "エヌピーエム",
  PR: "プルリク",
  UI: "ユーアイ",
  "v0": "ブイゼロ",
};

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const ENTRIES = Object.entries(READINGS).sort((a, b) => b[0].length - a[0].length);

const PATTERN = new RegExp(
  // 英数字の途中でヒットしないように前後を確認する
  `(?<![A-Za-z0-9])(${ENTRIES.map(([k]) => escapeRegExp(k)).join("|")})(?![A-Za-z0-9])`,
  "g",
);

export function applyReadings(text: string): string {
  const map = new Map(ENTRIES);
  return text.replace(PATTERN, (m) => map.get(m) ?? m);
}
