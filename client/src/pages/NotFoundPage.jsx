import { Link } from 'react-router-dom';
import { IconArrowLeft } from '../components/Icons.jsx';

export default function NotFoundPage() {
  return (
    <div className="page">
      <div className="state-card state-card-center">
        <p className="eyebrow">404</p>
        <h2>This page went Dutch</h2>
        <p>We couldn&apos;t find the page you were looking for. Let&apos;s get you back to your groups.</p>
        <Link to="/" className="btn btn-primary">
          <IconArrowLeft size={18} /> Back to dashboard
        </Link>
      </div>
    </div>
  );
}
