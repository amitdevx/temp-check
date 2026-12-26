const test = require("node:test");
const assert = require("node:assert/strict");
const { createGuard } = require("temp-check");
const { startSignup } = require("../examples/signup");

for (const [email, options, status, challenge] of [
  ["member@mailinator.com", {}, "correction_required", false],
  [
    "member@gmail.com",
    { abuseCheck: async () => "retry" },
    "try_again_later",
    false,
  ],
  [
    "member@gmail.com",
    { abuseCheck: async () => "review" },
    "held_for_review",
    false,
  ],
  [" member@example.org ", {}, "awaiting_email_confirmation", true],
  ["member@gmail.com", {}, "awaiting_email_confirmation", true],
]) {
  test("signup example returns " + status + " for " + email, async () => {
    const recipients = [];
    const input = {
      email,
      username: "member123",
      password: "demo multiword passphrase",
    };
    const result = await startSignup(
      input,
      async (to) => recipients.push(to),
      createGuard(options),
    );
    assert.equal(result, status);
    assert.deepEqual(recipients, challenge ? [email.trim()] : []);
  });
}
