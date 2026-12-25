import { Resolver } from "node:dns/promises";
import { analyzeEmail, OfflineOptions } from "./offline";
import { bounded, decision } from "./common";
export * from "./offline";
type Routing =
  | "mx"
  | "implicit"
  | "null-mx"
  | "no-route"
  | "nxdomain"
  | "unavailable"
  | "unchecked";
export interface EmailOptions extends OfflineOptions {
  mode?: "offline" | "hybrid";
  timeoutMs?: number;
  resolver?: {
    resolveMx(domain: string): Promise<{ exchange: string }[]>;
    resolve4(domain: string): Promise<string[]>;
    resolve6(domain: string): Promise<string[]>;
  };
}
async function lookup(domain: string, o: EmailOptions): Promise<Routing> {
  try {
    return await bounded<Routing>(async (signal) => {
      const r = o.resolver ?? new Resolver();
      if (r instanceof Resolver && !o.resolver)
        signal.addEventListener("abort", () => r.cancel(), { once: true });
      try {
        const records = await r.resolveMx(domain);
        if (records.length)
          return records.some((x) => x.exchange && x.exchange !== ".")
            ? "mx"
            : "null-mx";
      } catch (e: any) {
        if (e.code === "ENOTFOUND") return "nxdomain";
        if (e.code !== "ENODATA") throw e;
      }
      if (signal.aborted) return "unavailable";
      const ips = await Promise.allSettled([
        r.resolve4(domain),
        r.resolve6(domain),
      ]);
      if (ips.some((x) => x.status === "fulfilled" && x.value.length))
        return "implicit";
      return ips.some(
        (x) =>
          x.status === "rejected" &&
          !["ENODATA", "ENOTFOUND"].includes(x.reason?.code),
      )
        ? "unavailable"
        : "no-route";
    }, o.timeoutMs);
  } catch {
    return "unavailable";
  }
}
export function createEmailChecker(o: EmailOptions = {}) {
  const cache = new Map<string, { expires: number; value: Promise<Routing> }>();
  async function check(v: unknown) {
    const base = analyzeEmail(v, o);
    let routing: Routing = "unchecked";
    if (o.mode === "hybrid" && base.decision !== "block") {
      const key = base.domain;
      let entry = cache.get(key);
      if (!entry || entry.expires <= Date.now()) {
        if (cache.size >= 1000) cache.delete(cache.keys().next().value!);
        entry = { expires: Date.now() + 60000, value: lookup(key, o) };
        cache.set(key, entry);
      }
      routing = await entry.value;
      if (routing === "unavailable" && cache.get(key) === entry)
        cache.delete(key);
      if (
        ["nxdomain", "no-route", "null-mx", "unavailable"].includes(routing)
      ) {
        base.reasons.push("DNS_" + routing.toUpperCase().replace("-", "_"));
        base.decision = decision(
          base.decision,
          routing === "unavailable" ? "retry" : "block",
        );
      }
    }
    return { ...base, routing };
  }
  async function checkMany(input: unknown[], concurrency = 8) {
    if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 64)
      throw RangeError("Invalid concurrency");
    const results: Awaited<ReturnType<typeof check>>[] = [];
    let next = 0;
    await Promise.all(
      Array.from({ length: Math.min(concurrency, input.length) }, async () => {
        while (next < input.length) {
          const i = next++;
          results[i] = await check(input[i]);
        }
      }),
    );
    return results;
  }
  return { check, checkMany };
}
export const checkEmail = (v: unknown, o?: EmailOptions) =>
  createEmailChecker(o).check(v);
export async function isDisposableEmail(
  v: unknown,
  o: {
    dnsFallback?: boolean;
    timeoutMs?: number;
    checkCatchAll?: boolean;
  } = {},
) {
  const r = await checkEmail(v, {
    mode: o.dnsFallback === false ? "offline" : "hybrid",
    timeoutMs: o.timeoutMs,
  });
  return {
    flagged: r.disposable === true,
    reason: r.disposable ? "disposable" : undefined,
    source: r.disposable ? "static" : undefined,
    routing: r.routing,
  };
}
