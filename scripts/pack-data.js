// Keep the readable source snapshots. Store repeated domain suffixes once on disk.
const fs = require("node:fs");
const path = require("node:path");
for (const name of fs.readdirSync("src/data")) {
  if (!name.endsWith(".json")) continue;
  let data = JSON.parse(fs.readFileSync(path.join("src/data", name), "utf8"));
  if (name === "disposable-domains.json") {
    const groups = Object.create(null);
    for (const domain of data) {
      const dot = domain.lastIndexOf(".");
      if (dot < 1) throw Error("Expected a fully qualified domain");
      (groups[domain.slice(dot + 1)] ??= []).push(domain.slice(0, dot));
    }
    for (const names of Object.values(groups)) names.sort();
    data = groups;
  }
  // Keep symbol mappings escaped in the distributed JSON as well as the source.
  const json = JSON.stringify(data).replace(
    /[\p{Extended_Pictographic}\u2014]/gu,
    (symbol) =>
      symbol
        .split("")
        .map((unit) => "\\u" + unit.charCodeAt(0).toString(16).padStart(4, "0"))
        .join(""),
  );
  fs.writeFileSync(path.join("dist/data", name), json);
}
