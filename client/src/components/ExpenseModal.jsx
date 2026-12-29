import { useMemo, useState } from 'react';
import Modal from './Modal.jsx';
import Avatar from './Avatar.jsx';
import { api } from '../api.js';
import { CATEGORIES } from '../constants.js';
import { formatINR, paiseToRupeeInput, rupeesToPaise, splitEqually } from '../utils/money.js';
import { todayIso } from '../utils/format.js';

// Keep in sync with MAX_AMOUNT_PAISE in server/src/lib/constants.js
const MAX_AMOUNT_PAISE = 1_000_000_000;

export default function ExpenseModal({ group, onClose, onSaved }) {
  const { members } = group;

  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [paidBy, setPaidBy] = useState(String(members[0]?.id ?? ''));
  const [category, setCategory] = useState('Food');
  const [spentOn, setSpentOn] = useState(todayIso());
  const [notes, setNotes] = useState('');
  const [splitMode, setSplitMode] = useState('equal');
  const [participantIds, setParticipantIds] = useState(() => members.map((member) => member.id));
  const [exactAmounts, setExactAmounts] = useState({});
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const amountPaise = rupeesToPaise(amount);
  const allSelected = participantIds.length === members.length;

  const equalSharePreview = useMemo(() => {
    if (!amountPaise || amountPaise <= 0 || participantIds.length === 0) return '';
    const shares = splitEqually(amountPaise, participantIds).map((split) => split.sharePaise);
    const min = Math.min(...shares);
    const max = Math.max(...shares);
    if (min === max) return `${formatINR(min)} per person`;
    return `${formatINR(min)} – ${formatINR(max)} per person (leftover paise spread across the first people)`;
  }, [amountPaise, participantIds]);

  const exactSummary = useMemo(() => {
    let total = 0;
    let hasInvalid = false;
    for (const member of members) {
      const raw = (exactAmounts[member.id] ?? '').trim();
      if (!raw) continue;
      const paise = rupeesToPaise(raw);
      if (paise === null) hasInvalid = true;
      else total += paise;
    }
    return { total, hasInvalid };
  }, [exactAmounts, members]);

  const remainingPaise = amountPaise !== null && amountPaise > 0 ? amountPaise - exactSummary.total : null;

  const toggleParticipant = (userId) => {
    setParticipantIds((previous) =>
      previous.includes(userId) ? previous.filter((id) => id !== userId) : [...previous, userId],
    );
  };

  const toggleAll = () => {
    setParticipantIds(allSelected ? [] : members.map((member) => member.id));
  };

  const handleModeChange = (nextMode) => {
    if (nextMode === splitMode) return;
    if (nextMode === 'exact') {
      // Pre-fill exact amounts using the current equal split so nobody starts from scratch.
      const next = {};
      if (amountPaise && amountPaise > 0 && participantIds.length > 0) {
        for (const split of splitEqually(amountPaise, participantIds)) {
          next[split.userId] = paiseToRupeeInput(split.sharePaise);
        }
      }
      setExactAmounts(next);
    }
    setSplitMode(nextMode);
    setErrors((previous) => ({ ...previous, participants: undefined, splits: undefined, splitRows: undefined }));
  };

  const validate = () => {
    const nextErrors = {};
    const trimmedTitle = title.trim();

    if (!trimmedTitle) nextErrors.title = 'Add a short title, e.g. "Dinner at Marina".';
    if (amountPaise === null || amountPaise <= 0) {
      nextErrors.amount = 'Enter an amount greater than ₹0 (up to 2 decimal places).';
    } else if (amountPaise > MAX_AMOUNT_PAISE) {
      nextErrors.amount = `Amount cannot exceed ${formatINR(MAX_AMOUNT_PAISE)}.`;
    }
    if (!members.some((member) => String(member.id) === paidBy)) {
      nextErrors.paidBy = 'Choose who paid for this expense.';
    }
    if (!spentOn) nextErrors.spentOn = 'Pick a date for this expense.';

    let splitsPayload = null;
    if (splitMode === 'equal') {
      if (participantIds.length === 0) {
        nextErrors.participants = 'Select at least one person to share this expense.';
      }
    } else {
      const splitRows = {};
      const splits = [];
      let total = 0;
      for (const member of members) {
        const raw = (exactAmounts[member.id] ?? '').trim();
        if (!raw) continue;
        const paise = rupeesToPaise(raw);
        if (paise === null) {
          splitRows[member.id] = 'Enter a valid amount (up to 2 decimals).';
          continue;
        }
        if (paise > 0) {
          splits.push({ userId: member.id, amountPaise: paise });
          total += paise;
        }
      }
      if (Object.keys(splitRows).length > 0) nextErrors.splitRows = splitRows;
      if (splits.length === 0) {
        nextErrors.splits = 'Enter at least one amount to split this expense.';
      } else if (amountPaise !== null && amountPaise > 0 && total !== amountPaise) {
        const difference = Math.abs(amountPaise - total);
        nextErrors.splits = `Amounts add up to ${formatINR(total)}, but the total is ${formatINR(amountPaise)}. ${
          total < amountPaise ? 'Still to allocate' : 'Over by'
        } ${formatINR(difference)}.`;
      }
      splitsPayload = splits;
    }

    return { errors: nextErrors, splitsPayload, trimmedTitle };
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const { errors: nextErrors, splitsPayload, trimmedTitle } = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      title: trimmedTitle,
      amountPaise,
      paidBy: Number(paidBy),
      category,
      spentOn,
      notes: notes.trim(),
      splitMode,
      ...(splitMode === 'equal' ? { participantIds } : { splits: splitsPayload }),
    };

    setSubmitting(true);
    setSubmitError('');
    try {
      await api.createExpense(group.id, payload);
      onSaved();
    } catch (error) {
      setSubmitError(error.message || 'Could not save the expense. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Add an expense"
      subtitle={`Split a new expense with ${group.name}.`}
      size="lg"
      onClose={onClose}
    >
      <form className="form" onSubmit={handleSubmit} noValidate>
        {submitError && (
          <p className="form-banner-error" role="alert">
            {submitError}
          </p>
        )}

        <div className="field-row">
          <div className="field field-grow">
            <label htmlFor="expense-title">What was it for?</label>
            <input
              id="expense-title"
              type="text"
              placeholder="e.g. Dinner at Marina"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={100}
              autoFocus
            />
            {errors.title && <p className="field-error">{errors.title}</p>}
          </div>

          <div className="field field-amount">
            <label htmlFor="expense-amount">Amount</label>
            <div className="input-affix">
              <span aria-hidden="true">₹</span>
              <input
                id="expense-amount"
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="0"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </div>
            {errors.amount && <p className="field-error">{errors.amount}</p>}
          </div>
        </div>

        <div className="field-row field-row-3">
          <div className="field">
            <label htmlFor="expense-paid-by">Paid by</label>
            <select id="expense-paid-by" value={paidBy} onChange={(event) => setPaidBy(event.target.value)}>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
            {errors.paidBy && <p className="field-error">{errors.paidBy}</p>}
          </div>

          <div className="field">
            <label htmlFor="expense-category">Category</label>
            <select id="expense-category" value={category} onChange={(event) => setCategory(event.target.value)}>
              {CATEGORIES.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="expense-date">Date</label>
            <input
              id="expense-date"
              type="date"
              value={spentOn}
              onChange={(event) => setSpentOn(event.target.value)}
            />
            {errors.spentOn && <p className="field-error">{errors.spentOn}</p>}
          </div>
        </div>

        <fieldset className="field split-fieldset">
          <legend>How should it be split?</legend>
          <div className="segmented" role="group" aria-label="Split mode">
            <button
              type="button"
              className={`segmented-btn ${splitMode === 'equal' ? 'is-active' : ''}`}
              aria-pressed={splitMode === 'equal'}
              onClick={() => handleModeChange('equal')}
            >
              Equally
            </button>
            <button
              type="button"
              className={`segmented-btn ${splitMode === 'exact' ? 'is-active' : ''}`}
              aria-pressed={splitMode === 'exact'}
              onClick={() => handleModeChange('exact')}
            >
              Exact amounts
            </button>
          </div>

          {splitMode === 'equal' ? (
            <div className="split-panel">
              <div className="check-list">
                <label className="check-row check-row-all">
                  <input type="checkbox" checked={allSelected} onChange={toggleAll} />
                  <span>Everyone ({members.length})</span>
                </label>
                {members.map((member) => {
                  const checked = participantIds.includes(member.id);
                  return (
                    <label key={member.id} className={`check-row ${checked ? 'is-checked' : ''}`}>
                      <input type="checkbox" checked={checked} onChange={() => toggleParticipant(member.id)} />
                      <Avatar name={member.name} color={member.avatarColor} size="xs" />
                      <span>{member.name}</span>
                    </label>
                  );
                })}
              </div>
              {errors.participants && <p className="field-error">{errors.participants}</p>}
              <p className="split-preview">
                {equalSharePreview || 'Enter an amount to see what each person owes.'}
              </p>
            </div>
          ) : (
            <div className="split-panel">
              <p className="split-hint">Type each person&apos;s share. Leave someone blank if they are not part of this expense.</p>
              <ul className="split-rows">
                {members.map((member) => (
                  <li key={member.id} className="split-row">
                    <div className="split-row-person">
                      <Avatar name={member.name} color={member.avatarColor} size="xs" />
                      <span>{member.name}</span>
                    </div>
                    <div className="split-row-input">
                      <span className="rupee-sign" aria-hidden="true">₹</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.01"
                        placeholder="0"
                        value={exactAmounts[member.id] ?? ''}
                        onChange={(event) =>
                          setExactAmounts((previous) => ({ ...previous, [member.id]: event.target.value }))
                        }
                        aria-label={`Amount for ${member.name}`}
                      />
                    </div>
                    {errors.splitRows?.[member.id] && (
                      <p className="field-error split-row-error">{errors.splitRows[member.id]}</p>
                    )}
                  </li>
                ))}
              </ul>

              {amountPaise !== null && amountPaise > 0 && !exactSummary.hasInvalid && (
                <p
                  className={`split-status ${
                    remainingPaise === 0 ? 'is-ok' : remainingPaise > 0 ? 'is-warn' : 'is-error'
                  }`}
                >
                  {remainingPaise === 0 &&
                    `Allocated ${formatINR(exactSummary.total)} — perfectly balanced.`}
                  {remainingPaise > 0 &&
                    `Allocated ${formatINR(exactSummary.total)} of ${formatINR(amountPaise)} · ${formatINR(
                      remainingPaise,
                    )} left to allocate.`}
                  {remainingPaise < 0 &&
                    `Allocated ${formatINR(exactSummary.total)} of ${formatINR(amountPaise)} · over by ${formatINR(
                      -remainingPaise,
                    )}.`}
                </p>
              )}
              {errors.splits && <p className="field-error">{errors.splits}</p>}
            </div>
          )}
        </fieldset>

        <div className="field">
          <label htmlFor="expense-notes">
            Notes <span className="optional">(optional)</span>
          </label>
          <textarea
            id="expense-notes"
            rows={2}
            placeholder="Anything worth remembering about this expense?"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            maxLength={500}
          />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Adding…' : 'Add expense'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
