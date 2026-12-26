# API reference

The package supports CommonJS `require` and ESM named imports. TypeScript resolves declarations from the same entry points.

| Import | Use |
| --- | --- |
| `temp-check` | `createGuard(options)` returns a reusable guard. `validateSignup(input, options)` performs one signup check. |
| `temp-check/offline` | Synchronous `analyzeEmail`, `suggestEmail`, and `passwordIssues`. Suitable for browser bundlers. |
| `temp-check/email` | Async `checkEmail`, a reusable `createEmailChecker`, and the offline helpers. |
| `temp-check/password` | Async `checkPassword` with optional breach and history checks. |
| `temp-check/username` | Async `checkUsername`, local `isAbusedUsername`, and `skeleton`. |
| `temp-check/profile` | Synchronous `checkDisplayName`. |

For a typed server handler, import the input and policy types from the package root.

```ts
import { createGuard, type GuardOptions, type Signup } from "temp-check";

const policy = { preset: "standard" } satisfies GuardOptions;
const guard = createGuard(policy);
export const screen = (input: Signup) => guard.validateSignup(input);
```

## Guard policies

Pass a `preset` to `createGuard`. The default is `standard`.

| Preset | Email policy |
| --- | --- |
| `standard` | Offline checks. Unknown domains require verification. |
| `saas` | Adds DNS routing checks. |
| `free-trial` | Adds DNS checks and requests verification for privacy relays. |
| `community` | Uses offline checks and requests verification for role addresses. |
| `privacy-first` | Requires local checks. Configuring hybrid DNS, breach checks, or external validation callbacks throws. |

Explicit `email` rules override preset defaults. Breach checks require opt-in. The optional `abuseCheck(signal)` returns a decision from your application. A local block skips later external checks. Callbacks should respect cancellation. Timeouts apply per stage. See the [signup decision table](signup.md#act-on-the-result).

## Email

`analyzeEmail(value, options)` returns `validSyntax`, normalized `domain`, `category`, `roleBased`, `plusAlias`, `disposable`, `decision`, and `reasons`. The disposable flag is `null` for invalid input or an unknown domain. The snapshot matches exact domains. A subdomain needs its own entry. The list can miss new providers and contain stale entries.

Supply lowercase ASCII domains in `allowDomains` and `blockDomains`. Block rules take priority. Allow rules bypass category and role rules. Set `disposable`, `roleBased`, `privacyRelay`, or `unknown` to a decision to change that policy. A plus tag is informational.

The parser accepts common signup addresses, Unicode letters, and internationalized domains. It excludes quoted local parts and address literals. Check your sender's SMTPUTF8 support before accepting international mailboxes.

```js
import { createEmailChecker } from "temp-check/email";

const checker = createEmailChecker({ mode: "hybrid", timeoutMs: 1500 });
const results = await checker.checkMany(["a@example.org", "b@duck.com"], 4);
console.log(results.map(({ decision, routing }) => ({ decision, routing })));
```

Hybrid mode sends the domain to a DNS resolver and reports `routing`. A null MX, nonexistent domain, or absent route blocks the address. When MX records are absent, the checker tries IPv4 and IPv6. Transient DNS errors request a retry. An allowed domain still undergoes routing checks. One checker shares in-flight requests and caches up to 1,000 domain results for 60 seconds, independently of DNS TTL. For deterministic tests, pass a `resolver` implementing `resolveMx`, `resolve4`, and `resolve6`.

## Passwords

Use `await checkPassword(candidate, options)` on signup and password changes. Read `decision`, `valid`, `reasons`, and `breach`. A passing local check reports `breach: "not_checked"`. Keep login verification in the authentication provider.

- The default length is 15 to 256 Unicode code points, with a maximum of 1,024 UTF-8 bytes. Configure `minLength`, `maxLength`, and `maxBytes` to fit your storage system. Use `authentication: "mfa"` for a flow that requires MFA. Its default minimum is eight.
- Whitespace-only passwords are blocked. Spaces in passphrases are preserved. The checker never truncates input.
- Extend the small built-in list with `blockedPasswords`. Supply `context` with `username`, `email`, or `applicationName` to reject whole-value matches. The email local part is also checked.
- Set `checkBreached: true` on submission to query the Pwned Passwords range service. It receives the first five hex characters of a SHA-1 digest with padding requested. A positive count blocks the password. A lookup failure returns `retry`. Supply `lookupRange(prefix, signal)` to use a different range data source. [Range protocol](https://haveibeenpwned.com/API/v3#PwnedPasswords)
- A trusted `verifyReuse(password, signal)` callback receives the raw candidate and returns true for a history match. Keep it within your authentication service. You can set `timeoutMs` for external checks.

For synchronous form feedback, use `passwordIssues(candidate, options)` from `temp-check/offline`. It accepts `LocalPasswordOptions` and returns an array of reason codes. An empty array means the local policy passed.

## Usernames and display names

Handles default to 3 to 30 ASCII characters. Set `unicode: true` for international names. Extend policy lists with `extraReservedWords`, `extraBlockedWords`, or `protectedNames`. The Unicode confusable mapping, separator removal, and digit substitutions can produce false positives. Use the skeleton for moderation.

The optional `availability(key, signal)` receives the NFKC-normalized, lowercase handle. Return true if it is available. Enforce uniqueness in your database when creating the account. Display names allow up to 80 graphemes within 512 UTF-16 units. A protected display name requests review.

## CLI

Run in a project with the release candidate installed:

```sh
npx temp-check email demo@duck.com
npx temp-check email demo@example.org --dns
npx temp-check username amit123
npx temp-check display "Amit"
```

The CLI writes a JSON result. Exit codes are 0 for allow, 1 for block, 2 for usage, and 3 for other decisions. Use sample values in shell history.
