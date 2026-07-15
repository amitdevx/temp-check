const { isDisposableEmail, isRoleEmail, hasPlusAlias, isTypoDomain } = require('../index');

async function runExamples() {
  console.log('--- Email Validation Examples ---\n');

  // 1. Basic disposable email check (static list only)
  const duckRes = await isDisposableEmail('user@duck.com', { dnsFallback: false });
  console.log('Is user@duck.com disposable?');
  console.log(duckRes); 
  // { flagged: true, reason: 'disposable', source: 'static' }

  // 2. DNS MX Fallback (checking a hypothetical new disposable domain)
  // (In real life, this probes the MX record if not in static list)
  const unknownRes = await isDisposableEmail('user@unknown-temp-mail.com', { dnsFallback: true });
  console.log('\nIs user@unknown-temp-mail.com disposable (with DNS fallback)?');
  console.log(unknownRes);

  // 3. Catch-all Probe
  const catchAllRes = await isDisposableEmail('probe@gmail.com', { checkCatchAll: true });
  console.log('\nIs probe@gmail.com a catch-all?');
  console.log(catchAllRes);

  // 4. Role-based email check
  const roleRes = isRoleEmail('admin@mycompany.com');
  console.log('\nIs admin@mycompany.com a role-based email?');
  console.log(roleRes);

  // 5. Plus-alias check
  const aliasRes = hasPlusAlias('john.doe+newsletter@gmail.com');
  console.log('\nDoes john.doe+newsletter@gmail.com use a plus-alias?');
  console.log(aliasRes);

  // 6. Typo-domain check (Levenshtein distance)
  const typoRes = isTypoDomain('user@gmai.com');
  console.log('\nIs user@gmai.com a typo of a major provider?');
  console.log(typoRes);
}

runExamples();
