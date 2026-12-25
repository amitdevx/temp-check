# TempCheck

Signup checks for Node.js 22+. TypeScript declarations, CommonJS and ESM imports, no runtime dependencies. This release candidate is based on amitdevx/temp-check at be8e2d6.

## Try the release candidate

Run `npm install ./temp-check-1.0.0-rc.1.tgz` in your application. From the source directory run `npm ci && npm test && npm run smoke`. Build the offline demo with `npm run playground` and open the generated playground.html.

```ts
import { createGuard } from "temp-check";

const guard = createGuard({
  preset: "saas",
  username: { unicode: true, protectedNames: ["EatInformed"] },
  email: { privacyRelay: "allow", timeoutMs: 1500 },
  password: { checkBreached: true, timeoutMs: 2500 }
});

export async function screen(input: {
  email: string;
  username: string;
  password: string;
  displayName?: string;
}) {
  const result = await guard.validateSignup(input);
  return result.decision;
}
```

Reuse the guard to share its DNS cache. Apply request size limits and rate limiting before calling it. Supply policy options from trusted server configuration. Pass plain parsed signup fields only. Never log the request body.

| Decision | Application action |
| --- | --- |
| block | Stop and request a correction |
| retry | Defer signup during a transient failure |
| review | Hold for moderation |
| verify | Require additional verification |
| allow | Proceed to your normal ownership verification flow |

The highest row wins. Only allow sets accepted to true. A blocked input can short-circuit later checks. Keep detailed reasons server-side where they could reveal account existence. An allow result cannot prove inbox ownership, human identity or eligibility for a trial.

## Policies

- standard defaults to offline checks. Unknown email domains require verification.
- saas adds DNS routing checks.
- free-trial adds DNS and asks privacy relay users to verify.
- community uses offline checks and asks role accounts to verify.
- privacy-first rejects network options and external callbacks.
- Explicit email rules override preset defaults. Breach checks always require explicit opt-in.

## Modules

| Import under temp-check/ | Main exports |
| --- | --- |
| offline | analyzeEmail, suggestEmail, passwordIssues |
| email | checkEmail, createEmailChecker |
| username | checkUsername, skeleton, isAbusedUsername |
| password | checkPassword, validatePassword |
| profile | checkDisplayName |

The root includes these exports, validateSignup and createGuard. Browser bundlers can target the offline entry. Enforce rules on the server.

### Email

```js
const { createEmailChecker } = require("temp-check/email");
const checker = createEmailChecker({ mode: "hybrid", blockDomains: ["blocked.example"] });
checker.checkMany(["demo@duck.com", "demo@mailinator.com"], 4).then(console.log);
```

The snapshot uses exact domain matches. Subdomains need their own records. It can contain stale entries or miss new providers. Supply lowercase ASCII domains in allowDomains and blockDomains. A block wins over an exception. Allowing a domain skips category and role rules, while DNS checks still apply. Options disposable, roleBased, privacyRelay and unknown take a decision. A plus tag is informational. The parser supports common signup addresses, Unicode letters and IDN domains. Quoted local parts and address literals are unsupported. Check SMTPUTF8 support with your sender before accepting international mailboxes.

Hybrid mode discloses the domain to a DNS resolver. A shared MX host never establishes disposability. Null MX, nonexistent domains and absent routes block. No MX triggers address fallback. Resolver errors and timeouts request retry. One checker retains up to 1,000 domain results for 60 seconds and shares in-flight lookups. Supply a resolver with resolveMx, resolve4 and resolve6 for testing. Cache lifetime is fixed independently of DNS TTL. No SMTP probing.

### Password

Use for signup and password changes. Avoid applying new rules during login. Defaults are 15–256 Unicode code points, 1,024 UTF-8 bytes maximum. Set authentication to mfa only if MFA is mandatory for this flow. This lowers the minimum to eight. Adjust maxBytes for your password storage system. Inputs are never silently truncated or trimmed.

The small local common-password list is a starter. Extend blockedPasswords with your own list. Full-value context comparisons use the username, email and optionally applicationName. For broader coverage enable checkBreached. This transmits the first five hex characters of a SHA-1 digest to the [Pwned Passwords range service](https://haveibeenpwned.com/API/v3#PwnedPasswords) with padding requested. Run on submission only. A missing match provides no guarantee of strength. A failed lookup returns retry. Supply lookupRange(prefix, signal) to return range-format text from your own source.

The optional verifyReuse(password, signal) callback receives the raw candidate in your trusted application and returns true for a match. Never log or forward it. Store and verify passwords through your authentication provider. No password history is stored by this module.

### Usernames, profiles and application hooks

ASCII handles default to 3–30 characters. Set unicode to true for international names. Customize extraReservedWords, extraBlockedWords and protectedNames. The comparison combines Unicode 16 confusable data, separator removal and a small digit substitution map. This heuristic can produce false positives. Use its skeleton only for moderation. Username availability receives the NFKC lowercased key and an AbortSignal. Return true if available. Enforce that same key with a database unique constraint. Display names allow up to 80 graphemes within 512 UTF-16 units and protected matches request review.

The optional abuseCheck(signal) returns a decision from your own application. Bind trusted request context in a closure per request. The library supplies no rate-limit database. Callbacks should respect cancellation. The timeout applies per stage.

## CLI

```sh
npx temp-check email demo@duck.com
npx temp-check email demo@example.org --dns
npx temp-check username अमित --unicode
npx temp-check display "Amit"
```

Exit codes are 0 allow, 1 block, 2 usage, 3 other. Avoid real personal data in shell history.

## Migration and maintenance

Legacy isTempMail stays synchronous. isDisposableEmail retains its historical DNS default and reports routing separately. The old checkCatchAll flag is ignored. Duck addresses are privacy relays. Invalid usernames are flagged. Password defaults and reason codes changed. Prefer checkPassword for a consistent async response. The legacy entropy estimate is deprecated.

The weekly workflow produces a review patch. Inspect changes before applying and releasing. Installed copies only change with package updates. Regenerate with npm run update:domains followed by a pinned upstream commit argument after --. See notices/source.txt for the current snapshot and notices for upstream terms. Unicode mappings come from [Unicode 16 confusables](https://www.unicode.org/Public/security/16.0.0/confusables.txt). CI runs tests and a clean tarball install on Node 22 and 24. Publishing requires a GitHub release with a matching v-prefixed tag and configured npm publishing credentials. Prereleases target the next tag.

MIT
