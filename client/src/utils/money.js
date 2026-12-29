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
  const paise = Number(wholePart) * 100 + Number(`${fractionPart}00`.slice(0, 2));
  return Number.isSafeInteger(paise) ? paise : null;
}

/** Convert paise back into an editable rupee string ("450" or "287.50"). */
export function paiseToRupeeInput(paise) {
  const abs = Math.abs(Math.round(paise));
  const rupees = Math.floor(abs / 100);
  const remainder = abs % 100;
  const sign = paise < 0 ? '-' : '';
  return remainder === 0 ? `${sign}${rupees}` : `${sign}${rupees}.${String(remainder).padStart(2, '0')}`;
}

/**
 * Mirror of the server's equal-split logic, used to pre-fill the exact split
 * inputs when the user switches split modes.
 */
export function splitEqually(amountPaise, participantIds) {
  const ids = [...new Set(participantIds)];
  if (ids.length === 0) return [];
  const base = Math.floor(amountPaise / ids.length);
  let remainder = amountPaise - base * ids.length;
  return ids.map((userId) => {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder -= 1;
    return { userId, sharePaise: base + extra };
  });
}
