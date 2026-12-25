const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const dir = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "consumer-"));
const run = (cmd, ...args) =>
  execFileSync(cmd, args, { cwd: dir, stdio: "inherit" });
try {
  const tar = execFileSync(
    "npm",
    ["pack", "--silent", "--pack-destination", dir],
    { encoding: "utf8" },
  )
    .trim()
    .split("\n")
    .at(-1);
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
    "./" + tar,
  );
  run(
    "node",
    "--input-type=commonjs",
    "-e",
    "require('node:assert')(require('temp-check').isTempMail('x@mailinator.com'))",
  );
  const code = `import {validateSignup} from 'temp-check'
import {checkEmail} from 'temp-check/email'
import {checkUsername} from 'temp-check/username'
import {checkPassword} from 'temp-check/password'
import {checkDisplayName} from 'temp-check/profile'
import {analyzeEmail} from 'temp-check/offline'
if(analyzeEmail('x@duck.com').disposable!==false || !(await checkUsername('first')).valid || !checkDisplayName('Amit').valid || (await checkPassword('password')).valid || !(await checkEmail('a@pm.me')).validSyntax || (await validateSignup({email:'bad',username:'a',password:'bad'})).accepted)throw Error('smoke failure')`;
  fs.writeFileSync(path.join(dir, "index.ts"), code);
  run("node", "--input-type=module", "-e", code);
  run(
    path.resolve("node_modules/.bin/tsc"),
    "--noEmit",
    "--strict",
    "--module",
    "nodenext",
    "--target",
    "es2022",
    "index.ts",
  );
  run(path.join(dir, "node_modules/.bin/temp-check"), "username", "amit123");
  console.log("Installed tarball OK");
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
