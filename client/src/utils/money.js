const rupeeGrouping = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });

/**
 * Format an integer amount in paise as Indian rupees.
 * Whole amounts render as "₹1,150" and paise amounts as "₹287.50".
 */
export function formatINR(paise) {
  const value = Number.isFinite(paise) ? Math.round(paise) : 0;
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  const rupees = Math.floor(abs / 100);
  const remainder = abs % 100;
  const whole = `₹${rupeeGrouping.format(rupees)}`;
  return remainder === 0 ? `${sign}${whole}` : `${sign}${whole}.${String(remainder).padStart(2, '0')}`;
}

/**
 * Parse a rupee string (e.g. "450", "99.5", "120.75") into integer paise.
 * Returns null when the input is not a non-negative amount with at most 2 decimals.
 */
export function rupeesToPaise(input) {
  if (input === null || input === undefined) return null;
  const text = String(input).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const [wholePart, fractionPart = ''] = text.split('.');
  const paise = Number(wholePart) * 100 + Number(fractionPart.padEnd(2, '0'));
  return Number.isSafeInteger(paise) ? paise : null;
}

/** Turn stored paise back into a plain input value, e.g. 120050 -> "1200.50". */
export function paiseToRupeeInput(paise) {
  if (paise === null || paise === undefined) return '';
  const whole = Math.floor(paise / 100);
  const remainder = paise % 100;
  return remainder === 0 ? String(whole) : `${whole}.${String(remainder).padStart(2, '0')}`;
}
