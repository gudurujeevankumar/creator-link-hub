export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const FILENAME_REGEX = /^[a-z0-9][a-z0-9-]{0,63}\.(jpg|jpeg|png|webp|gif)$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const EDUCATION_ALLOWED_KEYS = new Set([
  'id',
  'title',
  'description',
  'category',
  'image',
  'url',
  'publishedAt',
  'featured',
  'active',
  'order',
]);

const SHOPPING_ALLOWED_KEYS = new Set([
  ...EDUCATION_ALLOWED_KEYS,
  'priceLabel',
  'affiliateDisclosure',
]);

export function isValidHttpUrl(value) {
  if (typeof value !== 'string') return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isValidIsoDate(value) {
  if (typeof value !== 'string' || !ISO_DATE_REGEX.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

export function detectImageSignature(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  // GIF: GIF87a or GIF89a
  const gifHeader = buffer.subarray(0, 6).toString('ascii');
  if (gifHeader === 'GIF87a' || gifHeader === 'GIF89a') {
    return 'image/gif';
  }
  return null;
}

export function validateAndBuildImageAsset(imageInput) {
  if (!imageInput || typeof imageInput !== 'object') {
    throw new Error('Invalid image payload.');
  }

  const { targetPath, base64, mimeType, filename } = imageInput;
  if (typeof targetPath !== 'string') {
    throw new Error('Image targetPath is required.');
  }

  let sectionDir = null;
  if (targetPath.startsWith('/images/education/')) {
    sectionDir = 'public/images/education';
  } else if (targetPath.startsWith('/images/shopping/')) {
    sectionDir = 'public/images/shopping';
  } else {
    throw new Error('Image destination directory is not allowed.');
  }

  if (typeof filename !== 'string' || !FILENAME_REGEX.test(filename)) {
    throw new Error('Invalid image filename.');
  }

  const expectedPublicPath = sectionDir === 'public/images/education'
    ? `/images/education/${filename}`
    : `/images/shopping/${filename}`;

  if (targetPath !== expectedPublicPath) {
    throw new Error('Image targetPath does not match constructed safe path.');
  }

  if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error('Unsupported image MIME type.');
  }

  if (typeof base64 !== 'string' || base64.length === 0) {
    throw new Error('Image Base64 data is required.');
  }

  const normalizedInput = base64.replace(/\s+/g, '');
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normalizedInput) || normalizedInput.length % 4 !== 0) {
    throw new Error('Invalid Base64 image encoding.');
  }

  const decoded = Buffer.from(normalizedInput, 'base64');
  if (decoded.toString('base64') !== normalizedInput) {
    throw new Error('Non-canonical Base64 image encoding rejected.');
  }

  if (decoded.length === 0 || decoded.length > MAX_IMAGE_BYTES) {
    throw new Error('Decoded image exceeds the 2 MB maximum size limit.');
  }

  const detectedMime = detectImageSignature(decoded);
  if (!detectedMime || detectedMime !== mimeType) {
    throw new Error('Image file signature does not match declared MIME type.');
  }

  return {
    repoPath: `${sectionDir}/${filename}`,
    base64: normalizedInput,
  };
}

export function validateResourceRecord(record, section) {
  const isShopping = section === 'shopping';
  const allowedKeys = isShopping ? SHOPPING_ALLOWED_KEYS : EDUCATION_ALLOWED_KEYS;

  if (!record || typeof record !== 'object' || Array.isArray(record)) {
    throw new Error('Resource record must be an object.');
  }

  for (const key of Object.keys(record)) {
    if (!allowedKeys.has(key)) {
      throw new Error(`Unknown field "${key}" is not allowed.`);
    }
  }

  if (typeof record.id !== 'string' || !/^(edu|shop)-[a-z0-9-]{2,32}$/.test(record.id)) {
    throw new Error('Invalid resource id.');
  }
  if (typeof record.title !== 'string' || record.title.trim().length === 0 || record.title.length > 200) {
    throw new Error('Invalid resource title.');
  }
  if (
    typeof record.description !== 'string' ||
    record.description.trim().length === 0 ||
    record.description.length > 500
  ) {
    throw new Error('Invalid resource description.');
  }
  if (typeof record.category !== 'string' || record.category.trim().length === 0) {
    throw new Error('Invalid resource category.');
  }
  if (!isValidHttpUrl(record.url)) {
    throw new Error('Resource url must be a valid HTTP or HTTPS URL.');
  }
  if (!isValidIsoDate(record.publishedAt)) {
    throw new Error('Resource publishedAt must be a valid YYYY-MM-DD date.');
  }
  if (typeof record.active !== 'boolean' || typeof record.featured !== 'boolean') {
    throw new Error('Resource active and featured flags must be booleans.');
  }
  if (!Number.isInteger(record.order) || record.order < 1) {
    throw new Error('Resource order must be a positive integer.');
  }
  if (
    typeof record.image !== 'string' ||
    (!record.image.startsWith('/images/') && record.image !== '/images/placeholder.svg')
  ) {
    throw new Error('Resource image path must be a local /images/ path.');
  }

  if (isShopping) {
    if (record.priceLabel !== undefined && (typeof record.priceLabel !== 'string' || record.priceLabel.length > 40)) {
      throw new Error('Invalid priceLabel.');
    }
    if (record.affiliateDisclosure !== undefined && typeof record.affiliateDisclosure !== 'boolean') {
      throw new Error('affiliateDisclosure must be a boolean.');
    }
  }
}

export function validateSectionDataset(dataset, section) {
  if (!dataset || typeof dataset !== 'object' || Array.isArray(dataset)) {
    throw new Error(`Invalid ${section} dataset.`);
  }
  if (!Array.isArray(dataset.categories) || dataset.categories.length === 0) {
    throw new Error(`${section} categories must be a non-empty array.`);
  }
  const catSet = new Set(dataset.categories);
  const listKey = section === 'shopping' ? 'products' : 'resources';
  const items = dataset[listKey];
  if (!Array.isArray(items)) {
    throw new Error(`${section}.${listKey} must be an array.`);
  }

  const seenIds = new Set();
  for (const item of items) {
    validateResourceRecord(item, section);
    if (seenIds.has(item.id)) {
      throw new Error(`Duplicate resource id "${item.id}".`);
    }
    seenIds.add(item.id);
    if (!catSet.has(item.category)) {
      throw new Error(`Resource "${item.id}" references unknown category "${item.category}".`);
    }
  }
}

export function validateSettingsDataset(settings) {
  if (!settings || typeof settings !== 'object') {
    throw new Error('Invalid settings payload.');
  }
  const { profile, socialLinks } = settings;
  if (!profile || typeof profile !== 'object' || !socialLinks || typeof socialLinks !== 'object') {
    throw new Error('Settings must contain profile and socialLinks objects.');
  }
  for (const key of ['youtube', 'instagram', 'github', 'linkedin', 'portfolio']) {
    if (socialLinks[key] && !isValidHttpUrl(socialLinks[key])) {
      throw new Error(`Invalid URL for socialLinks.${key}.`);
    }
  }
  if (socialLinks.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(socialLinks.email)) {
    throw new Error('Invalid socialLinks.email.');
  }
}
