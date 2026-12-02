import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HisaabDB } from './schema';
import { DEFAULT_CATEGORIES, seedDatabase } from './seed';

describe('HisaabDB schema and seeding', () => {
  let testDb: HisaabDB;

  beforeEach(() => {
    testDb = new HisaabDB(`hisaab-test-${Math.random().toString(36).slice(2)}`);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  it('creates all 8 tables from spec A6', () => {
    const tableNames = testDb.tables.map((table) => table.name).sort();
    expect(tableNames).toEqual([
      'cashMovements',
      'categories',
      'expenses',
      'photos',
      'processedMessages',
      'recurring',
      'settings',
      'udhaar',
    ]);
  });

  it('seeds default categories and settings idempotently', async () => {
    await seedDatabase(testDb);
    await seedDatabase(testDb);

    const categories = await testDb.categories.orderBy('order').toArray();
    expect(categories).toHaveLength(DEFAULT_CATEGORIES.length);
    expect(categories[0]?.id).toBe('cat-groceries');

    const language = await testDb.settings.get('language');
    const textSize = await testDb.settings.get('textSize');
    expect(language?.value).toBe('en');
    expect(textSize?.value).toBe('100');
  });
});
