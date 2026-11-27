import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE_BYTES } from './constants.js';

export function isValidHttpUrl(value) {
  if (!value || typeof value !== 'string') return false;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function getFaviconUrl(value) {
  if (!isValidHttpUrl(value)) return null;
  try {
    const parsed = new URL(value.trim());
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=128`;
  } catch {
    return null;
  }
}

export function isValidIsoDate(value) {
  if (!value || typeof value !== 'string') return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function validateResourceInput(data, { isShopping = false, validCategories = [] } = {}) {
  const errors = {};

  const title = String(data.title || '').trim();
  if (!title) {
    errors.title = 'Title is required.';
  } else if (title.length > 200) {
    errors.title = 'Title must be 200 characters or fewer.';
  }

  const description = String(data.description || '').trim();
  if (!description) {
    errors.description = 'Description is required.';
  } else if (description.length > 500) {
    errors.description = 'Description must be 500 characters or fewer.';
  }

  const url = String(data.url || '').trim();
  if (!url) {
    errors.url = 'Destination URL is required.';
  } else if (!isValidHttpUrl(url)) {
    errors.url = 'URL must start with http:// or https://.';
  }

  const category = String(data.category || '').trim();
  if (!category) {
    errors.category = 'Category is required.';
  } else if (validCategories.length > 0 && !validCategories.includes(category)) {
    errors.category = 'Please select a valid category.';
  }

  if (!isValidIsoDate(data.publishedAt)) {
    errors.publishedAt = 'Published date must be in YYYY-MM-DD format.';
  }

  const order = Number(data.order);
  if (!Number.isInteger(order) || order < 1) {
    errors.order = 'Order must be a whole number (1 or greater).';
  }

  if (isShopping && data.priceLabel && String(data.priceLabel).length > 40) {
    errors.priceLabel = 'Price label must be 40 characters or fewer.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateImageFile(file) {
  if (!file) return { valid: false, error: 'No file selected.' };
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: 'Unsupported image format. Please choose a JPEG, PNG, WebP, or GIF file.',
    };
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return {
      valid: false,
      error: 'Image exceeds the 2 MB maximum size limit.',
    };
  }
  return { valid: true, error: null };
}

export function getExtensionFromMime(mimeType) {
  switch (mimeType) {
    case 'image/jpeg':
      return 'jpg';
    case 'image/png':
      return 'png';
    case 'image/webp':
      return 'webp';
    case 'image/gif':
      return 'gif';
    default:
      return 'png';
  }
}
