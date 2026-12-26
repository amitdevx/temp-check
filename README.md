# TempCheck

TempCheck checks email addresses, passwords, usernames, and display names during signup. Checks run locally by default. Node.js 22 or later is required. The package includes TypeScript declarations and has zero runtime dependencies.

## Install the release candidate

Install this version in your application directory.

```sh
npm install temp-check@1.0.0-rc.1
```

To follow the release candidate channel, use `npm install temp-check@next`. To test a source checkout before installation, run `npm ci && npm pack` in the repository and install the resulting `.tgz` file in your application.

## Check an email and a password

Save this as `check.mjs` in your application and run `node check.mjs`.

```js
import { analyzeEmail } from "temp-check/offline";
import { checkPassword } from "temp-check/password";

const email = "reader@example.org";
const address = analyzeEmail(email);
const password = await checkPassword("sample phrase for this example", {
  context: { email },
});

console.log(address.decision, password.decision);
// verify allow
```

Here `verify` means the domain is unfamiliar. Send a confirmation link before marking the email as verified. A password decision of `allow` means the candidate passed the configured checks. To check a whole signup in one call, use `createGuard().validateSignup(input)`.

## Guides and examples

Browse the [documentation index](docs/README.md) or go directly to a task.

- [Signup integration](docs/signup.md) covers handling a request, applying a policy, sending a confirmation, and enabling the account.
- [API reference](docs/api.md) covers imports, defaults, network options, and CLI exit codes.
- [Runnable examples](examples/README.md) include email and password checks in ESM and a signup handler in CommonJS.
- [Development and releases](docs/development.md) covers building, testing, updating the domain list, and migrating from earlier versions.

License: MIT. Third-party data notices are included in `notices/`.
