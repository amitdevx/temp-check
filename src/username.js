const defaultReservedWords = require('./data/reserved-words.json');
const defaultBlockedWords = require('./data/blocked-words.json');

const LEET_MAP = {
  '4': 'a',
  '@': 'a',
  '3': 'e',
  '1': 'i',
  '!': 'i',
  '0': 'o',
  '5': 's',
  '$': 's',
  '7': 't',
  '8': 'b'
};

const HOMOGLYPH_MAP = {
  'а': 'a', // Cyrillic
  'с': 'c',
  'е': 'e',
  'о': 'o',
  'р': 'p',
  'х': 'x',
  'у': 'y',
  'ο': 'o', // Greek
  'α': 'a'
};

function normalizeUsername(username) {
  let normalized = username.toLowerCase();
  
  // Homoglyph
  let result = '';
  for (const char of normalized) {
    result += HOMOGLYPH_MAP[char] || char;
  }
  normalized = result;
  
  // Leetspeak
  result = '';
  for (const char of normalized) {
    result += LEET_MAP[char] || char;
  }
  return result;
}

function checkCharsetAndLength(username, options = {}) {
  const { minLength = 3, maxLength = 30 } = options;
  if (username.length < minLength || username.length > maxLength) {
    return { flagged: true, reason: 'length', source: 'charset-length' };
  }
  
  if (!/^[a-zA-Z0-9_-]+$/.test(username)) {
    return { flagged: true, reason: 'charset', source: 'charset-length' };
  }
  
  return { flagged: false };
}

function checkSequentialRepeated(username, options = {}) {
  // Repeated chars (3 or more)
  if (/(.)\1{2,}/.test(username)) {
    return { flagged: true, reason: 'repeated-chars', source: 'pattern' };
  }
  
  // Sequential chars (e.g. abc, 123)
  const seqs = ['abc', 'bcd', 'cde', 'def', 'efg', 'fgh', 'ghi', 'hij', 'ijk', 'jkl', 'klm', 'lmn', 'mno', 'nop', 'opq', 'pqr', 'qrs', 'rst', 'stu', 'tuv', 'uvw', 'vwx', 'wxy', 'xyz', '012', '123', '234', '345', '456', '567', '678', '789'];
  const lower = username.toLowerCase();
  for (const seq of seqs) {
    if (lower.includes(seq)) {
      return { flagged: true, reason: 'sequential-chars', source: 'pattern' };
    }
  }
  
  return { flagged: false };
}

function isAbusedUsername(username, options = {}) {
  if (typeof username !== 'string') return { flagged: false };

  const {
    checkLength = true,
    checkPattern = true,
    reservedWords = defaultReservedWords,
    extraReservedWords = [],
    blockedWords = defaultBlockedWords,
    extraBlockedWords = []
  } = options;

  if (checkLength) {
    const lenCheck = checkCharsetAndLength(username, options);
    if (lenCheck.flagged) return lenCheck;
  }

  if (checkPattern) {
    const patCheck = checkSequentialRepeated(username, options);
    if (patCheck.flagged) return patCheck;
  }

  const normalized = normalizeUsername(username);

  const allReserved = [...reservedWords, ...extraReservedWords];
  for (const word of allReserved) {
    if (normalized === word) {
      return { flagged: true, reason: 'impersonation', source: 'reserved-words' };
    }
  }

  const allBlocked = [...blockedWords, ...extraBlockedWords];
  for (const word of allBlocked) {
    if (normalized === word) {
      return { flagged: true, reason: 'profanity', source: 'blocked-words' };
    }
  }

  return { flagged: false };
}

module.exports = {
  isAbusedUsername,
  normalizeUsername
};
