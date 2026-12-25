#!/usr/bin/env node
import { checkEmail, checkUsername, checkDisplayName } from "./index";
async function main() {
  const [command, value, option] = process.argv.slice(2);
  if (!value || !["email", "username", "display"].includes(command)) {
    console.error(
      "Usage: temp-check email ADDRESS [--dns] | username HANDLE [--unicode] | display NAME",
    );
    process.exitCode = 2;
    return;
  }
  const r =
    command === "email"
      ? await checkEmail(value, {
          mode: option === "--dns" ? "hybrid" : "offline",
        })
      : command === "username"
        ? await checkUsername(value, { unicode: option === "--unicode" })
        : checkDisplayName(value);
  console.log(JSON.stringify(r, null, 2));
  process.exitCode =
    r.decision === "allow" ? 0 : r.decision === "block" ? 1 : 3;
}
main();
