const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "consumer-"));
const run = (cmd, ...args) =>
  execFileSync(cmd, args, { cwd: dir, stdio: "inherit" });
try {
  const [pack] = JSON.parse(
    execFileSync(
      "npm",
      ["pack", "--json", "--silent", "--pack-destination", dir],
      { encoding: "utf8" },
    ),
  );
  // Measured on the 1.0.0-rc.1 candidate. Review growth above 5% in either metric.
  const baseline = { size: 106893, unpackedSize: 276351 };
  for (const [metric, previous] of Object.entries(baseline)) {
    const actual = pack[metric];
    const limit = Math.floor(previous * 1.05);
    console.log(
      `npm pack ${metric}: ${actual} bytes (baseline ${previous}, limit ${limit})`,
    );
    if (!Number.isSafeInteger(actual) || actual <= 0 || actual > limit)
      throw Error(
        `Unexpected npm pack ${metric}: ${actual} bytes (limit ${limit})`,
      );
  }
  fs.writeFileSync(
    path.join(dir, "package.json"),
    '{"private":true,"type":"module"}',
  );
  run(
    "npm",
    "install",
    "--offline",
    "--no-audit",
    "--no-fund",
    "--ignore-scripts",
    "./" + pack.filename,
  );
  run(
    "node",
    "--input-type=commonjs",
    "-e",
    "require('node:assert')(require('temp-check').isTempMail('x@mailinator.com'))",
  );
  fs.copyFileSync(
    "scripts/fixtures/password-imports.cjs",
    path.join(dir, "password-imports.cjs"),
  );
  for (const entry of [
    "temp-check",
    "temp-check/password",
    "temp-check/offline",
  ])
    run("node", "password-imports.cjs", entry);
  const code = `import {validateSignup} from 'temp-check'
import {checkEmail} from 'temp-check/email'
import {checkUsername} from 'temp-check/username'
import {checkPassword} from 'temp-check/password'
import {checkDisplayName} from 'temp-check/profile'
import {analyzeEmail} from 'temp-check/offline'
if(analyzeEmail('x@duck.com').disposable!==false || !(await checkUsername('first')).valid || !checkDisplayName('Amit').valid || (await checkPassword('password')).valid || !(await checkEmail('a@pm.me')).validSyntax || (await validateSignup({email:'bad',username:'a',password:'bad'})).accepted)throw Error('smoke failure')`;
  fs.writeFileSync(path.join(dir, "index.ts"), code);
  run("node", "--input-type=module", "-e", code);
  fs.copyFileSync(
    "scripts/fixtures/password-options.mts",
    path.join(dir, "password-options.mts"),
  );
  run(
    path.resolve("node_modules/.bin/tsc"),
    "--noEmit",
    "--strict",
    "--module",
    "nodenext",
    "--target",
    "es2022",
    "index.ts",
    "password-options.mts",
  );
  run(path.join(dir, "node_modules/.bin/temp-check"), "username", "amit123");
  for (const example of ["credentials.mjs", "signup.js", "confirmation.cjs"])
    run("node", path.join(dir, "node_modules/temp-check/examples", example));
  console.log("Installed tarball OK");
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
