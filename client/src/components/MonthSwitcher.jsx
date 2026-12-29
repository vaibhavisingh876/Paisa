import { currentMonthKey, formatMonthLabel, shiftMonth } from '../utils/format.js';
import { IconChevronLeft, IconChevronRight } from './Icons.jsx';

export default function MonthSwitcher({ month, onChange, variant = 'light' }) {
  const isCurrent = month === currentMonthKey();

  return (
    <div className={`month-switcher${variant === 'dark' ? ' is-dark' : ''}`}>
      <button
        type="button"
        className="month-nav-btn"
        aria-label="Previous month"
        onClick={() => onChange(shiftMonth(month, -1))}
      >
        <IconChevronLeft size={16} />
      </button>
      <span className="month-label" aria-live="polite">
        {formatMonthLabel(month)}
      </span>
      <button
        type="button"
        className="month-nav-btn"
        aria-label="Next month"
        onClick={() => onChange(shiftMonth(month, 1))}
      >
        <IconChevronRight size={16} />
      </button>
      {!isCurrent && (
        <button
          type="button"
          className="month-today"
          onClick={() => onChange(currentMonthKey())}
        >
          Today
        </button>
      )}
    </div>
  );
}
