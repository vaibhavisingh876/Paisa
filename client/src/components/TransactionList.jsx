import { useMemo } from 'react';
import CategoryIcon from './CategoryIcon.jsx';
import { IconEdit, IconTrash } from './Icons.jsx';
import { formatDate } from '../utils/format.js';
import { formatINR } from '../utils/money.js';

function formatCompactDate(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return formatDate(isoDate);
  return `${parts[2]}.${parts[1]}.${parts[0].slice(2)}`;
}

/**
 * Date-grouped transaction list inspired by clean hairline ledger sheets.
 * Amounts stay crisp charcoal with explicit +/- signs and accessible labels.
 */
export default function TransactionList({ transactions, onEdit, onDelete, showGroupDates = true }) {
  const showActions = Boolean(onEdit || onDelete);

  const groups = useMemo(() => {
    if (!showGroupDates) return [{ date: null, items: transactions }];
    const map = new Map();
    for (const tx of transactions) {
      const key = tx.occurredOn || 'unknown';
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(tx);
    }
    return [...map.entries()].map(([date, items]) => ({ date, items }));
  }, [transactions, showGroupDates]);

  return (
    <div className="tx-groups">
      {groups.map((group) => (
        <section key={group.date ?? 'all'} className="tx-group">
          {group.date && (
            <h3 className="tx-date-divider" aria-label={formatDate(group.date)}>
              {formatCompactDate(group.date)}
            </h3>
          )}
          <ul className="tx-rows">
            {group.items.map((tx) => {
              const isIncome = tx.type === 'income';
              return (
                <li key={tx.id} className="tx-row">
                  <div className="tx-row-left">
                    <CategoryIcon category={tx.category} />
                    <div className="tx-row-meta">
                      <p className="tx-row-title">{tx.title}</p>
                      <p className="tx-row-sub">
                        {tx.category}
                        {tx.notes ? ` · ${tx.notes}` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="tx-row-right">
                    <span className={`tx-row-amount${isIncome ? ' is-income' : ' is-expense'}`}>
                      <span aria-hidden="true">{isIncome ? '+' : '−'}</span>
                      <span className="sr-only">{isIncome ? 'Income: ' : 'Expense: '}</span>
                      {formatINR(tx.amountPaise)}
                    </span>

                    {showActions && (
                      <div className="row-actions">
                        {onEdit && (
                          <button
                            type="button"
                            className="icon-btn icon-btn-sm"
                            aria-label={`Edit ${tx.title}`}
                            title="Edit"
                            onClick={() => onEdit(tx)}
                          >
                            <IconEdit size={15} />
                          </button>
                        )}
                        {onDelete && (
                          <button
                            type="button"
                            className="icon-btn icon-btn-sm icon-btn-danger"
                            aria-label={`Delete ${tx.title}`}
                            title="Delete"
                            onClick={() => onDelete(tx)}
                          >
                            <IconTrash size={15} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
