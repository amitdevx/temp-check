const crypto = require('crypto');
const https = require('https');

class PasswordLengthError extends Error {
  constructor(message) {
    super(message);
    this.name = 'PasswordLengthError';
  }
}

function calculateEntropy(password) {
  let poolSize = 0;
  if (/[a-z]/.test(password)) poolSize += 26;
  if (/[A-Z]/.test(password)) poolSize += 26;
  if (/[0-9]/.test(password)) poolSize += 10;
  if (/[^a-zA-Z0-9]/.test(password)) poolSize += 32; // rough estimate for specials
  
  if (poolSize === 0) return 0;
  return password.length * Math.log2(poolSize);
}

function checkSequentialRepeated(password) {
  // Repeated chars (3 or more)
  if (/(.)\1{2,}/.test(password)) return true;
  
  // Sequential chars (e.g. abc, 123)
  const seqs = ['abc', 'bcd', 'cde', 'def', 'efg', 'fgh', 'ghi', 'hij', 'ijk', 'jkl', 'klm', 'lmn', 'mno', 'nop', 'opq', 'pqr', 'qrs', 'rst', 'stu', 'tuv', 'uvw', 'vwx', 'wxy', 'xyz', '012', '123', '234', '345', '456', '567', '678', '789', 'qwerty', 'asdfgh', 'zxcvbn'];
  const lower = password.toLowerCase();
  for (const seq of seqs) {
    if (lower.includes(seq)) return true;
  }
  
  return false;
}

function checkBreached(password) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha1').update(password).digest('hex').toUpperCase();
    const prefix = hash.slice(0, 5);
    const suffix = hash.slice(5);

    https.get(`https://api.pwnedpasswords.com/range/${prefix}`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode !== 200) {
          // If API fails, fail open (allow password)
          return resolve(false);
        }
        const lines = data.split('\n');
        for (const line of lines) {
          const [hashSuffix] = line.split(':');
          if (hashSuffix === suffix) {
            return resolve(true); // Breached
          }
        }
        resolve(false);
      });
    }).on('error', () => {
      // Fail open on network error
      resolve(false);
    });
  });
}

/**
 * Validates a password. If checkBreached is true, returns a Promise<boolean>.
 * Otherwise, returns a boolean.
 */
function validatePassword(password, options = {}) {
  if (typeof password !== 'string') return false;

  const {
    maxLength = 128,
    minLength = 8,
    checkBreached: shouldCheckBreached = false
  } = options;

  if (password.length > maxLength) {
    return shouldCheckBreached ? Promise.resolve(false) : false;
  }

  if (password.length < minLength) {
    return shouldCheckBreached ? Promise.resolve(false) : false;
  }

  // Null-byte / control-character rejection
  if (/[\x00-\x1F\x7F]/.test(password)) {
    return shouldCheckBreached ? Promise.resolve(false) : false;
  }

  // Pattern checks
  if (checkSequentialRepeated(password)) {
    return shouldCheckBreached ? Promise.resolve(false) : false;
  }

  // Calculate entropy (accessible via options/callback if needed, but not blocking on it)
  const entropy = calculateEntropy(password);
  // We don't block on entropy, just calculate it. In a real app we might expose it.

  if (shouldCheckBreached) {
    return checkBreached(password).then(isBreached => {
      return !isBreached;
    });
  }

  return true;
}

module.exports = {
  validatePassword,
  PasswordLengthError,
  calculateEntropy
};
