import { analyzeEmail } from "temp-check/offline";
import { checkPassword } from "temp-check/password";

for (const [email, candidate] of [
  ["reader@example.org", "sample phrase for this example"],
  ["reader@mailinator.com", "short"],
]) {
  const address = analyzeEmail(email);
  const password = await checkPassword(candidate, { context: { email } });
  console.log(email, address.decision, password.decision);
}
