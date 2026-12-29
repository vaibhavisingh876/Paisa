import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import CategoryIcon from '../components/CategoryIcon.jsx';
import EmptyState from '../components/EmptyState.jsx';
import MonthSwitcher from '../components/MonthSwitcher.jsx';
import { SPIRAL_COLORS } from '../components/SpendingSpiral.jsx';
import { IconAlert, IconPie, IconRefresh } from '../components/Icons.jsx';
import { MAX_AMOUNT_PAISE } from '../constants.js';
import { useToast } from '../context/ToastContext.jsx';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber.js';
import {
  currentMonthKey,
  formatMonthLabel,
  isValidMonthKey,
} from '../utils/format.js';
import { formatINR, paiseToRupeeInput, rupeesToPaise } from '../utils/money.js';

function BudgetsSkeleton() {
  return (
    <div className="sheet-grid" aria-busy="true" aria-label="Loading budget">
      <div className="sheet-panel">
        <div className="skeleton skeleton-line w-30" />
        <div className="skeleton skeleton-value tall" />
        <div className="skeleton skeleton-bar" />
        <div className="skeleton skeleton-input" />
      </div>
      <div className="sheet-panel">
        <div className="skeleton skeleton-line w-40" />
        <div className="skeleton skeleton-list tall" />
      </div>
    </div>
  );
}

export default function BudgetsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawMonth = searchParams.get('month');
  const month = isValidMonthKey(rawMonth) ? rawMonth : currentMonthKey();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadKey, setLoadKey] = useState(0);

  const [budgetInput, setBudgetInput] = useState('');
  const [budgetError, setBudgetError] = useState('');
  const [budgetBusy, setBudgetBusy] = useState(false);
  const budgetInputRef = useRef(null);
  const { notify } = useToast();

  function setMonth(nextMonth) {
    const next = new URLSearchParams(searchParams);
    if (nextMonth === currentMonthKey()) next.delete('month');
    else next.set('month', nextMonth);
    setSearchParams(next, { replace: true });
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .getSummary(month)
      .then((data) => {
        if (cancelled) return;
        setSummary(data);
        setBudgetInput(paiseToRupeeInput(data.budgetPaise));
        setBudgetError('');
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Could not load your budget.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [month, loadKey]);

  async function handleSaveBudget(event) {
    event.preventDefault();
    setBudgetError('');
    const text = budgetInput.trim();
    if (!text) {
      setBudgetError('Enter a budget amount.');
      budgetInputRef.current?.focus();
      return;
    }
    const paise = rupeesToPaise(text);
    if (paise === null) {
      setBudgetError('Enter a valid amount with up to 2 decimals.');
      budgetInputRef.current?.focus();
      return;
    }
    if (paise <= 0) {
      setBudgetError('Budget must be more than ₹0.');
      budgetInputRef.current?.focus();
      return;
    }
    if (paise > MAX_AMOUNT_PAISE) {
      setBudgetError('Budget cannot exceed ₹1,00,00,000.');
      budgetInputRef.current?.focus();
      return;
    }

    setBudgetBusy(true);
    try {
      const result = await api.updateBudget(paise);
      setSummary((current) =>
        current ? { ...current, budgetPaise: result.monthlyBudgetPaise } : current,
      );
      setBudgetInput(paiseToRupeeInput(result.monthlyBudgetPaise));
      notify('Monthly budget saved.');
    } catch (err) {
      setBudgetError(err.message || 'Could not save the budget. Please try again.');
    } finally {
      setBudgetBusy(false);
    }
  }

  async function handleClearBudget() {
    setBudgetError('');
    setBudgetBusy(true);
    try {
      const result = await api.updateBudget(null);
      setSummary((current) =>
        current ? { ...current, budgetPaise: result.monthlyBudgetPaise } : current,
      );
      setBudgetInput('');
      notify('Monthly budget removed.');
    } catch (err) {
      setBudgetError(err.message || 'Could not remove the budget. Please try again.');
    } finally {
      setBudgetBusy(false);
    }
  }

  const hasSummary = summary && summary.month === month;
  const budget = summary?.budgetPaise ?? null;
  const spent = summary?.expensePaise ?? 0;
  const animatedSpent = useAnimatedNumber(spent, 420);
  const hasBudget = Boolean(budget);
  const rawPct = hasBudget ? (spent / budget) * 100 : 0;
  const clampedPct = Math.max(0, Math.min(100, Math.round(rawPct)));
  const remaining = hasBudget ? budget - spent : 0;
  const tone = !hasBudget
    ? 'is-empty'
    : spent > budget
      ? 'is-over'
      : rawPct >= 80
        ? 'is-warning'
        : 'is-ok';
  const inputUnchanged = hasBudget && budgetInput.trim() === paiseToRupeeInput(budget);

  return (
    <div className="stage-page">
      <section className="stage-band stage-band-compact">
        <div className="stage-inner">
          <div className="stage-head">
            <div className="stage-title-group">
              <p className="stage-kicker">{formatMonthLabel(month)}</p>
              <h1 className="stage-title">Budgets</h1>
            </div>
            <div className="stage-controls">
              <MonthSwitcher month={month} onChange={setMonth} variant="dark" />
            </div>
          </div>
        </div>
      </section>

      <div className="sheet-surface">
        <div className="sheet-handle" aria-hidden="true" />

        <div className="sheet-inner">
          {error && (
            <div className="error-state" role="alert">
              <span className="error-icon" aria-hidden="true">
                <IconAlert size={22} />
              </span>
              <div className="error-copy">
                <p className="error-title">Could not load your budget</p>
                <p className="error-body">{error}</p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setLoadKey((key) => key + 1)}
              >
                <IconRefresh size={15} />
                Try again
              </button>
            </div>
          )}

          {!error && !hasSummary && <BudgetsSkeleton />}

          {!error && hasSummary && (
            <div className="sheet-grid" aria-busy={loading}>
              <section className={`sheet-panel budget-main-card ${tone}`}>
                <div className="panel-head">
                  <div>
                    <h2 className="panel-title">Monthly budget</h2>
                    <p className="panel-sub">
                      One calm limit for {formatMonthLabel(month)}.
                    </p>
                  </div>
                  {hasBudget && (
                    <span
                      className={`status-pill ${
                        tone === 'is-over'
                          ? 'pill-danger'
                          : tone === 'is-warning'
                            ? 'pill-warning'
                            : 'pill-success'
                      }`}
                    >
                      {tone === 'is-over' ? 'Over budget' : tone === 'is-warning' ? 'Nearly there' : 'On track'}
                    </span>
                  )}
                </div>

                {hasBudget ? (
                  <div className="budget-progress">
                    <div className="budget-numbers">
                      <div>
                        <p className="budget-big">{formatINR(animatedSpent)}</p>
                        <p className="budget-caption">spent of {formatINR(budget)}</p>
                      </div>
                      <p className="budget-pct">
                        {Math.round(rawPct)}
                        <span>%</span>
                      </p>
                    </div>
                    <div
                      className="progress-track progress-track-lg"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={clampedPct}
                      aria-valuetext={`${formatINR(spent)} of ${formatINR(budget)} used`}
                      aria-label="Monthly budget used"
                    >
                      <span
                        className="progress-fill"
                        style={{ width: `${Math.max(0, Math.min(100, rawPct))}%` }}
                      />
                    </div>
                    <p className={`budget-status${tone === 'is-over' ? ' is-over' : ''}`}>
                      {remaining < 0
                        ? `You are over budget by ${formatINR(-remaining)}.`
                        : remaining === 0
                          ? 'Right on budget — nothing left this month.'
                          : `${formatINR(remaining)} left to spend this month.`}
                    </p>
                  </div>
                ) : (
                  <div className="budget-empty">
                    <p>No monthly budget set yet.</p>
                    <span>
                      Choose a comfortable spending cap. You can adjust or remove it anytime.
                    </span>
                  </div>
                )}

                <div className="budget-divider" />

                <form className="budget-form" onSubmit={handleSaveBudget} noValidate>
                  <label htmlFor="budget-input" className="field-label">
                    {hasBudget ? 'Change monthly budget' : 'Set a monthly budget'}
                  </label>
                  <div className="budget-input-row">
                    <div className={`amount-field${budgetError ? ' has-error' : ''}`}>
                      <span className="amount-prefix" aria-hidden="true">
                        ₹
                      </span>
                      <input
                        id="budget-input"
                        ref={budgetInputRef}
                        className="input amount-input"
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="e.g. 30000"
                        value={budgetInput}
                        onChange={(event) => {
                          setBudgetInput(event.target.value);
                          if (budgetError) setBudgetError('');
                        }}
                        aria-invalid={Boolean(budgetError)}
                        aria-describedby={budgetError ? 'budget-error' : undefined}
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn btn-coral"
                      disabled={budgetBusy || inputUnchanged}
                    >
                      {budgetBusy ? 'Saving…' : hasBudget ? 'Update' : 'Save budget'}
                    </button>
                  </div>
                  {budgetError && (
                    <p id="budget-error" className="field-error" role="alert">
                      {budgetError}
                    </p>
                  )}
                  {hasBudget && (
                    <button
                      type="button"
                      className="link-btn link-danger"
                      onClick={handleClearBudget}
                      disabled={budgetBusy}
                    >
                      Remove budget
                    </button>
                  )}
                </form>
              </section>

              <section className="sheet-panel budget-side-card">
                <div className="panel-head">
                  <div>
                    <h2 className="panel-title">Spending by category</h2>
                    <p className="panel-sub">
                      {formatMonthLabel(month)} · {formatINR(spent)} total
                    </p>
                  </div>
                </div>

                {summary.categoryBreakdown.length > 0 ? (
                  <ul className="budget-cat-list">
                    {summary.categoryBreakdown.map((entry, idx) => {
                      const share = spent > 0 ? Math.round((entry.totalPaise / spent) * 100) : 0;
                      const barColor = SPIRAL_COLORS[idx % SPIRAL_COLORS.length];
                      return (
                        <li key={entry.category} className="budget-cat-row">
                          <div className="budget-cat-top">
                            <div className="category-row-name">
                              <CategoryIcon category={entry.category} size="sm" />
                              <span>{entry.category}</span>
                            </div>
                            <div className="budget-cat-amounts">
                              <span className="category-row-amount">{formatINR(entry.totalPaise)}</span>
                              <span className="budget-cat-share">{share}%</span>
                            </div>
                          </div>
                          <div className="breakdown-track" aria-hidden="true">
                            <span
                              className="breakdown-fill"
                              style={{ width: `${Math.max(4, share)}%`, background: barColor }}
                            />
                          </div>
                          <p className="budget-cat-count">
                            {entry.count} transaction{entry.count === 1 ? '' : 's'}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <EmptyState
                    compact
                    icon={IconPie}
                    title="No expenses this month"
                    body={`Nothing has been spent in ${formatMonthLabel(month)} yet.`}
                    action={
                      <Link to={`/transactions?month=${month}`} className="btn btn-secondary btn-sm">
                        Go to transactions
                      </Link>
                    }
                  />
                )}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
