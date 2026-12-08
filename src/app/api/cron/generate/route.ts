import { NextResponse, type NextRequest } from "next/server";
import { isIsoDate, todayInTokyo } from "@/lib/date";
import { requireEnv } from "@/lib/env";
import { generateEpisode } from "@/lib/generate";

// 音声合成に時間がかかるため、関数の実行時間の上限を延ばす
export const maxDuration = 300;
export const dynamic = "force-dynamic";

/**
 * Vercel Cron から毎朝呼ばれる。
 * 手動で試すときは:
 *   curl -H "Authorization: Bearer $CRON_SECRET" "https://<サイト>/api/cron/generate?date=2026-12-09&force=1"
 */
export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${requireEnv("CRON_SECRET")}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const dateParam = req.nextUrl.searchParams.get("date");
  const date = dateParam ?? todayInTokyo();
  if (!isIsoDate(date)) {
    return NextResponse.json({ error: "date は YYYY-MM-DD で指定してください" }, { status: 400 });
  }
  const force = req.nextUrl.searchParams.get("force") === "1";

  try {
    const result = await generateEpisode(date, { force });
    return NextResponse.json({ date, ...result });
  } catch (error) {
    console.error("エピソードの生成に失敗しました", error);
    return NextResponse.json(
      { date, status: "error", message: error instanceof Error ? error.message : String(error) },
      { status: 500 },
    );
  }
}
