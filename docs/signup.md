# Integrate signup checks

Install the [release candidate](../README.md) in the application that handles signup requests. If your form has only email and password fields, use the [credentials example](../examples/credentials.mjs). The full signup guard also requires a username and accepts an optional display name.

## Validate the request

Create one guard for the application's signup policy. Reusing it shares its DNS cache when hybrid mode is enabled.

```js
import { createGuard } from "temp-check";

const guard = createGuard({
  preset: "standard",
  password: { blockedPasswords: ["your application name"] },
});

export async function screen(body) {
  const { email, password, username, displayName } = body;
  return guard.validateSignup({ email, password, username, displayName });
}
```

Call this function in the server's signup handler after parsing the request body. Set request size and rate limits at the route. Keep guard options in server configuration. The guard uses the submitted email and username as password context.

## Act on the result

Read `result.decision`. The rows below are in priority order. Only `allow` sets `result.accepted` to true.

| Decision | Action in the signup handler |
| --- | --- |
| `block` | Stop. Prompt for a correction such as a longer password. |
| `retry` | Defer signup. A required dependency may be unavailable. |
| `review` | Hold the request for moderation. |
| `verify` | Complete the verification required by the policy. For an unfamiliar email domain under the standard preset, send an ownership challenge. |
| `allow` | Continue to the application's normal email confirmation step. |

A disposable address can have `checks.email.validSyntax === true` and a `block` decision. Use `checks` and `reasons` for field feedback. Keep account-availability and password-history details server-side.

## Connect your authentication service

The [signup example](../examples/signup.js) exports `startSignup(input, sendOwnershipChallenge, guard)`. Copy it into your server or adapt its decision switch. Pass the application's pending-signup operation as the callback. For example, an application with an `accounts` adapter could use:

```js
const status = await startSignup(input, async (email) => {
  await accounts.beginEmailSignup({
    email,
    username: input.username,
    password: input.password,
  });
});
```

Here `accounts.beginEmailSignup` is an application method. It hands the password to your authentication provider, creates a pending signup, and sends the provider's confirmation link. A delivery or provider error rejects the call. Handle it in the route before reporting that a link was sent. Avoid logging the password or verification link.

On confirmation, let the provider redeem the expiring, single-use link and identify the pending signup. Enable the account only after the provider confirms ownership. Enforce username uniqueness when saving the account. If using the username availability hook, use the same NFKC-normalized, lowercase key in the database.

## Check the integration

With the standard preset, a valid username, and a passing password, try `member@mailinator.com` and confirm the mailer is skipped. Try `member@example.org` and confirm one link is sent and the account stays pending. Redeem it in your provider's test mailbox. Verify that replaying the link cannot activate another signup.

Run the [confirmation example](../examples/confirmation.cjs) to exercise the pending, verified, and replay cases with an in-memory mailbox. The [example commands](../examples/README.md) run locally. They require no provider account or network access.
