/**
 * Work out what every member paid, what they owe, and their net position.
 *
 * netPaise = paidPaise - owedPaise
 *   netPaise > 0  -> the member is owed money (creditor)
 *   netPaise < 0  -> the member owes money (debtor)
 *   netPaise == 0 -> settled up
 *
 * @param {{ id: number, name: string, avatarColor: string }[]} members
 * @param {{ amountPaise: number, paidBy: number, splits: { userId: number, sharePaise: number }[] }[]} expenses
 */
export function computeBalances(members, expenses) {
  const byUser = new Map(
    members.map((member) => [
      member.id,
      {
        userId: member.id,
        name: member.name,
        avatarColor: member.avatarColor,
        paidPaise: 0,
        owedPaise: 0,
        netPaise: 0,
      },
    ]),
  );

  for (const expense of expenses) {
    const payer = byUser.get(expense.paidBy);
    if (payer) payer.paidPaise += expense.amountPaise;

    for (const split of expense.splits) {
      const member = byUser.get(split.userId);
      if (member) member.owedPaise += split.sharePaise;
    }
  }

  const balances = [...byUser.values()];
  for (const balance of balances) {
    balance.netPaise = balance.paidPaise - balance.owedPaise;
  }
  return balances;
}

/**
 * Suggest the smallest practical set of payments that settles all balances.
 * Uses a greedy "largest debtor pays largest creditor" strategy. Every
 * settlement clears at least one person's balance, so it never produces more
 * than (members - 1) transfers.
 *
 * @param {{ userId: number, name: string, netPaise: number }[]} balances
 * @returns {{ fromUserId: number, fromName: string, toUserId: number, toName: string, amountPaise: number }[]}
 */
export function computeSettlements(balances) {
  const creditors = balances
    .filter((b) => b.netPaise > 0)
    .map((b) => ({ userId: b.userId, name: b.name, remaining: b.netPaise }))
    .sort((a, b) => b.remaining - a.remaining || a.userId - b.userId);

  const debtors = balances
    .filter((b) => b.netPaise < 0)
    .map((b) => ({ userId: b.userId, name: b.name, remaining: -b.netPaise }))
    .sort((a, b) => b.remaining - a.remaining || a.userId - b.userId);

  const settlements = [];
  let debtorIndex = 0;
  let creditorIndex = 0;

  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amountPaise = Math.min(debtor.remaining, creditor.remaining);

    if (amountPaise > 0) {
      settlements.push({
        fromUserId: debtor.userId,
        fromName: debtor.name,
        toUserId: creditor.userId,
        toName: creditor.name,
        amountPaise,
      });
    }

    debtor.remaining -= amountPaise;
    creditor.remaining -= amountPaise;

    if (debtor.remaining === 0) debtorIndex += 1;
    if (creditor.remaining === 0) creditorIndex += 1;
  }

  return settlements;
}
