import Avatar from './Avatar.jsx';
import { formatINR } from '../utils/money.js';
import { formatDate } from '../utils/format.js';

export default function ExpenseList({ expenses, members = [] }) {
  const colorByUser = new Map(members.map((member) => [member.id, member.avatarColor]));

  return (
    <ul className="expense-list">
      {expenses.map((expense) => (
        <li key={expense.id} className="expense-item">
          <span className="expense-cat" aria-hidden="true">
            {expense.category.charAt(0)}
          </span>

          <div className="expense-main">
            <div className="expense-title-row">
              <h4 className="expense-title">{expense.title}</h4>
              <span className="category-pill">{expense.category}</span>
            </div>
            <p className="expense-sub">
              {expense.paidByName} paid {formatINR(expense.amountPaise)} · {formatDate(expense.spentOn)}
            </p>
            {expense.notes && <p className="expense-notes">{expense.notes}</p>}

            <details className="expense-details">
              <summary>
                Split between {expense.splits.length} {expense.splits.length === 1 ? 'person' : 'people'}
              </summary>
              <ul className="split-breakdown">
                {expense.splits.map((split) => (
                  <li key={split.userId} className="split-breakdown-row">
                    <span className="split-breakdown-person">
                      <Avatar name={split.userName} color={colorByUser.get(split.userId)} size="xs" />
                      {split.userName}
                    </span>
                    <span className="split-breakdown-amount">{formatINR(split.sharePaise)}</span>
                  </li>
                ))}
              </ul>
            </details>
          </div>

          <div className="expense-amount">{formatINR(expense.amountPaise)}</div>
        </li>
      ))}
    </ul>
  );
}
