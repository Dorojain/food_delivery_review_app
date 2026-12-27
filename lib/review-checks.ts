import "server-only";
import { query } from "./db";

const ABUSE = /\b(fuck\w*|shit\w*|bitch\w*|bastards?|assholes?|cunts?|chutiya\w*|madarchod\w*|bhenchod\w*|behenchod\w*)\b/i;
const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
const LINK = /\b(https?:\/\/|www\.)\S+/i;
const PHONE = /(?:\d[\s().-]*){10,}/;

export function looksLikeGibberish(text: string): boolean {
  if (/(.)\1{5,}/u.test(text.replace(/[.!?\s]/g, ""))) return true;
  // Only judge words in Latin letters, so reviews in Hindi, Kannada and so on pass.
  const words = text.match(/[a-z]+/gi) ?? [];
  return words.some((word) => word.length > 24 || /[^aeiouy]{7,}/i.test(word));
}

/**
 * Decides whether a comment goes live or waits for a moderator. Never looks at
 * the rating. If a check fails to run, the review is held.
 */
export async function shouldHold(comment: string | null): Promise<boolean> {
  if (!comment) return false;
  if ([ABUSE, EMAIL, LINK, PHONE].some((pattern) => pattern.test(comment))) return true;
  if (looksLikeGibberish(comment)) return true;
  // Short phrases such as "Great food" are repeated honestly, so only compare longer text.
  if (comment.length < 25) return false;
  const { rowCount } = await query(
    "SELECT 1 FROM reviews WHERE lower(comment) = lower($1) LIMIT 1",
    [comment],
  );
  return Boolean(rowCount);
}
