import { NavLink, Outlet } from 'react-router-dom';
import { IconBudget, IconOverview, IconTransactions, LogoMark } from './Icons.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', icon: IconOverview, end: true },
  { to: '/transactions', label: 'Transactions', icon: IconTransactions },
  { to: '/budgets', label: 'Budgets', icon: IconBudget },
];

function navClass({ isActive }) {
  return `topnav-link${isActive ? ' is-active' : ''}`;
}

export default function AppShell() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className="topbar">
        <div className="topbar-inner">
          <NavLink to="/" className="topbar-brand" aria-label="Paisa home">
            <LogoMark size={34} />
            <span className="brand-wordmark">Paisa</span>
          </NavLink>

          <nav className="topnav" aria-label="Primary">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={navClass}>
                <Icon size={16} />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <span className="topbar-badge" title="Data stays in a local SQLite file on this computer">
            <span className="topbar-badge-dot" aria-hidden="true" />
            Local-first
          </span>
        </div>
      </header>

      <main id="main-content" className="app-main" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  );
}
