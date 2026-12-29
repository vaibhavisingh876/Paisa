import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import AvatarStack from '../components/AvatarStack.jsx';
import BalancesPanel from '../components/BalancesPanel.jsx';
import ExpenseList from '../components/ExpenseList.jsx';
import ExpenseModal from '../components/ExpenseModal.jsx';
import SettleUpPanel from '../components/SettleUpPanel.jsx';
import {
  IconArrowLeft,
  IconPlus,
  IconRefresh,
} from '../components/Icons.jsx';
import { GROUP_COLORS } from '../constants.js';
import { formatINR } from '../utils/money.js';
import { initials } from '../utils/format.js';

export default function GroupPage() {
  const { groupId } = useParams();
  const [group, setGroup] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [isExpenseOpen, setExpenseOpen] = useState(false);

  const loadGroup = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) {
        setLoading(true);
        setError('');
        setNotFound(false);
      }
      try {
        const data = await api.getGroup(groupId);
        setGroup(data);
        setError('');
      } catch (err) {
        if (err.status === 404) {
          setNotFound(true);
          setGroup(null);
        
        } else {
          setError(err.message || 'Could not load this group.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [groupId],
  );

  useEffect(() => {
    loadGroup();
  }, [loadGroup]);

  const handleExpenseSaved = () => {
    setExpenseOpen(false);
    loadGroup({ silent: true });
  };

  if (loading) {
    return (
      <div className="page">
        <p className="state-text">Loading group…</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="page">
        <div className="state-card state-card-center">
          <h2>We couldn&apos;t find that group</h2>
          <p>It may have been removed, or the link might be wrong.</p>
          <Link to="/" className="btn btn-primary">
            <IconArrowLeft size={18} /> Back to dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (!group) {
    return (
      <div className="page">
        <Link to="/" className="back-link">
          <IconArrowLeft size={16} /> All groups
        </Link>
        <div className="banner banner-error" role="alert">
          <span>{error || 'Could not load this group.'}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadGroup()}>
            <IconRefresh size={16} /> Try again
          </button>
        </div>
      </div>
    );
  }

  const color = GROUP_COLORS[(group.id - 1) % GROUP_COLORS.length];

  return (
    <div className="page group-page">
      <Link to="/" className="back-link">
        <IconArrowLeft size={16} /> All groups
      </Link>

      {error && (
        <div className="banner banner-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => loadGroup({ silent: true })}>
            <IconRefresh size={16} /> Try again
          </button>
        </div>
      )}

      <header className="group-header">
        <div className="group-header-main">
          <span className="group-badge group-badge-lg" style={{ backgroundColor: color }} aria-hidden="true">
            {initials(group.name)}
          </span>
          <div>
            <h1>{group.name}</h1>
            {group.description && <p className="page-subtitle">{group.description}</p>}
            <div className="group-header-meta">
              <AvatarStack members={group.members} size="sm" />
              <span>
                {group.members.length} members · {group.expenses.length}{' '}
                {group.expenses.length === 1 ? 'expense' : 'expenses'}
              </span>
              <span className="meta-dot" aria-hidden="true">
                ·
              </span>
              <span>
                Total spend <strong>{formatINR(group.totalPaise)}</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="group-header-actions">
          <button type="button" className="btn btn-primary" onClick={() => setExpenseOpen(true)}>
            <IconPlus size={18} /> Add expense
          </button>
        </div>
      </header>

      <div className="group-layout">
        <section className="card expenses-card" aria-labelledby="expenses-heading">
          <div className="card-header">
            <div>
              <h2 id="expenses-heading">Expenses</h2>
              <p className="card-subtitle">
                Newest first · tap an expense to see how it was split
              </p>
            </div>
          </div>

          {group.expenses.length === 0 ? (
            <div className="state-card state-card-inline">
              <h3>No expenses yet</h3>
              <p>Add the first expense and SplitEase will work out who owes whom.</p>
              <button type="button" className="btn btn-primary" onClick={() => setExpenseOpen(true)}>
                <IconPlus size={18} /> Add the first expense
              </button>
            </div>
          ) : (
            <ExpenseList expenses={group.expenses} members={group.members} />
          )}
        </section>

        <aside className="group-sidebar" aria-label="Balances and settlements">
          <BalancesPanel balances={group.balances} />
          <SettleUpPanel settlements={group.settlements} />
        </aside>
      </div>

      {isExpenseOpen && (
        <ExpenseModal
          group={group}
          onClose={() => setExpenseOpen(false)}
          onSaved={handleExpenseSaved}
        />
      )}
    </div>
  );
}
