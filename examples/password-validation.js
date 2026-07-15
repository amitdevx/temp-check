const { validatePassword, calculateEntropy, PasswordLengthError } = require('../index');

async function runExamples() {
  console.log('--- Password Validation Examples ---\n');

  // 1. Valid password
  const isValid = validatePassword('Super$ecure_Passw0rd!');
  console.log('Is "Super$ecure_Passw0rd!" valid?');
  console.log(isValid); // true

  // 2. Sequential patterns are rejected
  const isPattern = validatePassword('qwerty12345');
  console.log('\nIs "qwerty12345" valid?');
  console.log(isPattern); // false

  // 3. DoS Protection (Max Length)
  console.log('\nChecking overly long password (DoS vector)...');
  const isTooLong = validatePassword('a'.repeat(200)); // default maxLength is 128
  console.log('Is overly long password valid?');
  console.log(isTooLong); // false

  // 4. Entropy Calculation
  const pass = 'CorrectHorseBatteryStaple_99!';
  const entropy = calculateEntropy(pass);
  console.log(`\nEntropy for "${pass}":`);
  console.log(entropy.toFixed(2), 'bits');

  // 5. Check against HaveIBeenPwned API (Async)
  // Warning: This makes a network request
  console.log('\nChecking breached password against HaveIBeenPwned API...');
  const isPwned = await validatePassword('password123', { checkBreached: true });
  // validatePassword returns true if valid (NOT breached), false if breached/invalid.
  console.log('Is "password123" safe to use (not breached)?');
  console.log(isPwned);
}

runExamples();
