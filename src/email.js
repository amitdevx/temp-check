const dns = require('dns');
const net = require('net');
const disposableDomains = new Set(require('./data/disposable-domains.json'));

const ROLE_PREFIXES = new Set(['admin', 'support', 'noreply', 'info', 'webmaster']);
const FREE_PROVIDERS = new Set(['gmail.com', 'yahoo.com', 'outlook.com', 'icloud.com', 'hotmail.com']);
const MAJOR_PROVIDERS = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com'];

// Helper to safely parse email
function parseEmail(email) {
  if (typeof email !== 'string') return null;
  const parts = email.toLowerCase().split('@');
  if (parts.length !== 2) return null;
  return { local: parts[0], domain: parts[1] };
}

async function checkMxRecords(domain, timeoutMs) {
  return new Promise((resolve) => {
    let timer;
    let finished = false;

    const finish = (result) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      resolve(result);
    };

    timer = setTimeout(() => finish(false), timeoutMs);

    dns.resolveMx(domain, (err, addresses) => {
      if (err || !addresses || addresses.length === 0) {
        return finish(false);
      }
      
      const disposableMx = ['mailgun.org', '10minutemail.com', 'guerrillamail.com'];
      for (const record of addresses) {
        for (const badMx of disposableMx) {
          if (record.exchange.includes(badMx)) {
            return finish(true);
          }
        }
      }
      finish(false);
    });
  });
}

async function probeCatchAll(domain, timeoutMs) {
  return new Promise((resolve) => {
    let timer;
    let finished = false;

    const finish = (result) => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      resolve(result);
    };

    timer = setTimeout(() => finish(false), timeoutMs);

    dns.resolveMx(domain, (err, addresses) => {
      if (err || !addresses || addresses.length === 0) return finish(false);
      
      const mx = addresses.sort((a, b) => a.priority - b.priority)[0].exchange;
      const socket = net.createConnection(25, mx);
      
      let step = 0;
      let buffer = '';

      socket.setTimeout(timeoutMs);
      socket.on('timeout', () => { socket.destroy(); finish(false); });
      socket.on('error', () => { socket.destroy(); finish(false); });
      
      socket.on('data', (data) => {
        buffer += data.toString();
        let lineEnd = buffer.indexOf('\n');
        
        while (lineEnd !== -1) {
          const line = buffer.substring(0, lineEnd).trim();
          buffer = buffer.substring(lineEnd + 1);
          lineEnd = buffer.indexOf('\n');
          
          if (line.match(/^\d{3}-/)) continue; // multi-line
          
          if (line.startsWith('5')) {
            socket.destroy();
            return finish(false);
          }

          if (line.startsWith('220') && step === 0) {
            step++;
            socket.write('EHLO temp-check.local\r\n');
          } else if (line.startsWith('250') && step === 1) {
            step++;
            socket.write('MAIL FROM:<probe@example.com>\r\n');
          } else if (line.startsWith('250') && step === 2) {
            step++;
            const randomLocal = 'probe_' + Math.random().toString(36).substring(2, 10);
            socket.write(`RCPT TO:<${randomLocal}@${domain}>\r\n`);
          } else if (line.startsWith('250') && step === 3) {
            socket.write('QUIT\r\n');
            socket.destroy();
            return finish(true);
          } else if (line.startsWith('550') && step === 3) {
            socket.write('QUIT\r\n');
            socket.destroy();
            return finish(false);
          }
        }
      });
    });
  });
}

async function isDisposableEmail(email, options = {}) {
  const { dnsFallback = true, checkCatchAll = false, timeoutMs = 1500 } = options;
  const parsed = parseEmail(email);
  if (!parsed) return { flagged: false };
  
  const { domain } = parsed;

  if (disposableDomains.has(domain)) {
    return { flagged: true, reason: 'disposable', source: 'static' };
  }

  if (dnsFallback) {
    const isDisposableMx = await checkMxRecords(domain, timeoutMs);
    if (isDisposableMx) {
      return { flagged: true, reason: 'disposable', source: 'dns' };
    }
  }

  if (checkCatchAll) {
    const isCatchAll = await probeCatchAll(domain, timeoutMs);
    if (isCatchAll) {
      return { flagged: true, reason: 'catch-all', source: 'smtp-probe' };
    }
  }

  return { flagged: false };
}

function isRoleEmail(email, options = {}) {
  const parsed = parseEmail(email);
  if (!parsed) return { flagged: false };
  
  const localBase = parsed.local.split('+')[0]; // strip plus-alias for role check
  if (ROLE_PREFIXES.has(localBase)) {
    return { flagged: true, reason: 'role-based', source: 'static' };
  }
  return { flagged: false };
}

function isFreeEmail(email, options = {}) {
  const parsed = parseEmail(email);
  if (!parsed) return { flagged: false };
  
  if (FREE_PROVIDERS.has(parsed.domain)) {
    return { flagged: true, reason: 'free-provider', source: 'static' };
  }
  return { flagged: false };
}

function hasPlusAlias(email, options = {}) {
  const parsed = parseEmail(email);
  if (!parsed) return { flagged: false };
  
  if (parsed.local.includes('+')) {
    return { flagged: true, reason: 'plus-alias', source: 'regex' };
  }
  return { flagged: false };
}

function damerauLevenshtein(a, b) {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const matrix = [];
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
    if (i === 0) {
      for (let j = 1; j <= a.length; j++) matrix[0][j] = j;
    }
  }
  
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      let cost = (b.charAt(i - 1) === a.charAt(j - 1)) ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1, // insertion
        matrix[i][j - 1] + 1, // deletion
        matrix[i - 1][j - 1] + cost // substitution
      );
      
      // Transposition
      if (i > 1 && j > 1 && b.charAt(i - 1) === a.charAt(j - 2) && b.charAt(i - 2) === a.charAt(j - 1)) {
        matrix[i][j] = Math.min(matrix[i][j], matrix[i - 2][j - 2] + cost);
      }
    }
  }
  return matrix[b.length][a.length];
}

function isTypoDomain(email, options = {}) {
  const parsed = parseEmail(email);
  if (!parsed) return { flagged: false };
  
  const { domain } = parsed;
  const whitelist = ['mail.com', 'ymail.com', 'rocketmail.com', 'googlemail.com'];
  
  if (MAJOR_PROVIDERS.includes(domain) || whitelist.includes(domain)) {
    return { flagged: false };
  }

  for (const provider of MAJOR_PROVIDERS) {
    if (Math.abs(domain.length - provider.length) > 1) continue;
    const distance = damerauLevenshtein(domain, provider);
    if (distance === 1) {
      return { flagged: true, reason: 'typo-domain', source: 'levenshtein' };
    }
  }

  return { flagged: false };
}

// Thin wrapper for backward compatibility
// It needs to be synchronous since the old function was synchronous.
// So we just check the static list here.
function isTempMail(email) {
  const parsed = parseEmail(email);
  if (!parsed) return false;
  return disposableDomains.has(parsed.domain);
}

module.exports = {
  isDisposableEmail,
  isRoleEmail,
  isFreeEmail,
  hasPlusAlias,
  isTypoDomain,
  isTempMail
};
