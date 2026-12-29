import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import CashFlowChart from '../components/CashFlowChart.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import MonthSwitcher from '../components/MonthSwitcher.jsx';
import SpendingSpiral, { SPIRAL_COLORS } from '../components/SpendingSpiral.jsx';
import TransactionList from '../components/TransactionList.jsx';
import TransactionModal from '../components/TransactionModal.jsx';
import {
  IconAlert,
  IconArrowRight,
  IconPlus,
  IconReceipt,
  IconRefresh,
} from '../components/Icons.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber.js';
import {
  currentMonthKey,
  formatMonthLabel,
  isValidMonthKey,
} from '../utils/format.js';
import { formatINR } from '../utils/money.js';

function HeroFigure({ label, paise, tone, hint }) {
  const value = useAnimatedNumber(paise, 420);
  return (
    <div className={`hero-stat tone-${tone}`}>
      <span className="hero-stat-label">{label}</span>
      <strong className="hero-stat-value">{formatINR(value)}</strong>
      {hint && <span className="hero-stat-hint">{hint}</span>}
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="sheet-grid" aria-busy="true" aria-label="Loading overview">
      <div className="sheet-panel">
        <div className="skeleton skeleton-line w-30" />
        <div className="skeleton skeleton-spiral" />
        <div className="skeleton skeleton-line w-45" />
        <div className="skeleton skeleton-bar" />
        <div className="skeleton skeleton-bar" />
      </div>
      <div className="sheet-panel">
        <div className="skeleton skeleton-line w-35" />
        <div className="skeleton skeleton-rows" />
      </div>
    </div>
  );
}

export default function OverviewPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawMonth = searchParams.get('month');
  const month = isValidMonthKey(rawMonth) ? rawMonth : currentMonthKey();

  const [summary, setSummary] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [activeCategory, setActiveCategory] = useState(null);
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const { notify } = useToast();

  function setMonth(nextMonth) {
    setActiveCategory(null);
    const next = new URLSearchParams(searchParams);
    if (nextMonth === currentMonthKey()) next.delete('month');
    else next.set('month', nextMonth);
    setSearchParams(next, { replace: true });
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    Promise.all([api.getSummary(month), api.listTransactions({ month })])
      .then(([summaryData, list]) => {
        if (cancelled) return;
        setSummary(summaryData);
        setRecent(list.transactions.slice(0, 7));
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Could not load your overview.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [month, refreshKey]);

  function handleSaved() {
    const wasEdit = modal?.mode === 'edit';
    setModal(null);
    notify(wasEdit ? 'Transaction updated.' : 'Transaction added.');
    setRefreshKey((key) => key + 1);
  }

  async function handleDelete() {
    await api.deleteTransaction(deleting.id);
    setDeleting(null);
    notify('Transaction deleted.');
    setRefreshKey((key) => key + 1);
  }

  const hasSummary = summary && summary.month === month;
  const income = summary?.incomePaise ?? 0;
  const expense = summary?.expensePaise ?? 0;
  const net = summary?.netPaise ?? 0;
  const budget = summary?.budgetPaise ?? null;
  const savedRate = income > 0 ? Math.round((net / income) * 100) : null;
  const expenseCount = summary?.categoryBreakdown.reduce((total, item) => total + item.count, 0) ?? 0;

  const netHint =
    income === 0 && expense === 0
      ? 'No entries yet'
      : savedRate === null
        ? 'No income recorded'
        : net >= 0
          ? `${savedRate}% saved`
          : 'Above income';

  const topCategories = summary?.categoryBreakdown.slice(0, 5) ?? [];
  const restCount = (summary?.categoryBreakdown.length ?? 0) - topCategories.length;
  const maxCategory = topCategories[0]?.totalPaise || 1;
  const activeColor =
    activeCategory && topCategories.some((item) => item.category === activeCategory)
      ? SPIRAL_COLORS[topCategories.findIndex((item) => item.category === activeCategory) % SPIRAL_COLORS.length]
      : null;

  const rawBudgetPct = budget ? (expense / budget) * 100 : 0;
  const remaining = budget ? budget - expense : 0;
  const budgetTone = !budget
    ? 'is-empty'
    : expense > budget
      ? 'is-over'
      : rawBudgetPct >= 80
        ? 'is-warning'
        : 'is-ok';

  return (
    <div className="stage-page">
      {/* Dark midnight context stage with smooth cash-flow spline */}
      <section className="stage-band" aria-label="Monthly cash flow summary">
        <div className="stage-inner">
          <div className="stage-head">
            <div className="stage-title-group">
              <p className="stage-kicker">{formatMonthLabel(month)}</p>
              <h1 className="stage-title">Overview</h1>
            </div>
            <div className="stage-controls">
              <MonthSwitcher month={month} onChange={setMonth} variant="dark" />
              <button
                type="button"
                className="fab-add"
                onClick={() => setModal({ mode: 'add' })}
                aria-label="Add transaction"
                title="Add transaction"
              >
                <IconPlus size={20} strokeWidth={2.2} />
                <span className="fab-label">Add</span>
              </button>
            </div>
          </div>

          <div className="hero-stats-row" aria-busy={loading}>
            <HeroFigure
              label="Expenses"
              paise={expense}
              tone="teal"
              hint={expenseCount === 0 ? 'Nothing spent' : `${expenseCount} entr${expenseCount === 1 ? 'y' : 'ies'}`}
            />
            <HeroFigure
              label="Income"
              paise={income}
              tone="plum"
              hint="Received this month"
            />
            <HeroFigure
              label="Net saved"
              paise={net}
              tone={net < 0 ? 'coral' : 'sky'}
              hint={netHint}
            />
          </div>

          <div className="stage-chart-wrap">
            {hasSummary ? (
              <CashFlowChart
                trend={summary.trend}
                activeMonth={month}
                onSelectMonth={setMonth}
              />
            ) : (
              <div className="spline-skeleton skeleton-dark" aria-hidden="true" />
            )}
          </div>
        </div>
      </section>

      {/* Crisp white overlapping foreground sheet */}
      <div className="sheet-surface">
        <div className="sheet-handle" aria-hidden="true" />

        <div className="sheet-inner">
          {error && (
            <div className="error-state" role="alert">
              <span className="error-icon" aria-hidden="true">
                <IconAlert size={22} />
              </span>
              <div className="error-copy">
                <p className="error-title">Could not load your overview</p>
                <p className="error-body">{error}</p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setRefreshKey((key) => key + 1)}
              >
                <IconRefresh size={15} />
                Try again
              </button>
            </div>
          )}

          {!error && !hasSummary && <OverviewSkeleton />}

          {!error && hasSummary && (
            <div className="sheet-grid" aria-busy={loading}>
              {/* Left panel: Reports spiral + dynamic category bars */}
              <section className="sheet-panel reports-panel" aria-labelledby="reports-heading">
                <div className="panel-head">
                  <h2 id="reports-heading" className="panel-title">
                    Reports
                  </h2>
                  <Link to={`/budgets?month=${month}`} className="text-link">
                    {budget ? 'Budget' : 'Set budget'} <IconArrowRight size={14} />
                  </Link>
                </div>

                <SpendingSpiral
                  month={month}
                  totalPaise={expense}
                  budgetPaise={budget}
                  categories={topCategories}
                  activeCategory={activeCategory}
                  onHoverCategory={setActiveCategory}
                  onMonthChange={setMonth}
                />

                {topCategories.length > 0 ? (
                  <div className="spiral-breakdown">
                    <ul className="breakdown-list">
                      {topCategories.map((entry, idx) => {
                        const color = activeColor && activeCategory !== entry.category
                          ? '#d8dde6'
                          : SPIRAL_COLORS[idx % SPIRAL_COLORS.length];
                        const width = Math.max(6, Math.round((entry.totalPaise / maxCategory) * 100));
                        const isActive = activeCategory === entry.category;
                        return (
                          <li
                            key={entry.category}
                            className={`breakdown-item${isActive ? ' is-active' : ''}`}
                            onMouseEnter={() => setActiveCategory(entry.category)}
                            onMouseLeave={() => setActiveCategory(null)}
                          >
                            <div className="breakdown-top">
                              <span className="breakdown-name">
                                <i
                                  className="breakdown-dot"
                                  style={{ background: SPIRAL_COLORS[idx % SPIRAL_COLORS.length] }}
                                  aria-hidden="true"
                                />
                                {entry.category}
                              </span>
                              <span className="breakdown-val">{formatINR(entry.totalPaise)}</span>
                            </div>
                            <div className="breakdown-track" aria-hidden="true">
                              <span
                                className="breakdown-fill"
                                style={{ width: `${width}%`, background: color }}
                              />
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                    {restCount > 0 && (
                      <p className="breakdown-more">
                        + {restCount} more {restCount === 1 ? 'category' : 'categories'} in{' '}
                        <Link to={`/transactions?month=${month}`} className="inline-link">
                          Transactions
                        </Link>
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="spiral-empty-copy">
                    No expenses recorded in {formatMonthLabel(month)} yet.
                  </p>
                )}
              </section>

              {/* Right panel: Transactions + compact budget bar */}
              <section className="sheet-panel transactions-panel" aria-labelledby="recent-heading">
                <div className="panel-head">
                  <h2 id="recent-heading" className="panel-title">
                    Transactions
                  </h2>
                  <Link to={`/transactions?month=${month}`} className="text-link">
                    View all <IconArrowRight size={14} />
                  </Link>
                </div>

                {budget ? (
                  <div className={`budget-strip ${budgetTone}`}>
                    <div className="budget-strip-head">
                      <span>
                        <strong>{formatINR(expense)}</strong> of {formatINR(budget)} budget
                      </span>
                      <span className="budget-strip-right">
                        {remaining < 0
                          ? `${formatINR(-remaining)} over`
                          : `${formatINR(remaining)} left`}
                      </span>
                    </div>
                    <div
                      className="budget-strip-track"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.max(0, Math.min(100, Math.round(rawBudgetPct)))}
                      aria-label="Monthly budget used"
                    >
                      <span
                        className="budget-strip-fill"
                        style={{ width: `${Math.max(0, Math.min(100, rawBudgetPct))}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="budget-strip is-empty">
                    <span className="budget-strip-empty-text">
                      No monthly budget set yet.
                    </span>
                    <Link to={`/budgets?month=${month}`} className="text-link">
                      Set a budget <IconArrowRight size={14} />
                    </Link>
                  </div>
                )}

                {recent.length > 0 ? (
                  <TransactionList
                    transactions={recent}
                    onEdit={(transaction) => setModal({ mode: 'edit', transaction })}
                    onDelete={(transaction) => setDeleting(transaction)}
                  />
                ) : (
                  <EmptyState
                    compact
                    icon={IconReceipt}
                    title="No transactions yet"
                    body={`Add your first income or expense for ${formatMonthLabel(month)}.`}
                    action={
                      <button
                        type="button"
                        className="btn btn-coral btn-sm"
                        onClick={() => setModal({ mode: 'add' })}
                      >
                        <IconPlus size={16} />
                        Add transaction
                      </button>
                    }
                  />
                )}
              </section>
            </div>
          )}
        </div>
      </div>

      {/* Mobile floating coral + FAB */}
      <button
        type="button"
        className="mobile-fab"
        onClick={() => setModal({ mode: 'add' })}
        aria-label="Add transaction"
      >
        <IconPlus size={22} strokeWidth={2.4} />
      </button>

      {modal && (
        <TransactionModal
          transaction={modal.mode === 'edit' ? modal.transaction : null}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete transaction?"
          message={`“${deleting.title}” (${formatINR(deleting.amountPaise)}) will be permanently removed. This cannot be undone.`}
          confirmLabel="Delete"
          busyLabel="Deleting…"
          danger
          onCancel={() => setDeleting(null)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}
