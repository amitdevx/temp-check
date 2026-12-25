import { limits } from "./common";
import type { PasswordOptions } from "./password";
const common = new Set(
  "password password1 password123 password1234 password12345 password123456 password1234567 password12345678 passwordpassword 12345678 123456789 1234567890 123456789012345 1234567890123456 123456789123456789 qwerty123 qwertyuiop qwertyuiopasdfgh iloveyou letmein welcome1 changeme admin123".split(
    " ",
  ),
);
export function passwordIssues(v: unknown, o: PasswordOptions = {}) {
  const min = o.minLength ?? (o.authentication === "mfa" ? 8 : 15),
    max = o.maxLength ?? 256,
    bytes = o.maxBytes ?? 1024;
  limits(min, max);
  limits(1, bytes);
  if (typeof v !== "string") return ["INVALID_PASSWORD"];
  if (
    v.length > max * 2 ||
    [...v].length > max ||
    new TextEncoder().encode(v).length > bytes
  )
    return ["PASSWORD_TOO_LONG"];
  const reasons: string[] = [];
  if ([...v].length < min) reasons.push("PASSWORD_TOO_SHORT");
  if (/[\p{Cc}\p{Cs}]/u.test(v)) reasons.push("INVALID_CHARACTER");
  if (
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
