const test = require("node:test");
const assert = require("node:assert");
const { isAbusedUsername, normalizeUsername } = require("../dist/username");

test("Username validation tests", async (t) => {
  await t.test("length and charset", () => {
    assert.strictEqual(isAbusedUsername("a").flagged, true);
    assert.strictEqual(isAbusedUsername("a".repeat(31)).flagged, true);
    assert.strictEqual(isAbusedUsername("invalid@user").flagged, true);
    assert.strictEqual(isAbusedUsername("valid_user_42").flagged, false);
  });

  await t.test("sequential and repeated", () => {
    assert.strictEqual(isAbusedUsername("user111").flagged, false);
    assert.strictEqual(isAbusedUsername("abcuser").flagged, false);
  });

  await t.test("reserved words / impersonation", () => {
    assert.strictEqual(isAbusedUsername("admin").flagged, true);
    assert.strictEqual(isAbusedUsername("support").flagged, true);
    assert.strictEqual(
      isAbusedUsername("myceo", { extraReservedWords: ["myceo"] }).flagged,
      true,
    );
    // Should NOT flag Scunthorpe-like false positives
    assert.strictEqual(isAbusedUsername("scunthorpe").flagged, false);
    assert.strictEqual(isAbusedUsername("badminton").flagged, false);
    assert.strictEqual(isAbusedUsername("groot").flagged, false);
  });

  await t.test("profanity", () => {
    assert.strictEqual(isAbusedUsername("fuck").flagged, true);
    assert.strictEqual(
      isAbusedUsername("competitor_name", {
        extraBlockedWords: ["competitor_name"],
      }).flagged,
      true,
    );
  });

  await t.test("leetspeak / homoglyph normalization", () => {
    assert.strictEqual(isAbusedUsername("adm1n").flagged, true);
    assert.strictEqual(isAbusedUsername("supp0rt").flagged, true);
    assert.strictEqual(isAbusedUsername("аdmin").flagged, true); // cyrillic a
  });
});
