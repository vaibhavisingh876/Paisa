import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import GroupCard from '../components/GroupCard.jsx';
import CreateGroupModal from '../components/CreateGroupModal.jsx';
import {
  IconPlus,
  IconReceipt,
  IconRefresh,
  IconUsers,
  IconWallet,
} from '../components/Icons.jsx';
import { formatINR } from '../utils/money.js';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [groups, setGroups] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isCreateOpen, setCreateOpen] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [groupList, userList] = await Promise.all([api.getGroups(), api.getUsers()]);
      setGroups(groupList);
      setUsers(userList);
    } catch (err) {
      setError(err.message || 'Could not load your groups.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stats = useMemo(
    () => [
      {
        label: 'Active groups',
        value: String(groups.length),
        icon: <IconWallet size={20} />,
        tone: 'green',
      },
      {
        label: 'Total tracked spend',
        value: formatINR(groups.reduce((sum, group) => sum + group.totalPaise, 0)),
        icon: <IconReceipt size={20} />,
        tone: 'amber',
      },
      {
        label: 'People splitting together',
        value: String(new Set(groups.flatMap((group) => group.members.map((member) => member.id))).size),
        icon: <IconUsers size={20} />,
        tone: 'blue',
      },
    ],
    [groups],
  );

  const handleCreated = (group) => {
    setCreateOpen(false);
    navigate(`/groups/${group.id}`);
  };

  return (
    <div className="page dashboard-page">
      <section className="page-heading">
        <div>
          <p className="eyebrow">Dashboard</p>
          <h1>Your groups</h1>
          <p className="page-subtitle">
            Track shared expenses and see who owes whom at a glance.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setCreateOpen(true)}
          disabled={loading || users.length < 2}
        >
          <IconPlus size={18} /> New group
        </button>
      </section>

      {error && (
        <div className="banner banner-error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadData}>
            <IconRefresh size={16} /> Try again
          </button>
        </div>
      )}

      {loading ? (
        <p className="state-text">Loading your groups…</p>
      ) : (
        !error && (
          <>
            <section className="stats-grid" aria-label="Summary">
              {stats.map((stat) => (
                <div key={stat.label} className="stat-card">
                  <span className={`stat-icon stat-icon-${stat.tone}`} aria-hidden="true">
                    {stat.icon}
                  </span>
                  <div>
                    <span className="stat-label">{stat.label}</span>
                    <strong className="stat-value">{stat.value}</strong>
                  </div>
                </div>
              ))}
            </section>

            <section aria-labelledby="groups-heading">
              <div className="section-heading">
                <h2 id="groups-heading">Groups</h2>
                <span className="count-pill">{groups.length}</span>
              </div>

              {groups.length === 0 ? (
                <div className="state-card">
                  <h3>No groups yet</h3>
                  <p>Create your first group to start splitting expenses with friends.</p>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => setCreateOpen(true)}
                    disabled={users.length < 2}
                  >
                    <IconPlus size={18} /> Create your first group
                  </button>
                </div>
              ) : (
                <div className="group-grid">
                  {groups.map((group) => (
                    <GroupCard key={group.id} group={group} />
                  ))}
                </div>
              )}
            </section>
          </>
        )
      )}

      {isCreateOpen && (
        <CreateGroupModal
          users={users}
          onClose={() => setCreateOpen(false)}
          onCreated={handleCreated}
        />
      )}
    </div>
  );
}
