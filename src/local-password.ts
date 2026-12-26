import { limits } from "./common";
export interface PasswordPolicy {
  minLength?: number;
  maxLength?: number;
  maxBytes?: number;
  authentication?: "single-factor" | "mfa";
  blockedPasswords?: string[];
  context?: { username?: string; email?: string; applicationName?: string };
}
export interface LocalPasswordOptions extends PasswordPolicy {
  checkBreached?: false;
  verifyReuse?: never;
  lookupRange?: never;
  timeoutMs?: never;
}
const common = new Set(
  "password password1 password123 password1234 password12345 password123456 password1234567 password12345678 passwordpassword 12345678 123456789 1234567890 123456789012345 1234567890123456 123456789123456789 qwerty123 qwertyuiop qwertyuiopasdfgh iloveyou letmein welcome1 changeme admin123".split(
    " ",
  ),
);
const encoder = new TextEncoder();
export function checkLocalPolicy(v: unknown, o: PasswordPolicy = {}) {
  const min = o.minLength ?? (o.authentication === "mfa" ? 8 : 15),
    max = o.maxLength ?? 256,
    bytes = o.maxBytes ?? 1024;
  limits(min, max);
  limits(1, bytes);
  if (typeof v !== "string") return ["INVALID_PASSWORD"];
  if (v.length > max * 2 || v.length > bytes) return ["PASSWORD_TOO_LONG"];
  const length = [...v].length;
  if (length > max || encoder.encode(v).length > bytes)
    return ["PASSWORD_TOO_LONG"];
  const reasons: string[] = [];
  if (length < min) reasons.push("PASSWORD_TOO_SHORT");
  if (/[\p{Cc}\p{Cs}]/u.test(v)) reasons.push("INVALID_CHARACTER");
  if (
    /^\s+$/u.test(v) ||
    /^(.)\1+$/su.test(v) ||
    common.has(v.toLowerCase()) ||
    o.blockedPasswords?.includes(v)
  )
    reasons.push("COMMON_PASSWORD");
  const c = o.context;
  if (
    [c?.username, c?.email, c?.email?.split("@")[0], c?.applicationName].some(
      (s) => s && s.toLowerCase() === v.toLowerCase(),
    )
  )
    reasons.push("CONTEXT_PASSWORD");
  return reasons;
}

/** Synchronous checks performed entirely on the supplied input and policy. */
export const passwordIssues: (
  v: unknown,
  o?: LocalPasswordOptions,
) => string[] = checkLocalPolicy;
