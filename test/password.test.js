const test = require("node:test");
const assert = require("node:assert");
const {
  validatePassword,
  PasswordLengthError,
  calculateEntropy,
} = require("../dist/password");

test("Password validation tests", async (t) => {
  await t.test("length check", () => {
    assert.strictEqual(validatePassword("ab".repeat(129)), false);

    assert.strictEqual(validatePassword("short"), false);
    assert.strictEqual(validatePassword("valid_password_42"), true);
  });

  await t.test("null byte check", () => {
    assert.strictEqual(validatePassword("valid\x00password_long"), false);
  });

  await t.test("short and common passwords", () => {
    assert.strictEqual(validatePassword("qwerty1234"), false);
    assert.strictEqual(validatePassword("pass111word"), false);
  });

  await t.test("entropy calculation", () => {
    const entropy = calculateEntropy("password");
    assert.ok(entropy > 0);
  });

  await t.test(
    "async breach check (mocked or just short circuit)",
    async () => {
      // just test that it returns a promise when checkBreached is true
      const result = validatePassword("short", { checkBreached: true });
      assert.ok(result instanceof Promise);
      const resolved = await result;
      assert.strictEqual(resolved, false);
    },
  );
});
