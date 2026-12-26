import { createHash } from "node:crypto";
import { bounded, decision } from "./common";
import {
  checkLocalPolicy as local,
  type PasswordPolicy,
} from "./local-password";
export interface PasswordOptions extends PasswordPolicy {
  checkBreached?: boolean;
  timeoutMs?: number;
  verifyReuse?: (password: string, signal: AbortSignal) => Promise<boolean>;
  lookupRange?: (prefix: string, signal: AbortSignal) => Promise<string>;
}
async function range(prefix: string, signal: AbortSignal) {
  const res = await fetch("https://api.pwnedpasswords.com/range/" + prefix, {
    signal,
    headers: { "Add-Padding": "true" },
    redirect: "error",
  });
  if (res.status !== 200 || !res.body) throw Error();
  const reader = res.body.getReader();
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text;
    text += Buffer.from(value).toString("latin1");
    if (text.length > 200000) {
      await reader.cancel();
      throw Error();
    }
  }
}
async function breached(password: string, o: PasswordOptions) {
  // SHA-1 is required by the range protocol. Never use this digest for storage.
  const hash = createHash("sha1").update(password).digest("hex").toUpperCase();
  const response = await bounded(
    (s) => (o.lookupRange ?? range)(hash.slice(0, 5), s),
    o.timeoutMs,
  );
  if (response.length > 200000) throw Error();
  let found = false;
  for (const row of response.trim().split(/\r?\n/)) {
    if (!/^[A-F0-9]{35}:\d+$/i.test(row)) throw Error();
    const [suffix, count] = row.split(":");
    if (suffix.toUpperCase() === hash.slice(5) && Number(count) > 0)
      found = true;
  }
  return found;
}
export async function checkPassword(v: unknown, o: PasswordOptions = {}) {
  const reasons = local(v, o);
  let breach: "not_checked" | "compromised" | "not_found" | "unavailable" =
    "not_checked";
  let retry = false;
  if (!reasons.length && typeof v === "string") {
    if (o.verifyReuse) {
      try {
        const reused = await bounded((s) => o.verifyReuse!(v, s), o.timeoutMs);
        if (typeof reused !== "boolean") throw Error();
        if (reused) reasons.push("PASSWORD_REUSED");
      } catch {
        retry = true;
        reasons.push("HISTORY_UNAVAILABLE");
      }
    }
    if (!reasons.length && o.checkBreached) {
      try {
        breach = (await breached(v, o)) ? "compromised" : "not_found";
        if (breach === "compromised") reasons.push("COMPROMISED_PASSWORD");
      } catch {
        retry = true;
        breach = "unavailable";
        reasons.push("BREACH_UNAVAILABLE");
      }
    }
  }
  return {
    valid: !reasons.length,
    decision: decision(retry ? "retry" : reasons.length ? "block" : "allow"),
    breach,
    reasons,
  };
}
/** @deprecated Use `await checkPassword(value, options)` and read its decision. */
export function validatePassword(
  v: unknown,
  o: PasswordOptions & { checkBreached: true },
): Promise<boolean>;
/** @deprecated Use `await checkPassword(value, options)` and read its decision. */
export function validatePassword(
  v: unknown,
  o?: PasswordOptions & { checkBreached?: false; verifyReuse?: never },
): boolean;
/** @deprecated Use `await checkPassword(value, options)` and read its decision. */
export function validatePassword(
  v: unknown,
  o: PasswordOptions,
): boolean | Promise<boolean>;
export function validatePassword(v: unknown, o: PasswordOptions = {}) {
  return o.checkBreached || o.verifyReuse
    ? checkPassword(v, o).then((r) => r.valid)
    : !local(v, o).length;
}
/** @deprecated A character pool estimate only. Do not use for acceptance. */
export function calculateEntropy(v: string) {
  const size =
    Number(/[a-z]/.test(v)) * 26 +
    Number(/[A-Z]/.test(v)) * 26 +
    Number(/\d/.test(v)) * 10 +
    Number(/[^a-z0-9]/i.test(v)) * 32;
  return size ? v.length * Math.log2(size) : 0;
}
export class PasswordLengthError extends Error {}
