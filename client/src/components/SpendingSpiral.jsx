import { useMemo } from 'react';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber.js';
import { formatMonthLabel, shiftMonth } from '../utils/format.js';
import { formatINR } from '../utils/money.js';
import { IconChevronLeft, IconChevronRight } from './Icons.jsx';

// Signature spectrum inspired by the tubik Finance App Interactions shot.
export const SPIRAL_COLORS = ['#3894ff', '#00a9b5', '#6a3e7b', '#f2cf66', '#ef6c68'];

const CX = 150;
const CY = 150;
const OUTER_RADIUS = 114;
const RING_STEP = 16;
const STROKE_WIDTH = 13.5;

/**
 * Concentric rounded-cap radial chart showing monthly spending by category
 * alongside the 12 o'clock budget benchmark marker.
 */
export default function SpendingSpiral({
  month,
  totalPaise = 0,
  budgetPaise = null,
  categories = [],
  activeCategory = null,
  onHoverCategory,
  onMonthChange,
}) {
  const maxRings = SPIRAL_COLORS.length;
  const visible = useMemo(() => categories.slice(0, maxRings), [categories, maxRings]);

  const activeEntry = activeCategory
    ? visible.find((item) => item.category === activeCategory) ?? null
    : null;

  const targetValue = activeEntry ? activeEntry.totalPaise : totalPaise;
  const animatedValue = useAnimatedNumber(targetValue, 440);

  // Outer arc compares total spend against budget (when set) or shows a clean 78% base sweep.
  const hasBudget = Boolean(budgetPaise && budgetPaise > 0);
  const topCategoryTotal = visible[0]?.totalPaise || 1;
  const overBudget = hasBudget && totalPaise > budgetPaise;
  const outerRatio = hasBudget
    ? Math.min(1, Math.max(totalPaise > 0 ? 0.06 : 0, totalPaise / budgetPaise))
    : totalPaise > 0
      ? 0.82
      : 0;

  const rings = visible.map((entry, index) => {
    const radius = OUTER_RADIUS - index * RING_STEP;
    const circumference = 2 * Math.PI * radius;
    const color = SPIRAL_COLORS[index % SPIRAL_COLORS.length];
    const ratio =
      index === 0
        ? hasBudget
          ? Math.min(1, Math.max(0.08, totalPaise / budgetPaise))
          : Math.max(0.18, Math.min(0.88, entry.totalPaise / topCategoryTotal * 0.82))
        : Math.max(0.12, Math.min(0.82, (entry.totalPaise / topCategoryTotal) * (0.76 - index * 0.04)));

    // Stagger start angles so rounded caps spiral inward cleanly.
    const startRotation = -90 + index * 34;
    const dashOffset = circumference * (1 - ratio);
    const isDimmed = activeCategory && activeCategory !== entry.category;
    const isFocused = activeCategory === entry.category;

    return {
      ...entry,
      radius,
      circumference,
      dashOffset,
      color,
      startRotation,
      isDimmed,
      isFocused,
    };
  });

  const outerCircumference = 2 * Math.PI * OUTER_RADIUS;

  return (
    <div className="spiral-wrap">
      {hasBudget ? (
        <div className="spiral-budget-head">
          <strong className="spiral-budget-val">{formatINR(budgetPaise)}</strong>
          <span className="spiral-budget-sep" aria-hidden="true" />
          <span className="spiral-budget-label">Your monthly budget</span>
        </div>
      ) : (
        <div className="spiral-budget-head is-unset">
          <span className="spiral-budget-label">Monthly spending ring</span>
        </div>
      )}

      <div className="spiral-stage">
        {onMonthChange && (
          <button
            type="button"
            className="spiral-chevron"
            aria-label="Previous month"
            onClick={() => onMonthChange(shiftMonth(month, -1))}
          >
            <IconChevronLeft size={18} />
          </button>
        )}

        <div className="spiral-svg-box">
          <svg
            viewBox="0 0 300 300"
            className="spiral-svg"
            role="img"
            aria-label={`Spending ring for ${formatMonthLabel(month)}: ${formatINR(totalPaise)}${
              hasBudget ? ` of ${formatINR(budgetPaise)} budget` : ''
            }`}
          >
            <defs>
              <filter id="paisa-arc-shadow" x="-15%" y="-15%" width="130%" height="130%">
                <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#12161f" floodOpacity="0.14" />
              </filter>
            </defs>

            {hasBudget && (
              <line
                x1={CX}
                y1="0"
                x2={CX}
                y2={CY - OUTER_RADIUS - 2}
                stroke="#c7cdd8"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
            )}

            {/* Subtle background track for the outer ring */}
            <circle
              cx={CX}
              cy={CY}
              r={OUTER_RADIUS}
              fill="none"
              stroke="#eef1f6"
              strokeWidth={STROKE_WIDTH}
            />

            {rings.length === 0 && (
              <circle
                cx={CX}
                cy={CY}
                r={OUTER_RADIUS}
                fill="none"
                stroke="#e2e7f0"
                strokeWidth={STROKE_WIDTH}
                strokeDasharray="10 12"
                strokeLinecap="round"
                transform={`rotate(-90 ${CX} ${CY})`}
              />
            )}

            {/* Category arcs */}
            {rings.map((ring) => (
              <circle
                key={ring.category}
                cx={CX}
                cy={CY}
                r={ring.radius}
                fill="none"
                stroke={ring.isFocused || (!activeCategory && overBudget && ring.radius === OUTER_RADIUS) ? (overBudget && ring.radius === OUTER_RADIUS ? '#ef6c68' : ring.color) : ring.color}
                strokeWidth={ring.isFocused ? STROKE_WIDTH + 1.5 : STROKE_WIDTH}
                strokeLinecap="round"
                strokeDasharray={ring.circumference}
                strokeDashoffset={ring.dashOffset}
                transform={`rotate(${ring.startRotation} ${CX} ${CY})`}
                filter="url(#paisa-arc-shadow)"
                className={`spiral-arc${ring.isDimmed ? ' is-dimmed' : ''}${
                  ring.isFocused ? ' is-focused' : ''
                }`}
                onMouseEnter={() => onHoverCategory?.(ring.category)}
                onMouseLeave={() => onHoverCategory?.(null)}
                style={{ cursor: onHoverCategory ? 'pointer' : 'default' }}
              />
            ))}

            {/* 12 o'clock budget benchmark dot */}
            {hasBudget && (
              <circle
                cx={CX}
                cy={CY - OUTER_RADIUS}
                r="4.2"
                fill="#ffffff"
                stroke={overBudget ? '#ef6c68' : '#3894ff'}
                strokeWidth="2.2"
                style={{ pointerEvents: 'none' }}
              />
            )}

            {/* Subtle progress arc indicator when budget is set with zero expenses */}
            {hasBudget && outerRatio === 0 && (
              <circle
                cx={CX}
                cy={CY}
                r={OUTER_RADIUS}
                fill="none"
                stroke="#dce3ee"
                strokeWidth={STROKE_WIDTH}
                strokeDasharray={outerCircumference}
                strokeDashoffset={outerCircumference}
              />
            )}
          </svg>

          <div className="spiral-center" aria-live="polite">
            <span className="spiral-center-label">
              {activeEntry ? activeEntry.category : 'All'}
            </span>
            <strong className="spiral-center-value">{formatINR(animatedValue)}</strong>
            {hasBudget && !activeEntry && (
              <span className={`spiral-center-sub${overBudget ? ' is-over' : ''}`}>
                {overBudget
                  ? `${formatINR(totalPaise - budgetPaise)} over`
                  : `${Math.round((totalPaise / budgetPaise) * 100)}% of budget`}
              </span>
            )}
            {activeEntry && totalPaise > 0 && (
              <span className="spiral-center-sub">
                {Math.round((activeEntry.totalPaise / totalPaise) * 100)}% share
              </span>
            )}
          </div>
        </div>

        {onMonthChange && (
          <button
            type="button"
            className="spiral-chevron"
            aria-label="Next month"
            onClick={() => onMonthChange(shiftMonth(month, 1))}
          >
            <IconChevronRight size={18} />
          </button>
        )}
      </div>

      <p key={month} className="spiral-month-label">
        {formatMonthLabel(month)}
      </p>
    </div>
  );
}
