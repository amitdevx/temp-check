# Changelog

## 1.0.1 (2026-12-27)

First stable release of the 1.x signup API. It promotes the runtime and TypeScript declarations from 1.0.0-rc.1. This release updates installation instructions, migration guidance, and package metadata. Install with `npm install temp-check`.

### Upgrading from 0.2.0

- Use Node.js 22 or later. CommonJS and ESM consumers can import individual validators or use `createGuard().validateSignup()` for the combined decision.
- Unknown email domains request verification by default. Duck addresses are privacy relays. Hybrid DNS checks report mail routing separately from disposable status. SMTP catch-all probing has been removed.
- The default single-factor password policy changes from 8 to 128 UTF-16 units to 15 to 256 Unicode code points, with a 1,024-byte UTF-8 limit. With mandatory MFA, setting `authentication` to `"mfa"` lowers the default minimum to eight code points. Use `await checkPassword()` to distinguish policy rejection from a retry.
- Username availability, protected display names, the CLI, and worked signup examples are included. See the [migration guide](docs/development.md#migration) and [API reference](docs/api.md).

## 1.0.0-rc.1 (2026-12-26)

Introduced the 1.x API on the npm prerelease channel. The candidate shipped offline domain checks, opt-in breach and reuse checks, and TypeScript declarations with zero runtime dependencies.
