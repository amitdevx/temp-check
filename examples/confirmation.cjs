// In-memory test mailbox for one signup. Production uses the provider's mailer
// and confirmation endpoint described in docs/signup.md.
const { randomUUID } = require("node:crypto");
const { startSignup } = require("./signup.js");

async function main() {
  const mailbox = [];
  const pending = new Map();
  const status = await startSignup(
    {
      email: "reader@example.org",
      username: "sample_member",
      password: "sample phrase for this example",
    },
    async (email) => {
      const token = randomUUID();
      pending.set(token, { email, expires: Date.now() + 15 * 60_000 });
      mailbox.push({ to: email, token });
    },
  );
  console.log(status);
  if (status !== "awaiting_email_confirmation") return;

  function confirm(token) {
    const signup = pending.get(token);
    pending.delete(token);
    if (!signup || signup.expires <= Date.now()) return "invalid_confirmation";
    return "verified " + signup.email;
  }

  const [message] = mailbox;
  console.log(confirm(message.token));
  console.log(confirm(message.token));
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
