import { requireEnv } from "./env";

const NOTION_API = "https://api.notion.com/v1";
const NOTION_VERSION = "2025-09-03";

type RichText = { plain_text: string };

/** 読み上げに必要な最小限のブロック情報 */
export type SimpleBlock = {
  type: string;
  text: string;
  depth: number;
};

export type DigestPage = {
  id: string;
  title: string;
  highlight: string;
  blocks: SimpleBlock[];
};

async function notionFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${NOTION_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${requireEnv("NOTION_TOKEN")}`,
      "Notion-Version": NOTION_VERSION,
      "Content-Type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Notion API エラー (${res.status} ${path}): ${body}`);
  }
  return res.json() as Promise<T>;
}

function joinRichText(items: RichText[] | undefined): string {
  return (items ?? []).map((t) => t.plain_text).join("").trim();
}

type PageProperties = Record<
  string,
  { type: string; title?: RichText[]; rich_text?: RichText[] }
>;

function propertyText(props: PageProperties, name: string): string {
  const prop = props[name];
  if (!prop) return "";
  if (prop.type === "title") return joinRichText(prop.title);
  if (prop.type === "rich_text") return joinRichText(prop.rich_text);
  return "";
}

/** 「日付」プロパティが指定日のページを探す。なければ null */
export async function findDigestPage(isoDate: string) {
  const dataSourceId = requireEnv("NOTION_DATA_SOURCE_ID");
  const result = await notionFetch<{
    results: { id: string; properties: PageProperties }[];
  }>(`/data_sources/${dataSourceId}/query`, {
    method: "POST",
    body: JSON.stringify({
      filter: { property: "日付", date: { equals: isoDate } },
      page_size: 1,
    }),
  });
  const page = result.results[0];
  if (!page) return null;
  return {
    id: page.id,
    title: propertyText(page.properties, "タイトル"),
    highlight: propertyText(page.properties, "ハイライト"),
  };
}

type RawBlock = {
  id: string;
  type: string;
  has_children: boolean;
  [key: string]: unknown;
};

/** 子ブロックをすべて（ページ送りしながら）取得する */
async function listChildren(blockId: string): Promise<RawBlock[]> {
  const blocks: RawBlock[] = [];
  let cursor: string | undefined;
  do {
    const query = new URLSearchParams({ page_size: "100" });
    if (cursor) query.set("start_cursor", cursor);
    const res = await notionFetch<{
      results: RawBlock[];
      has_more: boolean;
      next_cursor: string | null;
    }>(`/blocks/${blockId}/children?${query}`);
    blocks.push(...res.results);
    cursor = res.has_more ? (res.next_cursor ?? undefined) : undefined;
  } while (cursor);
  return blocks;
}

/** 文章を持つブロックの種類 */
const TEXT_BLOCK_TYPES = new Set([
  "paragraph",
  "heading_1",
  "heading_2",
  "heading_3",
  "bulleted_list_item",
  "numbered_list_item",
  "to_do",
  "toggle",
  "quote",
  "callout",
]);

/** 読み上げても意味のない子ブロックはたどらない */
const SKIP_CHILDREN_TYPES = new Set(["child_page", "child_database", "synced_block"]);

async function flattenBlocks(blockId: string, depth: number): Promise<SimpleBlock[]> {
  const out: SimpleBlock[] = [];
  for (const block of await listChildren(blockId)) {
    if (TEXT_BLOCK_TYPES.has(block.type)) {
      const body = block[block.type] as { rich_text?: RichText[] } | undefined;
      const text = joinRichText(body?.rich_text);
      if (text) out.push({ type: block.type, text, depth });
    } else if (block.type === "divider") {
      out.push({ type: "divider", text: "", depth });
    }
    if (block.has_children && !SKIP_CHILDREN_TYPES.has(block.type) && depth < 3) {
      out.push(...(await flattenBlocks(block.id, depth + 1)));
    }
  }
  return out;
}

export async function fetchDigest(isoDate: string): Promise<DigestPage | null> {
  const page = await findDigestPage(isoDate);
  if (!page) return null;
  const blocks = await flattenBlocks(page.id, 0);
  return { ...page, blocks };
}
