const assert = require("node:assert/strict");
const path = require("node:path");

async function main() {
  const entry = process.argv[2];
  const api = require(entry);
  const candidate = "example password for this test";
  if (entry === "temp-check/offline") {
    assert.deepEqual(api.passwordIssues(candidate), []);
  } else {
    assert.equal((await api.checkPassword(candidate)).decision, "allow");
  }
  const loaded = Object.keys(require.cache).map((file) => path.basename(file));
  for (const table of ["disposable-domains.json", "confusables.json"]) {
    assert.ok(!loaded.includes(table), entry + " loaded " + table);
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
