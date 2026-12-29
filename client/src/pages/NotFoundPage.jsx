import { Link } from 'react-router-dom';
import { IconArrowRight } from '../components/Icons.jsx';

export default function NotFoundPage() {
  return (
    <div className="stage-page">
      <section className="stage-band stage-band-compact">
        <div className="stage-inner">
          <div className="stage-title-group">
            <p className="stage-kicker">404</p>
            <h1 className="stage-title">Page not found</h1>
          </div>
        </div>
      </section>
      <div className="sheet-surface">
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-inner">
          <section className="sheet-panel not-found-panel">
            <h2 className="panel-title">This page doesn&apos;t exist</h2>
            <p className="panel-sub">
              The link may be old, or the page may have moved. Your transactions are safe.
            </p>
            <Link to="/" className="btn btn-coral">
              Back to overview <IconArrowRight size={16} />
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
