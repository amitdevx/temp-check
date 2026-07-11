# temp-check

A lightweight, zero-dependency utility to validate user inputs against known temporary and disposable email providers.

## Features

- Simple and fast `isTempMail(email)` function.
- Out-of-the-box support for `@duck.com` and other temporary providers.
- Built-in type checking to gracefully handle invalid inputs.

## Installation

Install using npm:

```bash
npm install temp-check
```

## Usage

```javascript
const { isTempMail } = require('temp-check');

// Returns true for temporary/disposable emails
console.log(isTempMail('user@duck.com')); // true

// Returns false for valid/standard emails
console.log(isTempMail('user@gmail.com')); // false

// Gracefully handles invalid inputs
console.log(isTempMail(12345)); // false
```

## License

MIT
