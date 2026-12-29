import { IconCheck } from './Icons.jsx';
import { formatINR } from '../utils/money.js';

export default function SettleUpPanel({ settlements }) {
  return (
    <section className="side-card" aria-labelledby="settle-heading">
      <div className="side-card-header">
        <h2 id="settle-heading" className="side-card-title">
          Settle up
        </h2>
        <span className="side-card-hint">Fewest transfers</span>
      </div>

      {settlements.length === 0 ? (
        <div className="all-settled">
          <span className="all-settled-icon" aria-hidden="true">
            <IconCheck size={18} />
          </span>
          <div>
            <p className="all-settled-title">Everyone is settled up</p>
            <p className="all-settled-text">No pending payments in this group.</p>
          </div>
        </div>
      ) : (
        <>
          <ul className="settlement-list">
            {settlements.map((settlement) => (
              <li
                key={`${settlement.fromUserId}-${settlement.toUserId}`}
                className="settlement-row"
              >
                <span className="settlement-people">
                  <strong>{settlement.fromName}</strong>
                  <span className="settlement-arrow" aria-hidden="true">
                    →
                  </span>
                  <strong>{settlement.toName}</strong>
                </span>
                <span className="settlement-amount">{formatINR(settlement.amountPaise)}</span>
              </li>
            ))}
          </ul>
          <p className="side-card-footnote">
            One simple way to clear all balances. Actual payments are not recorded yet.
          </p>
        </>
      )}
    </section>
  );
}
