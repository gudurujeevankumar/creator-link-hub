import { CREATOR_PROFILE, SOCIAL_LINKS } from '../config/socialLinks.js';
import {
  DEFAULT_EDUCATION_CATEGORIES,
  DEFAULT_SHOPPING_CATEGORIES,
} from '../utils/constants.js';

async function fetchJsonSafe(path) {
  const response = await fetch(path, { cache: 'no-cache' });
  if (!response.ok) {
    throw new Error(`Failed to load ${path} (HTTP ${response.status})`);
  }
  return response.json();
}

export async function loadEducationData() {
  const data = await fetchJsonSafe('/data/education.json');
  return {
    lastUpdated: data.lastUpdated || null,
    categories: Array.isArray(data.categories) && data.categories.length > 0
      ? data.categories
      : DEFAULT_EDUCATION_CATEGORIES,
    resources: Array.isArray(data.resources) ? data.resources : [],
  };
}

export async function loadShoppingData() {
  const data = await fetchJsonSafe('/data/shopping.json');
  return {
    lastUpdated: data.lastUpdated || null,
    categories: Array.isArray(data.categories) && data.categories.length > 0
      ? data.categories
      : DEFAULT_SHOPPING_CATEGORIES,
    products: Array.isArray(data.products) ? data.products : [],
  };
}

export async function loadSettingsData() {
  try {
    const data = await fetchJsonSafe('/data/settings.json');
    return {
      profile: {
        ...CREATOR_PROFILE,
        ...(data.profile || {}),
      },
      socialLinks: {
        ...SOCIAL_LINKS,
        ...(data.socialLinks || {}),
      },
    };
  } catch {
    return {
      profile: CREATOR_PROFILE,
      socialLinks: SOCIAL_LINKS,
    };
  }
}

export function filterAndSortItems(items, { search = '', category = 'All', activeOnly = true } = {}) {
  const query = search.trim().toLowerCase();

  return items
    .filter((item) => {
      if (activeOnly && item.active !== true) return false;
      if (category && category !== 'All' && item.category !== category) return false;
      if (query) {
        const titleMatch = String(item.title || '').toLowerCase().includes(query);
        const descMatch = String(item.description || '').toLowerCase().includes(query);
        const catMatch = String(item.category || '').toLowerCase().includes(query);
        return titleMatch || descMatch || catMatch;
      }
      return true;
    })
    .sort((a, b) => {
      const dateA = String(a.publishedAt || '');
      const dateB = String(b.publishedAt || '');
      if (dateA !== dateB) {
        return dateB.localeCompare(dateA);
      }
      return (Number(a.order) || 9999) - (Number(b.order) || 9999);
    });
}
