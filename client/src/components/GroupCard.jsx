import { Link } from 'react-router-dom';
import AvatarStack from './AvatarStack.jsx';
import { IconArrowRight } from './Icons.jsx';
import { GROUP_COLORS } from '../constants.js';
import { formatINR } from '../utils/money.js';
import { initials } from '../utils/format.js';

export default function GroupCard({ group }) {
  const color = GROUP_COLORS[(group.id - 1) % GROUP_COLORS.length];

  return (
    <Link to={`/groups/${group.id}`} className="group-card">
      <div className="group-card-top">
        <span className="group-badge" style={{ backgroundColor: color }} aria-hidden="true">
          {initials(group.name)}
        </span>
        <AvatarStack members={group.members} />
      </div>

      <div className="group-card-body">
        <h3 className="group-card-title">{group.name}</h3>
        <p className="group-card-desc">{group.description || 'No description added yet.'}</p>
      </div>

      <p className="group-card-meta">
        <span>{group.memberCount} members</span>
        <span aria-hidden="true">·</span>
        <span>
          {group.expenseCount} {group.expenseCount === 1 ? 'expense' : 'expenses'}
        </span>
      </p>

      <div className="group-card-footer">
        <div>
          <span className="group-card-total-label">Total spend</span>
          <strong className="group-card-total">{formatINR(group.totalPaise)}</strong>
        </div>
        <span className="group-card-arrow" aria-hidden="true">
          <IconArrowRight size={18} />
        </span>
      </div>
    </Link>
  );
}
