const fs = require("node:fs");
const { domainToASCII } = require("node:url");
async function main() {
  const revision = process.argv[2] || "main";
  if (!/^(main|[a-f0-9]{40})$/.test(revision))
    throw Error("Expected a commit SHA");
  const source =
    "https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/" +
    revision +
    "/disposable_email_blocklist.conf";
  const file = "src/data/disposable-domains.json";
  const old = JSON.parse(fs.readFileSync(file));
  const response = process.argv[3]
    ? null
    : await fetch(source, { signal: AbortSignal.timeout(30000) });
  if (response && !response.ok) throw Error("Download failed");
  const data = response
    ? await response.text()
    : fs.readFileSync(process.argv[3], "utf8");
  const domains = new Set([
    "mailinator.com",
    "guerrillamail.com",
    "tempmail.com",
    "10minutemail.com",
    "yopmail.com",
    "throwawaymail.com",
  ]);
  for (const line of data.split(/\r?\n/)) {
    const d = line.trim();
    if (!d || d.startsWith("#")) continue;
    if (!/^[\p{L}\p{N}.-]+$/u.test(d)) continue;
    const name = domainToASCII(d);
    if (
      name.length <= 253 &&
      /^([a-z0-9][a-z0-9-]{0,62}\.)+[a-z]{2,63}$/.test(name)
    )
      domains.add(name);
  }
  for (const name of [
    "duck.com",
    "gmail.com",
    "proton.me",
    "pm.me",
    "protonmail.com",
    "outlook.com",
    "icloud.com",
    "yahoo.com",
    "mozmail.com",
    "privaterelay.appleid.com",
    "simplelogin.com",
    "addy.io",
    "tuta.com",
  ])
    domains.delete(name);
  if (
    domains.size < 9000 ||
    (old.length > 1000 &&
      Math.abs(domains.size - old.length) > old.length * 0.2)
  )
    throw Error("Unexpected dataset size");
  fs.writeFileSync(file, JSON.stringify([...domains].sort(), null, 2) + "\n");
  fs.writeFileSync("notices/source.txt", source + "\n");
  console.log(domains.size);
}
main();
