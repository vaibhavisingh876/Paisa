// Keep these lists and limits in sync with server/src/lib/constants.js.
export const EXPENSE_CATEGORIES = [
  'Food & Dining',
  'Rent',
  'Transport',
  'Shopping',
  'Bills & Utilities',
  'Health',
  'Entertainment',
  'Travel',
  'Education',
  'Other',
];

export const INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Business',
  'Interest',
  'Gifts',
  'Other',
];

export const MAX_AMOUNT_PAISE = 1_000_000_000;
export const MAX_TITLE_LENGTH = 80;
export const MAX_NOTES_LENGTH = 300;
export const MAX_SEARCH_LENGTH = 100;

export const DEFAULT_CATEGORY = {
  expense: EXPENSE_CATEGORIES[0],
  income: INCOME_CATEGORIES[0],
};

export const CATEGORY_META = {
  'Food & Dining': { icon: 'food', tone: 'orange' },
  Rent: { icon: 'home', tone: 'indigo' },
  Transport: { icon: 'car', tone: 'blue' },
  Shopping: { icon: 'bag', tone: 'pink' },
  'Bills & Utilities': { icon: 'zap', tone: 'amber' },
  Health: { icon: 'heart', tone: 'rose' },
  Entertainment: { icon: 'play', tone: 'violet' },
  Travel: { icon: 'plane', tone: 'teal' },
  Education: { icon: 'book', tone: 'sky' },
  Other: { icon: 'circle', tone: 'slate' },
  Salary: { icon: 'briefcase', tone: 'green' },
  Freelance: { icon: 'laptop', tone: 'teal' },
  Business: { icon: 'building', tone: 'indigo' },
  Interest: { icon: 'percent', tone: 'amber' },
  Gifts: { icon: 'gift', tone: 'pink' },
};

export function categoriesForType(type) {
  return type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
}
