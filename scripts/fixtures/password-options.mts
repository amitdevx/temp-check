import { passwordIssues, type LocalPasswordOptions } from "temp-check/offline";
import { checkPassword, validatePassword } from "temp-check/password";

const local: LocalPasswordOptions = { minLength: 12 };
const reasons: string[] = passwordIssues("example candidate", local);
const legacy: boolean = validatePassword("example candidate", local);
const online = { minLength: 12, checkBreached: true } as const;
const legacyAsync: Promise<boolean> = validatePassword(
  "example candidate",
  online,
);
await checkPassword("example candidate", online);

// @ts-expect-error Breach checks require the async API, even via a variable.
passwordIssues("example candidate", online);
// @ts-expect-error Local validation cannot consult password history.
passwordIssues("example candidate", { verifyReuse: async () => false });
// @ts-expect-error Local validation cannot call a range service.
passwordIssues("example candidate", { lookupRange: async () => "" });
// @ts-expect-error Timeouts apply to external checks.
passwordIssues("example candidate", { timeoutMs: 200 });
