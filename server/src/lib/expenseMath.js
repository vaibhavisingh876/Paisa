/**
 * Split `amountPaise` equally between the given participants.
 *
 * When the amount does not divide evenly, the leftover paise are handed out
 * one each to the first participants (in the order given), so the shares always
 * add up to the exact total. Example: ₹100 among 3 people => 3334, 3333, 3333.
 *
 * @param {number} amountPaise - total amount in paise (positive integer)
 * @param {number[]} participantIds - user ids sharing the expense
 * @returns {{ userId: number, sharePaise: number }[]}
 */
export function computeEqualSplits(amountPaise, participantIds) {
  const uniqueIds = [...new Set(participantIds)];
  if (uniqueIds.length === 0) return [];

  const base = Math.floor(amountPaise / uniqueIds.length);
  let remainder = amountPaise - base * uniqueIds.length;

  return uniqueIds.map((userId) => {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder -= 1;
    return { userId, sharePaise: base + extra };
  });
}
