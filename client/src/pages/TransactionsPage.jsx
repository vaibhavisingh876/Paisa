import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../api.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import EmptyState from '../components/EmptyState.jsx';
import {
  IconAlert,
  IconPlus,
  IconReceipt,
  IconRefresh,
  IconSearch,
} from '../components/Icons.jsx';
import TransactionList from '../components/TransactionList.jsx';
import TransactionModal from '../components/TransactionModal.jsx';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  MAX_SEARCH_LENGTH,
} from '../constants.js';
import { useToast } from '../context/ToastContext.jsx';
import {
  formatMonthLabel,
  isValidMonthKey,
  recentMonthOptions,
} from '../utils/format.js';
import { formatINR } from '../utils/money.js';

const ALL_CATEGORIES = [...new Set([...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES])];

const TYPE_OPTIONS = [
  { value: '', label: 'All entries' },
  { value: 'expense', label: 'Expenses' },
  { value: 'income', label: 'Income' },
];

function TransactionsSkeleton() {
  return (
    <div className="tx-skeleton" aria-label="Loading transactions" aria-busy="true">
      <div className="skeleton skeleton-line w-25" />
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="tx-skeleton-row">
          <div className="skeleton skeleton-avatar" />
          <div className="tx-skeleton-text">
            <div className="skeleton skeleton-line w-45" />
            <div className="skeleton skeleton-line w-25 thin" />
          </div>
          <div className="skeleton skeleton-line w-15" />
        </div>
      ))}
    </div>
  );
}

export default function TransactionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramsRef = useRef(searchParams);
  paramsRef.current = searchParams;

  const rawMonth = searchParams.get('month');
  const month = isValidMonthKey(rawMonth) ? rawMonth : '';
  const rawType = searchParams.get('type');
  const type = rawType === 'income' || rawType === 'expense' ? rawType : '';
  const allowedCategories =
    type === 'expense' ? EXPENSE_CATEGORIES : type === 'income' ? INCOME_CATEGORIES : ALL_CATEGORIES;
  const rawCategory = searchParams.get('category') || '';
  const category = allowedCategories.includes(rawCategory) ? rawCategory : '';
  const q = (searchParams.get('q') || '').trim().slice(0, MAX_SEARCH_LENGTH);

  const [searchText, setSearchText] = useState(() => searchParams.get('q') || '');
  const debounceRef = useRef(null);

  const [data, setData] = useState({ transactions: [], total: 0 });
  const [hasLoaded, setHasLoaded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [modal, setModal] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const { notify } = useToast();

  function updateParams(mutate) {
    const next = new URLSearchParams(paramsRef.current);
    mutate(next);
    setSearchParams(next, { replace: true });
  }

  const hasActiveFilters = Boolean(month || type || category || q);
  const showEmptyAsFiltered = hasActiveFilters || Boolean(searchText.trim());

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    api
      .listTransactions({ month, type, category, q })
      .then((result) => {
        if (cancelled) return;
        setData(result);
        setHasLoaded(true);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Could not load transactions.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [month, type, category, q, refreshKey]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const monthOptions = useMemo(() => {
    const set = new Set(recentMonthOptions(12));
    if (month) set.add(month);
    return [...set].sort().reverse();
  }, [month]);

  function handleSearchChange(event) {
    const value = event.target.value.slice(0, MAX_SEARCH_LENGTH);
    setSearchText(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      updateParams((next) => {
        const trimmed = value.trim();
        if (trimmed) next.set('q', trimmed);
        else next.delete('q');
      });
    }, 250);
  }

  function handleMonthChange(event) {
    const value = event.target.value;
    updateParams((next) => {
      if (value) next.set('month', value);
      else next.delete('month');
    });
  }

  function handleTypeChange(nextType) {
    updateParams((next) => {
      if (nextType) next.set('type', nextType);
      else next.delete('type');
      const selectedCategory = next.get('category');
      if (selectedCategory && nextType) {
        const allowed = nextType === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
        if (!allowed.includes(selectedCategory)) next.delete('category');
      }
    });
  }

  function handleCategoryChange(event) {
    const value = event.target.value;
    updateParams((next) => {
      if (value) next.set('category', value);
      else next.delete('category');
    });
  }

  function clearFilters() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setSearchText('');
    setSearchParams({}, { replace: true });
  }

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

  const isRefreshing = loading && hasLoaded;

  return (
    <div className="stage-page">
      <section className="stage-band stage-band-compact">
        <div className="stage-inner">
          <div className="stage-head">
            <div className="stage-title-group">
              <p className="stage-kicker">Ledger</p>
              <h1 className="stage-title">Transactions</h1>
            </div>
            <div className="stage-controls">
              <button
                type="button"
                className="fab-add"
                onClick={() => setModal({ mode: 'add' })}
                aria-label="Add transaction"
              >
                <IconPlus size={20} strokeWidth={2.2} />
                <span className="fab-label">Add</span>
              </button>
            </div>
          </div>

          <div className="pill-rail" role="group" aria-label="Filter by type">
            {TYPE_OPTIONS.map((option) => (
              <button
                key={option.value || 'all'}
                type="button"
                className={`pill-rail-btn${type === option.value ? ' is-active' : ''}`}
                aria-pressed={type === option.value}
                onClick={() => handleTypeChange(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="sheet-surface">
        <div className="sheet-handle" aria-hidden="true" />

        <div className="sheet-inner">
          <section className="sheet-panel">
            <div className="filters-row" aria-label="Transaction filters">
              <div className="search-box">
                <IconSearch size={17} />
                <input
                  type="search"
                  className="search-input"
                  aria-label="Search transactions"
                  placeholder="Search title, notes or category…"
                  value={searchText}
                  maxLength={MAX_SEARCH_LENGTH}
                  onChange={handleSearchChange}
                />
              </div>

              <div className="filter-selects">
                <label htmlFor="filter-month" className="sr-only">
                  Filter by month
                </label>
                <select
                  id="filter-month"
                  className="select"
                  value={month}
                  onChange={handleMonthChange}
                >
                  <option value="">All months</option>
                  {monthOptions.map((option) => (
                    <option key={option} value={option}>
                      {formatMonthLabel(option)}
                    </option>
                  ))}
                </select>

                <label htmlFor="filter-category" className="sr-only">
                  Filter by category
                </label>
                <select
                  id="filter-category"
                  className="select"
                  value={category}
                  onChange={handleCategoryChange}
                >
                  <option value="">All categories</option>
                  {allowedCategories.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>

              {showEmptyAsFiltered && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm clear-filters"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              )}
            </div>

            <div className="ledger-divider" />

            <div aria-busy={loading}>
              {error ? (
                <div className="error-state error-state-inline" role="alert">
                  <span className="error-icon" aria-hidden="true">
                    <IconAlert size={22} />
                  </span>
                  <div className="error-copy">
                    <p className="error-title">Could not load transactions</p>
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
              ) : loading && !hasLoaded ? (
                <TransactionsSkeleton />
              ) : data.transactions.length === 0 ? (
                showEmptyAsFiltered ? (
                  <EmptyState
                    icon={IconSearch}
                    title="No matching transactions"
                    body="Try a different month, category, type or search term."
                    action={
                      <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
                        Clear filters
                      </button>
                    }
                  />
                ) : (
                  <EmptyState
                    icon={IconReceipt}
                    title="No transactions yet"
                    body="Add your first income or expense and it will show up here."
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
                )
              ) : (
                <>
                  <div className="list-head">
                    <h2 className="panel-title">All entries</h2>
                    <p className="list-count" aria-live="polite">
                      {isRefreshing
                        ? 'Updating…'
                        : `${data.total} transaction${data.total === 1 ? '' : 's'}${
                            hasActiveFilters ? (data.total === 1 ? ' matches' : ' match') : ''
                          }`}
                    </p>
                  </div>
                  <div className={isRefreshing ? 'is-refreshing' : undefined}>
                    <TransactionList
                      transactions={data.transactions}
                      onEdit={(transaction) => setModal({ mode: 'edit', transaction })}
                      onDelete={(transaction) => setDeleting(transaction)}
                    />
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      </div>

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
