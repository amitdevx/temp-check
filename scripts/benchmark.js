const { performance } = require("perf_hooks");
const {
  isDisposableEmail,
  isRoleEmail,
  isTypoDomain,
  isTempMail,
} = require("../dist/email");
const { isAbusedUsername } = require("../dist/username");
const { validatePassword, calculateEntropy } = require("../dist/password");

async function benchmark() {
  console.log("--- Benchmarking temp-check release candidate ---");

  const ITERATIONS = 10000;

  // Benchmark Email
  let start = performance.now();
  for (let i = 0; i < ITERATIONS; i++) {
    // using dnsFallback: false so we only measure static lookup
    await isDisposableEmail("test@duck.com", { dnsFallback: false });
  }
  let end = performance.now();
  console.log(
    `isDisposableEmail (static): ${(end - start).toFixed(2)}ms for ${ITERATIONS} ops`,
  );

  start = performance.now();
  for (let i = 0; i < ITERATIONS; i++) {
    isTempMail("test@duck.com");
  }
  end = performance.now();
  console.log(
    `isTempMail (legacy): ${(end - start).toFixed(2)}ms for ${ITERATIONS} ops`,
  );

  start = performance.now();
  for (let i = 0; i < ITERATIONS; i++) {
    isRoleEmail("admin_test@example.com");
  }
  end = performance.now();
  console.log(
    `isRoleEmail: ${(end - start).toFixed(2)}ms for ${ITERATIONS} ops`,
  );

  start = performance.now();
  for (let i = 0; i < ITERATIONS; i++) {
    isTypoDomain("test@gmai.com");
  }
  end = performance.now();
  console.log(
    `isTypoDomain: ${(end - start).toFixed(2)}ms for ${ITERATIONS} ops`,
  );

  // Benchmark Username
  start = performance.now();
  for (let i = 0; i < ITERATIONS; i++) {
    isAbusedUsername("admin_support");
  }
  end = performance.now();
  console.log(
    `isAbusedUsername: ${(end - start).toFixed(2)}ms for ${ITERATIONS} ops`,
  );

  // Benchmark Password
  start = performance.now();
  for (let i = 0; i < ITERATIONS; i++) {
    validatePassword("Strong_Pass_123");
    calculateEntropy("Strong_Pass_123");
  }
  end = performance.now();
  console.log(
    `validatePassword & calculateEntropy: ${(end - start).toFixed(2)}ms for ${ITERATIONS} ops`,
  );

  console.log("--- Benchmark Complete ---");
}

benchmark().catch(console.error);
