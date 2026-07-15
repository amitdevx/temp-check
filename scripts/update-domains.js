const https = require('https');
const fs = require('fs');
const path = require('path');

const DOMAINS_URL = 'https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/master/disposable_email_blocklist.conf';
const DEST_FILE = path.join(__dirname, '../src/data/disposable-domains.json');

https.get(DOMAINS_URL, (res) => {
  if (res.statusCode !== 200) {
    console.error(`Failed to fetch domains. Status code: ${res.statusCode}`);
    process.exit(1);
  }

  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    // Parse the file (lines of domains)
    const domains = data
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0 && !line.startsWith('//'));
      
    // Write back as JSON
    fs.writeFileSync(DEST_FILE, JSON.stringify(domains, null, 2));
    console.log(`Successfully updated ${domains.length} disposable domains.`);
  });
}).on('error', (err) => {
  console.error('Error fetching disposable domains:', err.message);
  process.exit(1);
});
