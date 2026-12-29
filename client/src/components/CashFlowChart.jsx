import { useMemo, useState } from 'react';
import { formatMonthLabel, formatMonthShort } from '../utils/format.js';
import { formatINR } from '../utils/money.js';

const W = 720;
const H = 200;
const PAD_LEFT = 54;
const PAD_RIGHT = 24;
const PAD_TOP = 26;
const PAD_BOTTOM = 30;
const PLOT_W = W - PAD_LEFT - PAD_RIGHT;
const PLOT_H = H - PAD_TOP - PAD_BOTTOM;

/**
 * Convert an array of (x, y) points into a smooth cubic Bezier path
 * using midpoint tangents so curves never overshoot below zero.
 */
function smoothLine(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    const midX = ((prev.x + curr.x) / 2).toFixed(1);
    d += ` C ${midX} ${prev.y.toFixed(1)}, ${midX} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }
  return d;
}

function areaFromLine(linePath, points) {
  if (points.length === 0) return '';
  const baseY = (PAD_TOP + PLOT_H).toFixed(1);
  const firstX = points[0].x.toFixed(1);
  const lastX = points[points.length - 1].x.toFixed(1);
  return `${linePath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
}

function formatAxisTick(paise) {
  const rupees = Math.round(paise / 100);
  if (rupees === 0) return '0';
  if (rupees >= 100000) return `${(rupees / 100000).toFixed(rupees % 100000 === 0 ? 0 : 1)}L`;
  if (rupees >= 1000) return `${Math.round(rupees / 1000)}k`;
  return String(rupees);
}

/**
 * Dual-wave smooth spline chart on the dark midnight header stage.
 * Translucent plum area = income; glowing teal curve = expenses.
 */
export default function CashFlowChart({ trend = [], activeMonth, onSelectMonth }) {
  const [hoveredIndex, setHoveredIndex] = useState(null);

  const hasData = trend.some((item) => item.incomePaise > 0 || item.expensePaise > 0);

  const geometry = useMemo(() => {
    const rawMax = Math.max(
      100000,
      ...trend.flatMap((entry) => [entry.incomePaise, entry.expensePaise]),
    );
    // Round up cleanly so gridlines look intentional.
    const maxVal = rawMax * 1.12;
    const count = Math.max(1, trend.length - 1);

    const xAt = (index) => PAD_LEFT + (index / count) * PLOT_W;
    const yAt = (val) => PAD_TOP + PLOT_H - (val / maxVal) * PLOT_H;

    const incomePts = trend.map((entry, idx) => ({
      x: xAt(idx),
      y: yAt(entry.incomePaise),
    }));
    const expensePts = trend.map((entry, idx) => ({
      x: xAt(idx),
      y: yAt(entry.expensePaise),
    }));

    const incomeLine = smoothLine(incomePts);
    const expenseLine = smoothLine(expensePts);

    return {
      maxVal,
      ticks: [0, 0.5, 1].map((fraction) => ({
        y: PAD_TOP + PLOT_H * (1 - fraction),
        label: formatAxisTick(maxVal * fraction),
      })),
      incomePts,
      expensePts,
      incomeLine,
      incomeArea: areaFromLine(incomeLine, incomePts),
      expenseLine,
      expenseArea: areaFromLine(expenseLine, expensePts),
    };
  }, [trend]);

  const currentIdx = trend.findIndex((entry) => entry.month === activeMonth);
  const focusIdx =
    hoveredIndex !== null ? hoveredIndex : currentIdx >= 0 ? currentIdx : trend.length - 1;
  const focusEntry = trend[focusIdx];
  const focusPoint = geometry.expensePts[focusIdx];
  const incomeFocusPoint = geometry.incomePts[focusIdx];

  const ariaSummary = trend
    .map(
      (entry) =>
        `${formatMonthLabel(entry.month)}: income ${formatINR(entry.incomePaise)}, expenses ${formatINR(entry.expensePaise)}`,
    )
    .join('. ');

  if (!hasData) {
    return (
      <div className="spline-empty">
        <p>Your six-month cash-flow curve will appear here once you add an entry.</p>
      </div>
    );
  }

  return (
    <div
      className="spline-shell"
      onMouseLeave={() => setHoveredIndex(null)}
    >
      <div className="spline-head">
        <div className="spline-legend" aria-hidden="true">
          <span>
            <i className="spline-dot is-teal" />
            Expenses
          </span>
          <span>
            <i className="spline-dot is-plum" />
            Income
          </span>
        </div>
        {focusEntry && (
          <div className="spline-tooltip" aria-live="polite">
            <span className="spline-tooltip-month">{formatMonthLabel(focusEntry.month)}</span>
            <span className="spline-tooltip-val is-expense">
              {formatINR(focusEntry.expensePaise)}
            </span>
            <span className="spline-tooltip-sep">·</span>
            <span className="spline-tooltip-val is-income">
              +{formatINR(focusEntry.incomePaise)}
            </span>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="spline-svg"
        role="img"
        aria-label={`Six-month cash flow chart. ${ariaSummary}`}
      >
        <defs>
          <linearGradient id="paisa-plum-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6a3e7b" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#6a3e7b" stopOpacity="0.06" />
          </linearGradient>
          <linearGradient id="paisa-teal-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00a9b5" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#00a9b5" stopOpacity="0.02" />
          </linearGradient>
          <filter id="paisa-dot-glow" x="-120%" y="-120%" width="340%" height="340%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Horizontal subtle gridlines & Y-axis ticks */}
        {geometry.ticks.map((tick) => (
          <g key={tick.y}>
            <line
              x1={PAD_LEFT}
              y1={tick.y}
              x2={W - PAD_RIGHT}
              y2={tick.y}
              stroke="rgba(255,255,255,0.08)"
              strokeDasharray="3 5"
            />
            <text
              x={PAD_LEFT - 12}
              y={tick.y + 4}
              textAnchor="end"
              fill="#788299"
              fontSize="11"
              fontWeight="500"
            >
              {tick.label}
            </text>
          </g>
        ))}

        {/* Income translucent plum wave */}
        <path d={geometry.incomeArea} fill="url(#paisa-plum-grad)" className="spline-path" />
        <path
          d={geometry.incomeLine}
          fill="none"
          stroke="#9d6cb0"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.85"
          className="spline-path"
        />

        {/* Expenses vibrant teal wave */}
        <path d={geometry.expenseArea} fill="url(#paisa-teal-grad)" className="spline-path" />
        <path
          d={geometry.expenseLine}
          fill="none"
          stroke="#00b4c5"
          strokeWidth="2.8"
          strokeLinecap="round"
          className="spline-path"
        />

        {/* Vertical dotted guide on active/hovered month */}
        {focusPoint && (
          <line
            x1={focusPoint.x}
            y1={PAD_TOP}
            x2={focusPoint.x}
            y2={PAD_TOP + PLOT_H}
            stroke="rgba(255,255,255,0.22)"
            strokeDasharray="3 4"
          />
        )}

        {/* Active dots */}
        {incomeFocusPoint && (
          <circle
            cx={incomeFocusPoint.x}
            cy={incomeFocusPoint.y}
            r="4.2"
            fill="#c395d5"
            stroke="#101520"
            strokeWidth="2"
          />
        )}
        {focusPoint && (
          <circle
            cx={focusPoint.x}
            cy={focusPoint.y}
            r="5.5"
            fill="#00e0f0"
            stroke="#101520"
            strokeWidth="2.2"
            filter="url(#paisa-dot-glow)"
          />
        )}

        {/* Month labels + interactive hit columns */}
        {trend.map((entry, idx) => {
          const pt = geometry.expensePts[idx];
          const isCurrent = entry.month === activeMonth;
          const isHover = idx === focusIdx;
          const colW = PLOT_W / Math.max(1, trend.length - 1);
          return (
            <g
              key={entry.month}
              className="spline-hit"
              onMouseEnter={() => setHoveredIndex(idx)}
              onClick={() => onSelectMonth?.(entry.month)}
              style={{ cursor: onSelectMonth ? 'pointer' : 'default' }}
            >
              <rect
                x={pt.x - colW / 2}
                y={0}
                width={colW}
                height={H}
                fill="transparent"
              />
              <text
                x={pt.x}
                y={H - 8}
                textAnchor="middle"
                fill={isHover || isCurrent ? '#ffffff' : '#788299'}
                fontSize="11.5"
                fontWeight={isHover || isCurrent ? '700' : '500'}
              >
                {formatMonthShort(entry.month)}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
