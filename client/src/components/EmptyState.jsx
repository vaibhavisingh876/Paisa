export default function EmptyState({ icon: Icon, title, body, action, compact = false }) {
  return (
    <div className={`empty-state${compact ? ' is-compact' : ''}`}>
      {Icon && (
        <span className="empty-icon" aria-hidden="true">
          <Icon size={24} />
        </span>
      )}
      <p className="empty-title">{title}</p>
      {body && <p className="empty-body">{body}</p>}
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}
