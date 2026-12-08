import { applyReadings } from "./readings";
import { spokenDate } from "./date";
import type { DigestPage, SimpleBlock } from "./notion";

/** 読み上げる1かたまりと、その後に入れる「間」 */
export type ScriptPart = {
  text: string;
  pauseAfterMs: number;
};

const PAUSE = {
  sentence: 300,
  item: 700,
  subheading: 900,
  section: 1400,
};

const URL_PATTERN = /https?:\/\/\S+/g;

/** 1行を読み上げ用に整える。読む必要がない行は空文字を返す */
export function cleanLine(raw: string): string {
  let text = raw.trim();

  // 出典の行やURLだけの行は読まない
  if (/^(出典|ソース|参考|リンク)\s*[：:]/.test(text)) return "";
  text = text.replace(URL_PATTERN, "").trim();
  if (!text) return "";

  // 関係度の星は読まず、ラベルだけ残す（例: 「★★★ すぐ使える」→「すぐ使える」）
  text = text.replace(/[★☆]+\s*/g, "");

  // Markdown 記号や装飾を取り除く
  text = text
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[*_`#>|]/g, "")
    .replace(/^[-・•]\s*/, "")
    .replace(/[（(]\s*[）)]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  // 「一言でいうと：」のようなコロンは読点にしたほうが自然に聞こえる
  text = text
    .replace(/\s*[：:]\s*/g, "、")
    .replace(/([？?！!])、/g, "$1")
    // 「くわしく：」のようにラベルだけの行は、読点で終わらせない
    .replace(/、$/, "");

  // 文末に句点がなければ付けて、文の区切りを分かりやすくする
  if (text && !/[。！？!?」』）)]$/.test(text)) text += "。";

  return applyReadings(text);
}

function pauseFor(block: SimpleBlock): number {
  switch (block.type) {
    case "heading_1":
    case "heading_2":
      return PAUSE.section;
    case "heading_3":
      return PAUSE.subheading;
    case "bulleted_list_item":
    case "numbered_list_item":
    case "to_do":
      return PAUSE.item;
    default:
      return PAUSE.item;
  }
}

/** Notion のページを、頭から順に読み上げる原稿にする */
export function buildScript(page: DigestPage, isoDate: string): ScriptPart[] {
  const parts: ScriptPart[] = [
    {
      text: `おはようございます。${spokenDate(isoDate)}の、エーアイ開発ニュースです。`,
      pauseAfterMs: PAUSE.subheading,
    },
  ];

  if (page.highlight) {
    const highlight = cleanLine(page.highlight);
    if (highlight) {
      parts.push({ text: `今日のハイライトです。${highlight}`, pauseAfterMs: PAUSE.section });
    }
  }

  for (const block of page.blocks) {
    if (block.type === "divider") {
      const last = parts[parts.length - 1];
      if (last) last.pauseAfterMs = Math.max(last.pauseAfterMs, PAUSE.section);
      continue;
    }
    const text = cleanLine(block.text);
    if (!text) continue;

    // 見出しの前にも間を入れて、話題が変わったことを分かりやすくする
    if (block.type.startsWith("heading")) {
      const last = parts[parts.length - 1];
      if (last) last.pauseAfterMs = Math.max(last.pauseAfterMs, pauseFor(block));
    }
    parts.push({ text, pauseAfterMs: pauseFor(block) });
  }

  parts.push({
    text: "今日のニュースは以上です。今日も良い一日をお過ごしください。",
    pauseAfterMs: 0,
  });
  return parts;
}

/** 確認用：原稿をテキストにする */
export function scriptToText(parts: ScriptPart[]): string {
  return parts
    .map((p) => (p.pauseAfterMs >= PAUSE.section ? `${p.text}\n` : p.text))
    .join("\n");
}

export const SCRIPT_PAUSE = PAUSE;
