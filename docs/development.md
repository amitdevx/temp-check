# Development and releases

## Repository layout

| Path | Contents |
| --- | --- |
| `src/` | TypeScript implementation and public entry points |
| `src/data/` | Source snapshots used by the offline validators |
| `test/` | Validation, policy, and signup example tests |
| `scripts/` | Build, data updates, benchmarks, and installed-package checks |
| `examples/` | Runnable Node examples and the browser playground template |
| `notices/` | Third-party data terms and the domain snapshot revision |
| `dist/` | Generated JavaScript, declarations, and compact data |

## Verify a change

From the repository root on Node.js 22 or later:

```sh
npm ci
npm test
npm run smoke
npm run playground
node scripts/test-playground.js
```

The unit suite builds the library first. The smoke test packs and installs it in a temporary project, checks TypeScript declarations, runs consumer imports and the CLI, and records packed and unpacked size. CI flags a size increase above 5% of either baseline in `scripts/smoke.js`. Run `npm run benchmark` after building to measure local validators.

## Update the data

Run `npm run update:domains -- <upstream-commit-sha>` with a reviewed commit. Inspect the domain diff and rerun the tests. The weekly workflow produces a patch for review. Installed packages receive new data when consumers update their package version. See [domain provenance](../notices/source.txt) and the [Unicode confusable mappings](https://www.unicode.org/Public/security/16.0.0/confusables.txt).

## Migration

From `1.0.0-rc.1`, install `temp-check@1.0.1` to switch to the stable version. From `0.2.0`, use Node.js 22 or later and replace imports of internal `src/` paths with the [public entry points](api.md). Review the [changelog](../CHANGELOG.md) before applying the new policy to signups.

`isTempMail` stays synchronous. Legacy `isDisposableEmail` enables DNS by default and reports routing separately. The old `checkCatchAll` option is ignored. Duck addresses are classified as privacy relays. Invalid usernames are flagged.

Password defaults and reason codes changed. Replace `validatePassword` with `await checkPassword(value, options)` and handle its decision. The deprecated helper returns a boolean for local checks and a Promise when breach or reuse checks are enabled. The character-pool entropy estimate is also deprecated.

## Release

CI tests Node.js 22 and 24. Publishing runs on a GitHub release whose tag matches the package version prefixed with `v`. Stable releases use the npm `latest` tag. Prereleases use `next`. Publishing requires the repository's npm publishing configuration.
