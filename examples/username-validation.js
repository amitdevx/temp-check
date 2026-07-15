const { isAbusedUsername } = require('../index');

function runExamples() {
  console.log('--- Username Validation Examples ---\n');

  // 1. Impersonation Check (Reserved words)
  const impersonation = isAbusedUsername('admin');
  console.log('Checking username: "admin"');
  console.log(impersonation);
  // { flagged: true, reason: 'impersonation', source: 'reserved-words' }

  // 2. Custom Reserved Words (Extending the dictionary)
  const brandImpersonation = isAbusedUsername('mybrand', { 
    extraReservedWords: ['mybrand'] 
  });
  console.log('\nChecking username: "mybrand" with custom extraReservedWords');
  console.log(brandImpersonation);

  // 3. Leetspeak / Homoglyph Normalization
  // It normalizes "adm1n" to "admin" before checking against reserved words.
  const leetspeak = isAbusedUsername('adm1n');
  console.log('\nChecking leetspeak username: "adm1n"');
  console.log(leetspeak);

  // 4. Sequential Characters
  const sequential = isAbusedUsername('user1234');
  console.log('\nChecking username with sequential chars: "user1234"');
  console.log(sequential);

  // 5. Valid Username
  const valid = isAbusedUsername('john_doe_99');
  console.log('\nChecking valid username: "john_doe_99"');
  console.log(valid);
}

runExamples();
