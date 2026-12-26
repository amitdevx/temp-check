# Run the examples

From a source checkout, run `npm ci` and `npm run build` first. From an application with the tarball installed, run the same Node commands with `node_modules/temp-check/` before `examples/`.

## Email and password

```sh
node examples/credentials.mjs
```

Expected output:

```text
reader@example.org verify allow
reader@mailinator.com block block
```

The columns are the email, email decision, and password decision. The [ESM example](credentials.mjs) uses only local checks.

## Signup handler

```sh
node examples/signup.js
```

Expected output:

```text
Demo mailer would send a link to demo@example.org
awaiting_email_confirmation
```

The [CommonJS handler](signup.js) accepts a mailer callback. The demo prints the destination. Replace the callback with your application's pending-signup operation to send a real confirmation. See [signup integration](../docs/signup.md).

## Confirm a test signup

```sh
node examples/confirmation.cjs
```

Expected output:

```text
awaiting_email_confirmation
verified reader@example.org
invalid_confirmation
```

The [confirmation example](confirmation.cjs) delivers a token to an in-memory mailbox. It redeems the token for the pending address, then tries the same token again. The second attempt fails. All state is discarded when the process exits.

## Browser playground

From a source checkout, run `npm run playground` and open the generated `playground.html` in a browser. Change the address, username, password, or relay policy and inspect the local checks. The source template is `examples/playground.html`.
