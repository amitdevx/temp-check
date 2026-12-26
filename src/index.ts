import { createEmailChecker, EmailOptions, analyzeEmail } from "./email";
import { checkUsername, UsernameOptions } from "./username";
import { checkPassword, PasswordOptions } from "./password";
import { checkDisplayName } from "./profile";
import { bounded, decision, Decision } from "./common";
export * from "./email";
export * from "./username";
export * from "./password";
export * from "./profile";
export type { Decision } from "./common";
export interface Signup {
  email: unknown;
  username: unknown;
  password: unknown;
  displayName?: unknown;
}
export interface GuardOptions {
  preset?: "standard" | "saas" | "free-trial" | "community" | "privacy-first";
  email?: EmailOptions;
  username?: UsernameOptions;
  password?: PasswordOptions;
  abuseCheck?: (signal: AbortSignal) => Promise<Decision>;
}
export function createGuard(o: GuardOptions = {}) {
  const email: EmailOptions = {
    mode:
      o.preset === "saas" || o.preset === "free-trial" ? "hybrid" : "offline",
    privacyRelay: o.preset === "free-trial" ? "verify" : "allow",
    roleBased: o.preset === "community" ? "verify" : "allow",
    ...o.email,
  };
  const password = { ...o.password };
  const username = { ...o.username };
  const abuseCheck = o.abuseCheck;
  if (
    o.preset === "privacy-first" &&
    (email.mode === "hybrid" ||
      password.checkBreached ||
      password.verifyReuse ||
      username.availability ||
      abuseCheck)
  )
    throw Error("Privacy-first requires local checks only");
  const checker = createEmailChecker(email);
  async function validateSignup(input: Signup) {
    const {
      email: address,
      password: secret,
      username: handle,
      displayName,
    } = input ?? {};
    const policy = {
      ...password,
      context: {
        email:
          typeof address === "string"
            ? address.length <= 512
              ? address.trim()
              : undefined
            : undefined,
        username:
          typeof handle === "string" && handle.length <= 512
            ? handle
            : undefined,
        ...password.context,
      },
    };
    const localEmail = {
      ...analyzeEmail(address, email),
      routing: "unchecked" as const,
    };
    const checks: {
      email: Awaited<ReturnType<typeof checker.check>>;
      username: Awaited<ReturnType<typeof checkUsername>>;
      password: Awaited<ReturnType<typeof checkPassword>>;
      displayName?: ReturnType<typeof checkDisplayName>;
      abuse?: { decision: Decision; reasons: string[] };
    } = {
      email: localEmail,
      username: await checkUsername(handle, {
        ...username,
        availability: undefined,
      }),
      password: await checkPassword(secret, {
        ...policy,
        checkBreached: false,
        verifyReuse: undefined,
      }),
      ...(displayName !== undefined
        ? { displayName: checkDisplayName(displayName, username) }
        : {}),
    };
    const status = () =>
      decision(...Object.values(checks).map((x) => x.decision));
    if (status() !== "block" && abuseCheck) {
      try {
        const d = decision(await bounded(abuseCheck));
        checks.abuse = {
          decision: d,
          reasons: d === "allow" ? [] : ["APPLICATION_POLICY"],
        };
      } catch {
        checks.abuse = {
          decision: "retry",
          reasons: ["APPLICATION_UNAVAILABLE"],
        };
      }
    }
    if (!["block", "retry"].includes(status())) {
      checks.email = await checker.check(address);
      if (!["block", "retry"].includes(status()) && username.availability)
        checks.username = await checkUsername(handle, username);
      if (
        !["block", "retry"].includes(status()) &&
        (policy.checkBreached || policy.verifyReuse)
      )
        checks.password = await checkPassword(secret, policy);
    }
    return {
      accepted: status() === "allow",
      decision: status(),
      checks,
      reasons: Object.values(checks).flatMap((x) => x.reasons),
    };
  }
  return { validateSignup };
}
export const validateSignup = (input: Signup, o?: GuardOptions) =>
  createGuard(o).validateSignup(input);
