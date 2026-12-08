import type { SimpleBlock } from "../src/lib/notion";

/**
 * 確認用：Markdown を Notion のブロックに近い形に変換する。
 * Notion API の plain_text と同じく、リンクは文字だけ、装飾は取り除く。
 */
export function markdownToBlocks(markdown: string): SimpleBlock[] {
  const blocks: SimpleBlock[] = [];
  for (const rawLine of markdown.split("\n")) {
    if (!rawLine.trim()) continue;
    const depth = Math.floor((rawLine.match(/^ */)?.[0].length ?? 0) / 2);
    let line = rawLine.trim();
    let type = "paragraph";
    if (line === "---") {
      blocks.push({ type: "divider", text: "", depth });
      continue;
    }
    const heading = line.match(/^(#{1,3})\s+(.*)$/);
    if (heading) {
      type = `heading_${heading[1].length}`;
      line = heading[2];
    } else if (/^[-*]\s+/.test(line)) {
      type = "bulleted_list_item";
      line = line.replace(/^[-*]\s+/, "");
    } else if (/^\d+\.\s+/.test(line)) {
      type = "numbered_list_item";
      line = line.replace(/^\d+\.\s+/, "");
    }
    const text = line
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
      .replace(/<[^>]+>/g, "")
      .replace(/`/g, "");
    blocks.push({ type, text, depth });
  }
  return blocks;
}
