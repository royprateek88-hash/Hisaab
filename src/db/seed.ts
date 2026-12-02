import type { CategoryRecord, HisaabDB, SettingRecord } from './schema';

export const CATEGORY_COLORS = [
  '#CEF62E',
  '#30E48D',
  '#61A4F4',
  '#F59E0B',
  '#F472B6',
  '#A78BFA',
  '#2DD4BF',
  '#FB7185',
  '#60A5FA',
  '#A3E635',
] as const;

export const DEFAULT_CATEGORIES: CategoryRecord[] = [
  { id: 'cat-groceries', nameKey: 'categories.groceries', icon: 'shopping-basket', color: CATEGORY_COLORS[0], order: 1, hidden: false },
  { id: 'cat-vegetables', nameKey: 'categories.vegetables', icon: 'carrot', color: CATEGORY_COLORS[1], order: 2, hidden: false },
  { id: 'cat-milk', nameKey: 'categories.milk', icon: 'milk', color: CATEGORY_COLORS[2], order: 3, hidden: false },
  { id: 'cat-food', nameKey: 'categories.food', icon: 'utensils', color: CATEGORY_COLORS[3], order: 4, hidden: false },
  { id: 'cat-travel', nameKey: 'categories.travel', icon: 'car', color: CATEGORY_COLORS[4], order: 5, hidden: false },
  { id: 'cat-bills', nameKey: 'categories.bills', icon: 'receipt', color: CATEGORY_COLORS[5], order: 6, hidden: false },
  { id: 'cat-rent', nameKey: 'categories.rent', icon: 'home', color: CATEGORY_COLORS[6], order: 7, hidden: false },
  { id: 'cat-health', nameKey: 'categories.health', icon: 'heart-pulse', color: CATEGORY_COLORS[7], order: 8, hidden: false },
  { id: 'cat-shopping', nameKey: 'categories.shopping', icon: 'shirt', color: CATEGORY_COLORS[8], order: 9, hidden: false },
  { id: 'cat-education', nameKey: 'categories.education', icon: 'book-open', color: CATEGORY_COLORS[9], order: 10, hidden: false },
  { id: 'cat-house-help', nameKey: 'categories.houseHelp', icon: 'sparkles', color: CATEGORY_COLORS[0], order: 11, hidden: false },
  { id: 'cat-gifts', nameKey: 'categories.gifts', icon: 'gift', color: CATEGORY_COLORS[4], order: 12, hidden: false },
  { id: 'cat-refreshments', nameKey: 'categories.refreshments', icon: 'coffee', color: CATEGORY_COLORS[7], order: 13, hidden: false },
  { id: 'cat-other', nameKey: 'categories.other', icon: 'tag', color: CATEGORY_COLORS[2], order: 14, hidden: false },
];

const DEFAULT_SETTINGS: SettingRecord[] = [
  { key: 'language', value: 'en' },
  { key: 'textSize', value: '100' },
  { key: 'onboardingDone', value: false },
  { key: 'lastPaymentMode', value: 'upi' },
];

/**
 * Seeds default categories and settings idempotently on first run.
 */
export async function seedDatabase(database: HisaabDB): Promise<void> {
  await database.transaction('rw', database.categories, database.settings, async () => {
    await database.categories.delete('cat-cigarettes-drinks');

    for (const cat of DEFAULT_CATEGORIES) {
      const existing = await database.categories.get(cat.id);
      if (!existing) {
        await database.categories.put(cat);
      }
    }

    for (const setting of DEFAULT_SETTINGS) {
      const existing = await database.settings.get(setting.key);
      if (!existing) {
        await database.settings.put(setting);
      }
    }
  });
}
