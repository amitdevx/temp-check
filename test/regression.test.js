const test = require("node:test");
const assert = require("node:assert/strict");
const tc = require("..");
const secret = "coffee garden 123 river";
const signup = {
  username: "amit123",
  email: "demo@duck.com",
  password: secret,
};
const hash = require("node:crypto")
  .createHash("sha1")
  .update(secret)
  .digest("hex")
  .toUpperCase();
const missing = async () => {
  throw Object.assign(Error(), { code: "ENODATA" });
};
const fail = async () => {
  throw Error(secret);
};
const offline = () => new Promise(() => {});
for (const [domain, category] of Object.entries({
  "duck.com": "privacy-relay",
  "proton.me": "privacy-mailbox",
  "pm.me": "privacy-mailbox",
  "mailinator.com": "disposable",
  "yopmail.com": "disposable",
  "gmail.com": "personal",
  "example.org": "unknown",
})) {
  test(domain, () =>
    assert.equal(
      tc.analyzeEmail(" Demo@" + domain.toUpperCase() + " ").category,
      category,
    ),
  );
}
for (const input of [
  "@duck.com",
  "a..b@test.com",
  "user@a..com",
  "a@b.com\n",
  "a@127.0.0.1",
  "a@-a.org",
  "a@abc.com/path",
  "a\u200b@google.com",
  null,
  {},
]) {
  test("reject malformed " + JSON.stringify(input), () =>
    assert.equal(tc.analyzeEmail(input).decision, "block"),
  );
}
test("IDNs", () =>
  assert.equal(tc.analyzeEmail("अमित@bücher.de").domain, "xn--bcher-kva.de"));
test("suggestions preserve case", () =>
  assert.equal(tc.suggestEmail("A@gmial.com"), "A@gmail.com"));
test("block takes precedence", () =>
  assert.equal(
    tc.analyzeEmail(signup.email, {
      allowDomains: ["duck.com"],
      blockDomains: ["duck.com"],
    }).decision,
    "block",
  ));
for (const [name, resolveMx, resolve4, routing, d] of [
  [
    "shared infrastructure",
    async () => [{ exchange: "mxa.mailgun.org" }],
    missing,
    "mx",
    "verify",
  ],
  ["null", async () => [{ exchange: "" }], missing, "null-mx", "block"],
  ["implicit", missing, async () => ["192.0.2.1"], "implicit", "verify"],
  ["no route", missing, missing, "no-route", "block"],
  ["network error", fail, missing, "unavailable", "retry"],
  ["timeout", offline, missing, "unavailable", "retry"],
  [
    "NX",
    async () => {
      throw { code: "ENOTFOUND" };
    },
    missing,
    "nxdomain",
    "block",
  ],
]) {
  test("DNS " + name, async () => {
    const r = await tc.checkEmail("a@example.org", {
      mode: "hybrid",
      timeoutMs: 30,
      resolver: { resolveMx, resolve4, resolve6: missing },
    });
    assert.equal(r.routing, routing);
    assert.equal(r.decision, d);
  });
}
test("concurrent checks share lookup and preserve order", async () => {
  let count = 0;
  const c = tc.createEmailChecker({
    mode: "hybrid",
    resolver: {
      resolveMx: async () => {
        count++;
        return [{ exchange: "mx.test" }];
      },
    },
  });
  const rows = await c.checkMany(["x@duck.com", "bad", "y@duck.com"]);
  assert.equal(count, 1);
  assert.deepEqual(
    rows.map((r) => r.decision),
    ["allow", "block", "allow"],
  );
});
test("password regression", () => {
  assert.equal(tc.validatePassword("password", { minLength: 8 }), false);
  assert.equal(tc.validatePassword(secret), true);
  assert.equal(
    tc.validatePassword(
      "\u{1F350}\u{1F34F}\u{1F347}\u{1F34C}\u{1F34D}\u{1F352}\u{1F353}\u{1F34B}",
    ),
    false,
  );
  assert.equal(tc.validatePassword(secret, { maxBytes: 18 }), false);
});
for (const [name, lookupRange, breach, d] of [
  ["positive", async () => hash.slice(5) + ":2", "compromised", "block"],
  ["padding", async () => hash.slice(5) + ":0", "not_found", "allow"],
  ["negative", async () => "A".repeat(35) + ":1", "not_found", "allow"],
  ["malformed", async () => "bad", "unavailable", "retry"],
  ["timeout", offline, "unavailable", "retry"],
  ["network error", fail, "unavailable", "retry"],
]) {
  test("breach " + name, async () => {
    let request;
    const r = await tc.checkPassword(secret, {
      timeoutMs: 20,
      checkBreached: true,
      lookupRange: (p) => {
        request = p;
        return lookupRange();
      },
    });
    assert.equal(request, hash.slice(0, 5));
    assert.equal(r.breach, breach);
    assert.equal(r.decision, d);
    assert.ok(!JSON.stringify(r).includes(secret));
  });
}
test("history", async () => {
  assert.equal(
    (await tc.checkPassword(secret, { verifyReuse: async () => true }))
      .decision,
    "block",
  );
  assert.equal(
    (await tc.checkPassword(secret, { verifyReuse: fail })).decision,
    "retry",
  );
});
for (const [handle, valid] of [
  ["amit123", true],
  ["first", true],
  ["अमित", true],
  ["a_d_m_i_n", false],
  ["аdmin", false],
  ["ａｄｍｉｎ", false],
  ["settings", false],
  ["user\u200b", false],
  ["sυpport", false],
]) {
  test("username " + handle, async () =>
    assert.equal(
      (await tc.checkUsername(handle, { unicode: true })).valid,
      valid,
    ),
  );
}
test("availability", async () => {
  assert.equal(
    (
      await tc.checkUsername("Amit", {
        availability: async (k) => k !== "amit",
      })
    ).decision,
    "block",
  );
  assert.equal(
    (await tc.checkUsername("Amit", { availability: fail })).decision,
    "retry",
  );
});
test("display", () =>
  assert.equal(
    tc.checkDisplayName("EatInformed", { protectedNames: ["eatinformed"] })
      .decision,
    "review",
  ));
test("guard stops on local block", async () => {
  let calls = 0;
  const r = await tc.validateSignup(
    { ...signup, username: "admin" },
    {
      abuseCheck: async () => {
        calls++;
        return "allow";
      },
      password: { checkBreached: true, lookupRange: fail },
    },
  );
  assert.equal(r.decision, "block");
  assert.equal(calls, 0);
  assert.equal(r.checks.password.breach, "not_checked");
});
test("guard status and redaction", async () => {
  const r = await tc.validateSignup(signup);
  assert.equal(r.accepted, true);
  assert.ok(!JSON.stringify(r).includes(secret));
  assert.equal(
    (await tc.validateSignup(signup, { abuseCheck: fail })).decision,
    "retry",
  );
  assert.equal(
    (
      await tc.validateSignup(signup, {
        preset: "free-trial",
        email: { mode: "offline" },
      })
    ).decision,
    "verify",
  );
  assert.throws(() =>
    tc.createGuard({
      preset: "privacy-first",
      password: { checkBreached: true },
    }),
  );
});
test("offline password checks match server", () => {
  for (const s of ["password", secret, "a".repeat(500), "é".repeat(8) + "xyz"])
    assert.equal(tc.passwordIssues(s).length === 0, tc.validatePassword(s));
});
test("protected brand variants", async () => {
  assert.equal(
    (
      await tc.checkUsername("eat_informed", {
        protectedNames: ["EatInformed"],
      })
    ).decision,
    "block",
  );
});
test("rate limit integration", async () => {
  assert.equal(
    (await tc.validateSignup(signup, { abuseCheck: async () => "retry" }))
      .decision,
    "retry",
  );
});
test("network transport sends only prefix and requests padding", async (t) => {
  let call;
  t.mock.method(global, "fetch", async (url, options) => {
    call = { url, options };
    return new Response(hash.slice(5) + ":1");
  });
  const result = await tc.checkPassword(secret, { checkBreached: true });
  assert.equal(result.breach, "compromised");
  assert.equal(
    call.url,
    "https://api.pwnedpasswords.com/range/" + hash.slice(0, 5),
  );
  assert.equal(call.options.headers["Add-Padding"], "true");
});

test("validate ASCII labels after IDN conversion and before DNS", async () => {
  let lookups = 0;
  const checker = tc.createEmailChecker({
    mode: "hybrid",
    resolver: {
      resolveMx: async () => {
        lookups++;
        return [];
      },
    },
  });
  for (const input of ["user@a⑴b.example", "user@a🄁b.example"]) {
    const result = await checker.check(input);
    assert.equal(result.validSyntax, false);
    assert.equal(result.routing, "unchecked");
    assert.equal(result.decision, "block");
  }
  assert.equal(lookups, 0);
});

test("privacy-first guard keeps the callback policy checked at creation", async () => {
  const options = { preset: "privacy-first", password: {}, username: {} };
  const guard = tc.createGuard(options);
  let calls = 0;
  options.password.verifyReuse = async () => {
    calls++;
    return false;
  };
  options.username.availability = async () => {
    calls++;
    return true;
  };
  options.abuseCheck = async () => {
    calls++;
    return "allow";
  };
  assert.equal((await guard.validateSignup(signup)).decision, "allow");
  assert.equal(calls, 0);
});

test("local password policy rejects blank candidates and counts full code points", () => {
  assert.deepEqual(tc.passwordIssues(" \u00a0".repeat(8)), ["COMMON_PASSWORD"]);
  const phrase = "\u{1F350}".repeat(14) + " ";
  assert.equal(
    tc.validatePassword(phrase, { maxLength: 15, maxBytes: 57 }),
    true,
  );
  assert.deepEqual(tc.passwordIssues(phrase, { maxBytes: 56 }), [
    "PASSWORD_TOO_LONG",
  ]);
});
