const { createGuard } = require("..");
const guard = createGuard({
  preset: "standard",
  username: { unicode: true, protectedNames: ["EatInformed"] },
});
guard
  .validateSignup({
    username: "अमित",
    email: "demo@duck.com",
    password: "sample only - replace this",
    displayName: "Amit",
  })
  .then(console.log);
