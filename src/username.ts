import reserved from "./data/reserved-words.json";
import blocked from "./data/blocked-words.json";
import { decision, limits, bounded } from "./common";
let confusables: Record<string, string> | undefined;
const leet: Record<string, string> = {
  "4": "a",
  "@": "a",
  "3": "e",
  "1": "i",
  "!": "i",
  "0": "o",
  "5": "s",
  $: "s",
  "7": "t",
  "8": "b",
};
const routes =
  "login logout signup register settings api assets static profile account dashboard payments checkout privacy terms help contact search explore auth oauth notifications password reset".split(
    " ",
  );
export function normalizeUsername(s: string) {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\p{Cf}_\s.-]/gu, "")
    .replace(/[4@31!05$78]/g, (x) => leet[x]);
}
export function skeleton(s: string) {
  const table: Record<string, string> =
    (confusables ??= require("./data/confusables.json"));
  return Array.from(normalizeUsername(s).normalize("NFD"), (x) => table[x] ?? x)
    .join("")
    .normalize("NFD");
}
export interface UsernameOptions {
  minLength?: number;
  maxLength?: number;
  unicode?: boolean;
  checkLength?: boolean;
  checkPattern?: boolean;
  reservedWords?: string[];
  extraReservedWords?: string[];
  protectedNames?: string[];
  blockedWords?: string[];
  extraBlockedWords?: string[];
  availability?: (key: string, signal: AbortSignal) => Promise<boolean>;
  timeoutMs?: number;
}
function inspect(v: unknown, o: UsernameOptions) {
  const min = o.minLength ?? 3,
    max = o.maxLength ?? 30;
  limits(min, max);
  if (typeof v !== "string" || !v || v.length > 512) return "INVALID_USERNAME";
  const name = v.normalize("NFKC");
  if (
    o.checkLength !== false &&
    ([...name].length < min || [...name].length > max)
  )
    return "USERNAME_LENGTH";
  if (/\p{Default_Ignorable_Code_Point}/u.test(v)) return "INVISIBLE_CHARACTER";
  const valid = o.unicode
    ? /^[\p{L}\p{N}][\p{L}\p{N}\p{M}_-]*$/u
    : /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/;
  if (!valid.test(o.unicode ? name : v)) return "USERNAME_CHARSET";
  const key = skeleton(name);
  if (
    [
      ...(o.reservedWords ?? [...reserved, ...routes]),
      ...(o.extraReservedWords ?? []),
    ].some((w) => skeleton(w) === key)
  )
    return "RESERVED_USERNAME";
  if (o.protectedNames?.some((w) => skeleton(w) === key))
    return "PROTECTED_NAME";
  if (
    [...(o.blockedWords ?? blocked), ...(o.extraBlockedWords ?? [])].some(
      (w) => normalizeUsername(w) === normalizeUsername(name),
    )
  )
    return "BLOCKED_WORD";
  if (
    o.checkPattern !== false &&
    (/^(.)\1+$/u.test(name) || /[_-]{3}/.test(name))
  )
    return "USERNAME_PATTERN";
}
export function isAbusedUsername(v: unknown, o: UsernameOptions = {}) {
  const reason = inspect(v, o);
  return { flagged: !!reason, reason, source: reason ? "local" : undefined };
}
export async function checkUsername(v: unknown, o: UsernameOptions = {}) {
  let reason = inspect(v, o);
  if (!reason && o.availability) {
    const key = (v as string).normalize("NFKC").toLowerCase();
    try {
      const available = await bounded(
        (s) => o.availability!(key, s),
        o.timeoutMs,
      );
      if (typeof available !== "boolean") throw Error();
      if (!available) reason = "USERNAME_TAKEN";
    } catch {
      reason = "AVAILABILITY_UNAVAILABLE";
    }
  }
  return {
    valid: !reason,
    reasons: reason ? [reason] : [],
    decision: decision(
      reason === "AVAILABILITY_UNAVAILABLE"
        ? "retry"
        : reason
          ? "block"
          : "allow",
    ),
  };
}
