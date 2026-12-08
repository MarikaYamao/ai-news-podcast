/** 日本時間での今日の日付を YYYY-MM-DD で返す */
export function todayInTokyo(now: Date = new Date()): string {
  // en-CA ロケールは YYYY-MM-DD 形式で出力される
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

/** 読み上げ用の日付。例: 2026-12-09 → 「12月9日、水曜日」 */
export function spokenDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const weekday = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    weekday: "long",
  }).format(new Date(Date.UTC(y, m - 1, d, 3)));
  return `${m}月${d}日、${weekday}`;
}
