const inrFormatterWithPaise = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrFormatterWhole = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

/**
 * Converts a rupee number or numeric string to integer paise.
 * Rounds to the nearest paisa to avoid IEEE-754 drift.
 */
export function rupeesToPaise(rupees: number | string): number {
  const numeric = typeof rupees === 'string' ? Number(rupees.replace(/,/g, '').trim()) : rupees;
  if (!Number.isFinite(numeric)) {
    throw new Error(`Invalid rupee amount: ${String(rupees)}`);
  }
  return Math.round(numeric * 100);
}

/**
 * Converts integer paise to rupees.
 */
export function paiseToRupees(paise: number): number {
  if (!Number.isInteger(paise)) {
    throw new Error(`Paise must be an integer, received ${paise}`);
  }
  return paise / 100;
}

/**
 * Formats integer paise in Indian numbering (e.g. ₹1,00,000 or ₹450.50).
 * Hides `.00` when there are no paise.
 */
export function formatINR(paise: number): string {
  const safePaise = Math.trunc(paise);
  const hasPaise = Math.abs(safePaise) % 100 !== 0;
  const rupees = safePaise / 100;
  return hasPaise ? inrFormatterWithPaise.format(rupees) : inrFormatterWhole.format(rupees);
}

export interface AmountParts {
  sign: '' | '-';
  currency: '₹';
  whole: string;
  paise: string | null;
}

/**
 * Splits integer paise into whole-rupee display and optional 2-digit paise suffix.
 */
export function formatAmountParts(paise: number): AmountParts {
  const safePaise = Math.trunc(paise);
  const sign: '' | '-' = safePaise < 0 ? '-' : '';
  const absPaise = Math.abs(safePaise);
  const wholeRupees = Math.floor(absPaise / 100);
  const remPaise = absPaise % 100;
  const formattedWhole = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(wholeRupees);

  return {
    sign,
    currency: '₹',
    whole: formattedWhole,
    paise: remPaise === 0 ? null : `.${String(remPaise).padStart(2, '0')}`,
  };
}

/**
 * Returns a screen-reader-friendly string, e.g. "420 rupees 50 paise".
 */
export function formatAmountForScreenReader(paise: number): string {
  const safePaise = Math.trunc(paise);
  const prefix = safePaise < 0 ? 'minus ' : '';
  const absPaise = Math.abs(safePaise);
  const rupees = Math.floor(absPaise / 100);
  const rem = absPaise % 100;

  const rupeeUnit = rupees === 1 ? 'rupee' : 'rupees';
  if (rem === 0) {
    return `${prefix}${rupees} ${rupeeUnit}`;
  }
  const paisaUnit = rem === 1 ? 'paisa' : 'paise';
  return `${prefix}${rupees} ${rupeeUnit} ${rem} ${paisaUnit}`;
}
