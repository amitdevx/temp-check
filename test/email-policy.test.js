const test = require("node:test");
const assert = require("node:assert/strict");
const { analyzeEmail } = require("temp-check/offline");
const snapshot = new Set(require("../src/data/disposable-domains.json"));

// Provider references for reviewing future snapshot changes:
// https://www.guerrillamail.com/ (including its sharklasers.com inboxes)
// https://www.fastmail.com/ and https://proton.me/support/what-is-difference-between-proton-domains
// https://support.apple.com/en-us/102571 (Hide My Email for Sign in with Apple)
// The synthetic child names exercise exact matching independently of DNS.
const cases = [
  // Domain, category, default action, expected membership in the bundled snapshot.
  ["guerrillamail.com", "disposable", "block", true],
  ["sharklasers.com", "disposable", "block", true],
  ["outlook.com", "personal", "allow", false],
  ["pm.me", "privacy-mailbox", "allow", false],
  ["fastmail.com", "unknown", "verify", false],
  ["privaterelay.appleid.com", "privacy-relay", "allow", false],
  ["sample.mailinator.com", "unknown", "verify", false],
  ["sample.privaterelay.appleid.com", "unknown", "verify", false],
];
for (const [domain, category, decision, listed] of cases) {
  test("reviewed email policy for " + domain, () => {
    assert.equal(snapshot.has(domain), listed);
    const result = analyzeEmail("member@" + domain);
    assert.equal(result.validSyntax, true);
    assert.equal(result.category, category);
    assert.equal(result.decision, decision);
  });
}
