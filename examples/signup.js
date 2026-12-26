const { createGuard } = require("temp-check");

const signupGuard = createGuard({ preset: "standard" });

// Supply the application's verification mailer. It creates a pending challenge
// and sends its one-time link. The redemption handler marks ownership verified.
async function startSignup(input, sendOwnershipChallenge, guard = signupGuard) {
  const { decision } = await guard.validateSignup(input);
  switch (decision) {
    case "block":
      return "correction_required";
    case "retry":
      return "try_again_later";
    case "review":
      return "held_for_review";
    case "verify":
    case "allow":
      await sendOwnershipChallenge(input.email.trim());
      return "awaiting_email_confirmation";
    default:
      throw new Error("Unexpected signup decision");
  }
}

module.exports = { startSignup };

if (require.main === module) {
  startSignup(
    {
      username: "sample_member",
      email: "demo@example.org",
      password: "sample only - replace this",
    },
    async (address) => console.log("Demo mailer would send a link to", address),
  ).then(console.log);
}
