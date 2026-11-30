/**
 * Strict input validation and sanitization helpers to prevent
 * mysql2 object-to-SQL expansion, type confusion, and LIKE wildcard abuse.
 */

const createBadRequest = (message) => {
  const err = new Error(message);
  err.status = 400;
  return err;
};

/**
 * Ensures value is a non-empty string (unless allowEmpty is true) and within maxLength.
 */
export const requireString = (value, fieldName, { allowEmpty = false, maxLength = 500 } = {}) => {
  if (typeof value !== 'string') {
    throw createBadRequest(`Invalid ${fieldName}: expected a string.`);
  }
  const trimmed = value.trim();
  if (!allowEmpty && trimmed.length === 0) {
    throw createBadRequest(`${fieldName} cannot be empty.`);
  }
  if (trimmed.length > maxLength) {
    throw createBadRequest(`${fieldName} exceeds maximum length of ${maxLength} characters.`);
  }
  return trimmed;
};

/**
 * Ensures value is a positive safe integer (accepts number or numeric string).
 */
export const requirePositiveInt = (value, fieldName) => {
  if (typeof value === 'number') {
    if (!Number.isSafeInteger(value) || value <= 0) {
      throw createBadRequest(`Invalid ${fieldName}: expected a positive integer.`);
    }
    return value;
  }
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) {
    const parsed = Number(value.trim());
    if (Number.isSafeInteger(parsed) && parsed > 0) {
      return parsed;
    }
  }
  throw createBadRequest(`Invalid ${fieldName}: expected a positive integer.`);
};

/**
 * Ensures value is a non-empty array of positive integers (e.g., for SQL IN (?)).
 */
export const requireIntArray = (arr, fieldName, { maxItems = 100 } = {}) => {
  if (!Array.isArray(arr) || arr.length === 0) {
    throw createBadRequest(`Invalid ${fieldName}: expected a non-empty array.`);
  }
  if (arr.length > maxItems) {
    throw createBadRequest(`${fieldName} cannot contain more than ${maxItems} items.`);
  }
  return arr.map((item, idx) => requirePositiveInt(item, `${fieldName}[${idx}]`));
};

/**
 * Ensures value is a string belonging to an explicit allowlist.
 */
export const requireEnum = (value, allowedValues, fieldName) => {
  if (typeof value !== 'string' || !allowedValues.includes(value)) {
    throw createBadRequest(`Invalid ${fieldName}: must be one of [${allowedValues.join(', ')}].`);
  }
  return value;
};

/**
 * Escapes MySQL LIKE wildcards (%, _, \) so user input is matched literally.
 */
export const escapeLikePattern = (value) => {
  if (typeof value !== 'string') {
    return '';
  }
  return value.trim().replace(/[\\%_]/g, '\\$&');
};
