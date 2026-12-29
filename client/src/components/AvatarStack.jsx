import Avatar from './Avatar.jsx';

export default function AvatarStack({ members = [], max = 4, size = 'sm' }) {
  const visible = members.slice(0, max);
  const extra = members.length - visible.length;

  return (
    <div className="avatar-stack" role="img" aria-label={`${members.length} members`}>
      {visible.map((member) => (
        <Avatar key={member.id} name={member.name} color={member.avatarColor} size={size} />
      ))}
      {extra > 0 && <span className={`avatar avatar-${size} avatar-more`}>+{extra}</span>}
    </div>
  );
}
