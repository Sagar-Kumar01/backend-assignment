/**
 * Validation Utilities
 *
 * Rules:
 *   - URLs must start with http:// or https://
 *   - URL max length: 2048 characters
 *   - Max URLs per array per request: 20
 *   - name and sku must be non-empty strings
 */

const MAX_URL_LENGTH = 2048;
const MAX_URLS_PER_ARRAY = 20;

/**
 * Validate a single URL string.
 * @param {string} url
 * @returns {string|null} Error message or null if valid
 */
export const validateUrl = (url) => {
  if (typeof url !== "string") {
    return `URL must be a string, got ${typeof url}`;
  }

  if (url.length > MAX_URL_LENGTH) {
    return `URL exceeds maximum length of ${MAX_URL_LENGTH} characters`;
  }

  if (!/^https?:\/\/.+/i.test(url)) {
    return `URL must start with http:// or https://: "${url}"`;
  }

  return null;
};

/**
 * Validate an array of URLs.
 * @param {any} urls
 * @param {string} fieldName
 * @returns {string|null} Error message or null if valid
 */
export const validateUrlArray = (urls, fieldName) => {
  if (!Array.isArray(urls)) {
    return `${fieldName} must be an array`;
  }

  if (urls.length > MAX_URLS_PER_ARRAY) {
    return `${fieldName} exceeds maximum of ${MAX_URLS_PER_ARRAY} URLs per request`;
  }

  for (let i = 0; i < urls.length; i++) {
    const error = validateUrl(urls[i]);
    if (error) {
      return `${fieldName}[${i}]: ${error}`;
    }
  }

  return null;
};

/**
 * Validate POST /request body.
 * @param {any} body
 * @returns {{ valid: boolean, errors?: string[] }}
 */
export const validateRequestBody = (body) => {
  const errors = [];

  if (body === null || body === undefined || typeof body !== "object") {
    return { valid: false, errors: ["Request body must be a JSON object"] };
  }

  if (!("user_id" in body) || body.user_id === undefined || body.user_id === null) {
    errors.push("user_id is required");
  } else if (typeof body.user_id !== "string" || body.user_id.trim() === "") {
    errors.push("user_id must be a non-empty string");
  }

  if (!("payload" in body) || body.payload === undefined) {
    errors.push("payload is required");
  }

  return errors.length > 0 ? { valid: false, errors } : { valid: true };
};

/**
 * Validate POST /products body.
 * @param {any} body
 * @returns {{ valid: boolean, errors?: string[] }}
 */
export const validateProductCreate = (body) => {
  const errors = [];

  if (body === null || body === undefined || typeof body !== "object") {
    return { valid: false, errors: ["Request body must be a JSON object"] };
  }

  // Required fields
  if (!("name" in body) || typeof body.name !== "string" || body.name.trim() === "") {
    errors.push("name is required and must be a non-empty string");
  }

  if (!("sku" in body) || typeof body.sku !== "string" || body.sku.trim() === "") {
    errors.push("sku is required and must be a non-empty string");
  }

  // Optional URL arrays
  if ("image_urls" in body && body.image_urls !== undefined) {
    const urlError = validateUrlArray(body.image_urls, "image_urls");
    if (urlError) errors.push(urlError);
  }

  if ("video_urls" in body && body.video_urls !== undefined) {
    const urlError = validateUrlArray(body.video_urls, "video_urls");
    if (urlError) errors.push(urlError);
  }

  return errors.length > 0 ? { valid: false, errors } : { valid: true };
};

/**
 * Validate POST /products/:id/media body.
 * @param {any} body
 * @returns {{ valid: boolean, errors?: string[] }}
 */
export const validateMediaAppend = (body) => {
  const errors = [];

  if (body === null || body === undefined || typeof body !== "object") {
    return { valid: false, errors: ["Request body must be a JSON object"] };
  }

  const hasImages = "image_urls" in body && Array.isArray(body.image_urls) && body.image_urls.length > 0;
  const hasVideos = "video_urls" in body && Array.isArray(body.video_urls) && body.video_urls.length > 0;

  if (!hasImages && !hasVideos) {
    errors.push("At least one of image_urls or video_urls must be provided and non-empty");
  }

  if (hasImages) {
    const urlError = validateUrlArray(body.image_urls, "image_urls");
    if (urlError) errors.push(urlError);
  }

  if (hasVideos) {
    const urlError = validateUrlArray(body.video_urls, "video_urls");
    if (urlError) errors.push(urlError);
  }

  return errors.length > 0 ? { valid: false, errors } : { valid: true };
};
