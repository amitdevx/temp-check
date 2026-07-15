export interface CheckResult {
  flagged: boolean;
  reason?: string;
  source?: string;
}

export interface DisposableEmailOptions {
  dnsFallback?: boolean;
  timeoutMs?: number;
  checkCatchAll?: boolean;
}

export interface AbusedUsernameOptions {
  checkLength?: boolean;
  checkPattern?: boolean;
  minLength?: number;
  maxLength?: number;
  reservedWords?: string[];
  extraReservedWords?: string[];
  blockedWords?: string[];
  extraBlockedWords?: string[];
}

export interface PasswordOptions {
  maxLength?: number;
  minLength?: number;
  checkBreached?: boolean;
}

export declare function isDisposableEmail(email: string, options?: DisposableEmailOptions): Promise<CheckResult>;
export declare function isRoleEmail(email: string): CheckResult;
export declare function isFreeEmail(email: string): CheckResult;
export declare function hasPlusAlias(email: string): CheckResult;
export declare function isTypoDomain(email: string): CheckResult;
export declare function isTempMail(email: string): boolean;

export declare function isAbusedUsername(username: string, options?: AbusedUsernameOptions): CheckResult;
export declare function normalizeUsername(username: string): string;

export declare function validatePassword(password: string, options?: PasswordOptions & { checkBreached: true }): Promise<boolean>;
export declare function validatePassword(password: string, options?: PasswordOptions & { checkBreached?: false }): boolean;

export declare class PasswordLengthError extends Error {
  constructor(message: string);
}

export declare function calculateEntropy(password: string): number;
