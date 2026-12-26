import { decision, Decision } from "./common";
// npm packs the sorted snapshot by suffix. Source checkouts use the flat list.
type DomainIndex = Record<string, string[]> | string[];
let domainIndex: DomainIndex | undefined;
function listedDisposable(domain: string) {
  domainIndex ??= require("./data/disposable-domains.json") as DomainIndex;
  let names: string[];
  let name = domain;
  if (Array.isArray(domainIndex)) {
    names = domainIndex;
  } else {
    const dot = domain.lastIndexOf(".");
    names = domainIndex[domain.slice(dot + 1)];
    if (!Array.isArray(names)) return false;
    name = domain.slice(0, dot);
  }
  let low = 0;
  let high = names.length;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (names[mid] === name) return true;
    if (names[mid] < name) low = mid + 1;
    else high = mid;
  }
  return false;
}
const free = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "yahoo.com",
  "icloud.com",
  "live.com",
]);
const privacy = new Set([
  "proton.me",
  "protonmail.com",
  "pm.me",
  "protonmail.ch",
  "tuta.com",
  "tutanota.com",
]);
const relay = new Set([
  "duck.com",
  "mozmail.com",
  "privaterelay.appleid.com",
  "simplelogin.com",
  "simplelogin.fr",
  "addy.io",
  "anonaddy.com",
]);
const roles = new Set([
  "admin",
  "info",
  "support",
  "noreply",
  "no-reply",
  "webmaster",
  "sales",
  "postmaster",
  "billing",
  "security",
]);
export interface OfflineOptions {
  allowDomains?: string[];
  blockDomains?: string[];
  disposable?: Decision;
  privacyRelay?: Decision;
  roleBased?: Decision;
  unknown?: Decision;
}
function parse(value: unknown) {
  if (
    typeof value !== "string" ||
    value.length > 512 ||
    /[\p{Cc}\p{Cf}]/u.test(value)
  )
    return;
  const parts = value.trim().split("@");
  if (parts.length !== 2) return;
  const [local, raw] = parts;
  if (
    !local ||
    local.startsWith(".") ||
    local.endsWith(".") ||
    local.includes("..") ||
    !/^[\p{L}\p{M}\p{N}!#$%&'*+./=?^_{}|~\x60-]+$/u.test(local)
  )
    return;
  if (!/^[\p{L}\p{N}\p{M}.-]+$/u.test(raw) || !raw.includes(".")) return;
  let domain: string;
  try {
    domain = new URL("https://" + raw).hostname;
  } catch {
    return;
  }
  const labels = domain.split(".");
  if (
    !/^[a-z][a-z0-9-]+$/.test(labels.at(-1)!) ||
    labels.some((s) => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(s))
  )
    return;
  const size = new TextEncoder().encode(local).length;
  if (size > 64 || size + 1 + domain.length > 254) return;
  return { local, domain };
}
export function analyzeEmail(value: unknown, o: OfflineOptions = {}) {
  const parsed = parse(value);
  const { local = "", domain = "" } = parsed ?? {};
  const category = !parsed
    ? "invalid"
    : relay.has(domain)
      ? "privacy-relay"
      : privacy.has(domain)
        ? "privacy-mailbox"
        : free.has(domain)
          ? "personal"
          : listedDisposable(domain)
            ? "disposable"
            : "unknown";
  const roleBased = roles.has(local.toLowerCase().split("+")[0]);
  const reasons: string[] = [];
  const actions: Decision[] = [];
  function add(reason: string, d: Decision) {
    reasons.push(reason);
    actions.push(d);
  }
  if (!parsed) add("INVALID_EMAIL", "block");
  else if (o.blockDomains?.includes(domain)) add("BLOCKED_DOMAIN", "block");
  else if (!o.allowDomains?.includes(domain)) {
    if (category === "disposable")
      add("DISPOSABLE_EMAIL", o.disposable ?? "block");
    if (category === "privacy-relay")
      add("PRIVACY_RELAY", o.privacyRelay ?? "allow");
    if (category === "unknown") add("UNKNOWN_DOMAIN", o.unknown ?? "verify");
    if (roleBased) add("ROLE_ADDRESS", o.roleBased ?? "allow");
  }
  return {
    validSyntax: !!parsed,
    domain,
    category,
    roleBased,
    plusAlias: local.includes("+"),
    disposable:
      category === "unknown" || !parsed ? null : category === "disposable",
    decision: decision(...actions),
    reasons,
  };
}
export const isTempMail = (v: unknown) => analyzeEmail(v).disposable === true;
function flag(flagged: boolean, reason: string) {
  return flagged ? { flagged, reason, source: "static" } : { flagged };
}
export const isRoleEmail = (v: unknown) =>
  flag(analyzeEmail(v).roleBased, "role-based");
export const hasPlusAlias = (v: unknown) =>
  flag(analyzeEmail(v).plusAlias, "plus-alias");
export const isFreeEmail = (v: unknown) =>
  flag(free.has(analyzeEmail(v).domain), "free-provider");
export function suggestEmail(v: unknown) {
  const p = parse(v);
  if (!p || free.has(p.domain) || ["mail.com", "ymail.com"].includes(p.domain))
    return;
  for (const target of free) {
    const a = p.domain,
      b = target;
    if (Math.abs(a.length - b.length) > 1) continue;
    for (let i = 0; i < Math.max(a.length, b.length); i++) {
      const drop = (s: string) => s.slice(0, i) + s.slice(i + 1);
      if (
        drop(a) === b ||
        drop(b) === a ||
        drop(a) === drop(b) ||
        a.slice(0, i) + a[i + 1] + a[i] + a.slice(i + 2) === b
      )
        return p.local + "@" + b;
    }
  }
}
export const isTypoDomain = (v: unknown) =>
  flag(!!suggestEmail(v), "typo-domain");
export { passwordIssues, type LocalPasswordOptions } from "./local-password";
