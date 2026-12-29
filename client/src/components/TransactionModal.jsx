import { useRef, useState } from 'react';
import Modal from './Modal.jsx';
import CategoryIcon from './CategoryIcon.jsx';
import { IconAlert, IconArrowDownRight, IconArrowUpRight } from './Icons.jsx';
import { api } from '../api.js';
import {
  DEFAULT_CATEGORY,
  MAX_AMOUNT_PAISE,
  MAX_NOTES_LENGTH,
  MAX_TITLE_LENGTH,
  categoriesForType,
} from '../constants.js';
import { isValidIsoDate, todayIso } from '../utils/format.js';
import { paiseToRupeeInput, rupeesToPaise } from '../utils/money.js';

export default function TransactionModal({ transaction = null, onClose, onSaved }) {
  const isEdit = Boolean(transaction);
  const initialType = transaction?.type ?? 'expense';

  const [type, setType] = useState(initialType);
  const [amount, setAmount] = useState(
    transaction ? paiseToRupeeInput(transaction.amountPaise) : '',
  );
  const [title, setTitle] = useState(transaction?.title ?? '');
  const [category, setCategory] = useState(
    transaction?.category ?? DEFAULT_CATEGORY[initialType],
  );
  const [occurredOn, setOccurredOn] = useState(transaction?.occurredOn ?? todayIso());
  const [notes, setNotes] = useState(transaction?.notes ?? '');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const amountRef = useRef(null);
  const titleRef = useRef(null);
  const dateRef = useRef(null);
  const notesRef = useRef(null);

  const categories = categoriesForType(type);

  function handleTypeChange(nextType) {
    if (nextType === type) return;
    setType(nextType);
    if (!categoriesForType(nextType).includes(category)) {
      setCategory(DEFAULT_CATEGORY[nextType]);
    }
    setErrors((previous) => ({ ...previous, category: undefined }));
  }

  function readAmountError() {
    if (!amount.trim()) return 'Enter an amount.';
    const paise = rupeesToPaise(amount);
    if (paise === null) return 'Enter a valid amount with up to 2 decimals.';
    if (paise <= 0) return 'Amount must be more than ₹0.';
    if (paise > MAX_AMOUNT_PAISE) return 'Amount cannot exceed ₹1,00,00,000.';
    return '';
  }

  function validate() {
    const nextErrors = {};
    const trimmedTitle = title.trim();
    if (!trimmedTitle) nextErrors.title = 'Add a short title.';
    else if (trimmedTitle.length > MAX_TITLE_LENGTH) {
      nextErrors.title = `Keep the title to ${MAX_TITLE_LENGTH} characters or fewer.`;
    }

    const amountError = readAmountError();
    if (amountError) nextErrors.amount = amountError;

    if (!isValidIsoDate(occurredOn)) nextErrors.occurredOn = 'Pick a valid date.';
    if (notes.trim().length > MAX_NOTES_LENGTH) {
      nextErrors.notes = `Keep notes to ${MAX_NOTES_LENGTH} characters or fewer.`;
    }
    if (!categories.includes(category)) nextErrors.category = 'Pick a category.';

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      if (nextErrors.amount) amountRef.current?.focus();
      else if (nextErrors.title) titleRef.current?.focus();
      else if (nextErrors.occurredOn) dateRef.current?.focus();
      else if (nextErrors.notes) notesRef.current?.focus();
      return null;
    }

    return {
      type,
      title: trimmedTitle,
      amountPaise: rupeesToPaise(amount),
      category,
      occurredOn,
      notes: notes.trim(),
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');
    const payload = validate();
    if (!payload) return;

    setSaving(true);
    try {
      const saved = isEdit
        ? await api.updateTransaction(transaction.id, payload)
        : await api.createTransaction(payload);
      onSaved(saved);
    } catch (error) {
      setFormError(error.message || 'Could not save the transaction. Please try again.');
      setSaving(false);
    }
  }

  const close = saving ? () => {} : onClose;

  return (
    <Modal
      title={isEdit ? 'Edit transaction' : 'Add transaction'}
      subtitle={
        isEdit
          ? 'Update the details and save your changes.'
          : 'Record money going out or coming in.'
      }
      onClose={close}
    >
      <form className="tx-form" onSubmit={handleSubmit} noValidate>
        <div className="tx-form-body">
          {formError && (
            <p className="form-error" role="alert">
              <IconAlert size={16} />
              <span>{formError}</span>
            </p>
          )}

          <div className="type-toggle" role="group" aria-label="Transaction type">
            <button
              type="button"
              className={`type-option${type === 'expense' ? ' is-active is-expense' : ''}`}
              aria-pressed={type === 'expense'}
              onClick={() => handleTypeChange('expense')}
            >
              <IconArrowDownRight size={16} />
              Expense
            </button>
            <button
              type="button"
              className={`type-option${type === 'income' ? ' is-active is-income' : ''}`}
              aria-pressed={type === 'income'}
              onClick={() => handleTypeChange('income')}
            >
              <IconArrowUpRight size={16} />
              Income
            </button>
          </div>

          <div className="form-row">
            <div className={`field${errors.amount ? ' has-error' : ''}`}>
              <label htmlFor="tx-amount" className="field-label">
                Amount
              </label>
              <div className="amount-field">
                <span className="amount-prefix" aria-hidden="true">
                  ₹
                </span>
                <input
                  id="tx-amount"
                  ref={amountRef}
                  data-autofocus
                  className="input amount-input"
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0"
                  value={amount}
                  onChange={(event) => {
                    setAmount(event.target.value);
                    if (errors.amount) setErrors((p) => ({ ...p, amount: undefined }));
                  }}
                  aria-invalid={Boolean(errors.amount)}
                  aria-describedby={errors.amount ? 'tx-amount-error' : undefined}
                />
              </div>
              {errors.amount && (
                <p id="tx-amount-error" className="field-error" role="alert">
                  {errors.amount}
                </p>
              )}
            </div>

            <div className={`field${errors.occurredOn ? ' has-error' : ''}`}>
              <label htmlFor="tx-date" className="field-label">
                Date
              </label>
              <input
                id="tx-date"
                ref={dateRef}
                className="input"
                type="date"
                value={occurredOn}
                onChange={(event) => {
                  setOccurredOn(event.target.value);
                  if (errors.occurredOn) setErrors((p) => ({ ...p, occurredOn: undefined }));
                }}
                aria-invalid={Boolean(errors.occurredOn)}
                aria-describedby={errors.occurredOn ? 'tx-date-error' : undefined}
              />
              {errors.occurredOn && (
                <p id="tx-date-error" className="field-error" role="alert">
                  {errors.occurredOn}
                </p>
              )}
            </div>
          </div>

          <div className={`field${errors.title ? ' has-error' : ''}`}>
            <label htmlFor="tx-title" className="field-label">
              Title
            </label>
            <input
              id="tx-title"
              ref={titleRef}
              className="input"
              type="text"
              autoComplete="off"
              placeholder={type === 'income' ? 'e.g. December salary' : 'e.g. Groceries at D-Mart'}
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (errors.title) setErrors((p) => ({ ...p, title: undefined }));
              }}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={errors.title ? 'tx-title-error' : undefined}
            />
            {errors.title && (
              <p id="tx-title-error" className="field-error" role="alert">
                {errors.title}
              </p>
            )}
          </div>

          <fieldset className="field category-field">
            <legend className="field-label">Category</legend>
            <div className="category-grid" role="group" aria-label="Category">
              {categories.map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`category-option${category === option ? ' is-selected' : ''}`}
                  aria-pressed={category === option}
                  onClick={() => {
                    setCategory(option);
                    if (errors.category) setErrors((p) => ({ ...p, category: undefined }));
                  }}
                >
                  <CategoryIcon category={option} size="sm" />
                  <span className="cat-option-label">{option}</span>
                </button>
              ))}
            </div>
            {errors.category && (
              <p className="field-error" role="alert">
                {errors.category}
              </p>
            )}
          </fieldset>

          <div className={`field${errors.notes ? ' has-error' : ''}`}>
            <div className="field-label-row">
              <label htmlFor="tx-notes" className="field-label">
                Notes <span className="optional">optional</span>
              </label>
              <span className="char-count" aria-hidden="true">
                {notes.length}/{MAX_NOTES_LENGTH}
              </span>
            </div>
            <textarea
              id="tx-notes"
              ref={notesRef}
              className="textarea"
              rows={2}
              maxLength={MAX_NOTES_LENGTH}
              placeholder="Anything worth remembering about this entry"
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                if (errors.notes) setErrors((p) => ({ ...p, notes: undefined }));
              }}
              aria-invalid={Boolean(errors.notes)}
              aria-describedby={errors.notes ? 'tx-notes-error' : undefined}
            />
            {errors.notes && (
              <p id="tx-notes-error" className="field-error" role="alert">
                {errors.notes}
              </p>
            )}
          </div>
        </div>

        <div className="modal-foot">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add transaction'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
