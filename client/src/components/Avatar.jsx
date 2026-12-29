import { initials } from '../utils/format.js';

export default function Avatar({ name, color, size = 'md' }) {
  return (
    <span
      className={`avatar avatar-${size}`}
      style={{ backgroundColor: color || '#64748b' }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
