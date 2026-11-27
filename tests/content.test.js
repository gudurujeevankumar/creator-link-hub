import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { filterAndSortItems } from '../src/services/contentService.js';
import {
  isValidHttpUrl,
  isValidIsoDate,
  validateResourceInput,
} from '../src/utils/validation.js';

describe('Public content filtering, sorting, and data files', () => {
  const sample = [
    {
      id: 'edu-001',
      title: 'DSA Sheet',
      description: 'Arrays and graphs',
      category: 'DSA',
      url: 'https://example.com/dsa',
      publishedAt: '2026-11-20',
      active: true,
      featured: true,
      order: 2,
    },
    {
      id: 'edu-002',
      title: 'Hidden Draft',
      description: 'Should not appear',
      category: 'DSA',
      url: 'https://example.com/hidden',
      publishedAt: '2026-11-27',
      active: false,
      featured: true,
      order: 1,
    },
    {
      id: 'edu-003',
      title: 'System Design Primer',
      description: 'Scalability concepts',
      category: 'System Design',
      url: 'https://example.com/sd',
      publishedAt: '2026-11-26',
      active: true,
      featured: false,
      order: 1,
    },
  ];

  it('hides inactive resources and sorts newest first', () => {
    const result = filterAndSortItems(sample, { activeOnly: true });
    assert.equal(result.length, 2);
    assert.equal(result[0].id, 'edu-003');
    assert.equal(result[1].id, 'edu-001');
  });

  it('combines search query and category filter', () => {
    const result = filterAndSortItems(sample, {
      search: 'graphs',
      category: 'DSA',
      activeOnly: true,
    });
    assert.equal(result.length, 1);
    assert.equal(result[0].id, 'edu-001');
  });

  it('validates URLs and ISO dates strictly', () => {
    assert.equal(isValidHttpUrl('https://example.com'), true);
    assert.equal(isValidHttpUrl('javascript:alert(1)'), false);
    assert.equal(isValidIsoDate('2026-11-27'), true);
    assert.equal(isValidIsoDate('2026-02-30'), false);
  });

  it('validates resource form input', () => {
    const bad = validateResourceInput(
      {
        title: '',
        description: 'desc',
        url: 'ftp://bad.com',
        category: 'Unknown',
        publishedAt: '2026-11-27',
        order: 0,
      },
      { validCategories: ['DSA'] }
    );
    assert.equal(bad.valid, false);
    assert.ok(bad.errors.title);
    assert.ok(bad.errors.url);
    assert.ok(bad.errors.category);
    assert.ok(bad.errors.order);
  });

  it('initial public JSON files exist with valid datasets and reverse chronological order', () => {
    const edu = JSON.parse(fs.readFileSync(path.resolve('public/data/education.json'), 'utf8'));
    const shop = JSON.parse(fs.readFileSync(path.resolve('public/data/shopping.json'), 'utf8'));
    assert.ok(Array.isArray(edu.categories) && edu.categories.length === 12);
    const sortedEdu = filterAndSortItems(edu.resources, { activeOnly: true });
    assert.equal(sortedEdu.length, 2);
    assert.equal(sortedEdu[0].id, 'designed-to-scale');
    assert.equal(sortedEdu[0].publishedAt, '2026-11-27');
    assert.equal(sortedEdu[1].id, 'byte-sized-algorithms');
    assert.equal(sortedEdu[1].publishedAt, '2026-11-26');
    assert.ok(Array.isArray(shop.categories) && shop.categories.length === 8);
    assert.deepEqual(shop.products, []);
  });
});
