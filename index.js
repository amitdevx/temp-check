/**
 * Checks if the provided email is a known temporary or disposable email.
 * Currently checks for @duck.com.
 *
 * @param {string} email - The email address to check.
 * @returns {boolean} - Returns true if the email is a temp email, false otherwise.
 */
function isTempMail(email) {
    if (typeof email !== 'string') {
        return false;
    }

    const lowerCaseEmail = email.toLowerCase();
    
    // Check for duck.com
    if (lowerCaseEmail.endsWith('@duck.com')) {
        return true;
    }

    return false;
}

module.exports = {
    isTempMail
};
