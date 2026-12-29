import { Link } from 'react-router-dom';
import { LogoMark } from './Icons.jsx';

export default function Header() {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link to="/" className="brand" aria-label="SplitEase home">
          <LogoMark />
          <span className="brand-text">
            <span className="brand-name">SplitEase</span>
            <span className="brand-tagline">Shared expenses, settled simply</span>
          </span>
        </Link>
      </div>
    </header>
  );
}
