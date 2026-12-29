import Avatar from './Avatar.jsx';
import { formatINR } from '../utils/money.js';

export default function BalancesPanel({ balances }) {
  const sorted = [...balances].sort((a, b) => b.netPaise - a.netPaise);

  return (
    <section className="side-card" aria-labelledby="balances-heading">
      <div className="side-card-header">
        <h2 id="balances-heading" className="side-card-title">
          Balances
        </h2>
        <span className="side-card-hint">Paid minus owed</span>
      </div>

      <ul className="balance-list">
        {sorted.map((balance) => (
          <li key={balance.userId} className="balance-row">
            <Avatar name={balance.name} color={balance.avatarColor} size="md" />
            <div className="balance-info">
              <span className="balance-name">{balance.name}</span>
              <span className="balance-sub">
                Paid {formatINR(balance.paidPaise)} · Owes {formatINR(balance.owedPaise)}
              </span>
            </div>
            <div className="balance-net">
              {balance.netPaise > 0 && (
                <>
                  <span className="balance-net-label is-positive">Gets back</span>
                  <span className="balance-net-amount is-positive">{formatINR(balance.netPaise)}</span>
                </>
              )}
              {balance.netPaise < 0 && (
                <>
                  <span className="balance-net-label is-negative">Owes</span>
                  <span className="balance-net-amount is-negative">{formatINR(-balance.netPaise)}</span>
                </>
              )}
              {balance.netPaise === 0 && <span className="balance-net-label">Settled up</span>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
