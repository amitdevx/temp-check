# temp-check

[![npm version](https://img.shields.io/npm/v/temp-check.svg)](https://www.npmjs.com/package/temp-check)
[![license](https://img.shields.io/npm/l/temp-check.svg)](LICENSE)
[![npm downloads](https://img.shields.io/npm/dm/temp-check.svg)](https://www.npmjs.com/package/temp-check)

A lightweight toolkit for detecting disposable emails, abused usernames, and unsafe credential inputs. Zero required dependencies for core checks.

## Why

Signup forms get abused in predictable ways: throwaway emails, impersonation usernames, and oversized passwords sent to hash functions as a DoS vector. `temp-check` bundles these checks into one small, dependency-free package so you don't have to maintain your own blocklists.

## Features

- **Disposable email detection** — static blocklist first, optional DNS/MX fallback for domains not yet in the list.
- **Role-based & catch-all email flags** — `admin@`, `support@`, `noreply@`, and domains that accept any inbox.
- **Username abuse detection** — profanity filtering, impersonation patterns, leetspeak and homoglyph normalization.
- **Password/credential guards** — hard-reject on oversized input (DoS protection), min-length and pattern checks.
- **Structured results** — every check returns `{ flagged, reason, source }`, not just a boolean, so you can log *why* something was blocked.
- **Zero required dependencies** — DNS lookups and breach-check APIs are opt-in, not baked into the core path.
- **Graceful invalid-input handling** — non-string or malformed input never throws unexpectedly from the boolean-style helpers.

## Installation

```bash
npm install temp-check
```

## Usage

### Email

```javascript
const { isTempMail } = require('temp-check');

isTempMail('user@duck.com');    // true
isTempMail('user@gmail.com');   // false
isTempMail(12345);              // false — invalid input handled gracefully
```

With DNS fallback for domains not in the static list:

```javascript
const { isDisposableEmail } = require('temp-check');

const result = await isDisposableEmail('user@some-new-temp-domain.com', {
  dnsFallback: true,
  timeoutMs: 1500,
});
// { disposable: true, source: 'dns' }
```

### Username

```javascript
const { isAbusedUsername } = require('temp-check');

isAbusedUsername('admin_support123');
// { flagged: true, reason: 'impersonation' }

isAbusedUsername('regular_user_42');
// { flagged: false }
```

### Password

```javascript
const { validatePassword, PasswordLengthError } = require('temp-check');

try {
  validatePassword(oversizedInput, { maxLength: 128 });
} catch (err) {
  if (err instanceof PasswordLengthError) {
    // reject before it ever reaches bcrypt/argon2
  }
}
```

## API Reference

| Function | Returns | Description |
|---|---|---|
| `isTempMail(email)` | `boolean` | Quick static-list check. Invalid input returns `false`. |
| `isDisposableEmail(email, options?)` | `Promise<object>` | Static list + optional DNS/MX fallback. |
| `isAbusedUsername(username, options?)` | `object` | Profanity, impersonation, and pattern checks. |
| `validatePassword(password, options?)` | `boolean` \| throws | Length and pattern guard. Throws `PasswordLengthError` on oversized input. |

### `isDisposableEmail` options

| Option | Default | Description |
|---|---|---|
| `dnsFallback` | `true` | Fall back to MX lookup if domain isn't in the static list. |
| `timeoutMs` | `1500` | DNS lookup timeout. Fails open (not disposable) on timeout. |

### `validatePassword` options

| Option | Default | Description |
|---|---|---|
| `maxLength` | `128` | Hard reject above this length (DoS guard). |
| `minLength` | `8` | Minimum required length. |

## Design notes

- **DNS failures fail open.** A flaky resolver should never block a legitimate signup — network errors return `disposable: false`.
- **Password length is hard-capped by default.** Extremely long input (100,000+ characters) is a known denial-of-service vector against bcrypt/argon2, so it's rejected before hashing rather than accepted.
- **No global state.** Every function takes a config object, making it safe to use in serverless/edge environments.

## Contributing

Issues and PRs welcome. If you're adding to the disposable-domain or blocklist data files, please include a source for the addition.

## License

MIT
