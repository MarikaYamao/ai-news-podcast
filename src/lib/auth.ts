import { timingSafeEqual } from "node:crypto";
import { requireEnv } from "./env";

/** URL に含まれた秘密の文字列が正しいかを確かめる */
export function isValidFeedToken(token: string): boolean {
  const expected = Buffer.from(requireEnv("FEED_TOKEN"));
  const actual = Buffer.from(token);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
