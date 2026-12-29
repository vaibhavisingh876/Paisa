import { useState } from 'react';
import Modal from './Modal.jsx';
import Avatar from './Avatar.jsx';
import { api } from '../api.js';

export default function CreateGroupModal({ users, onClose, onCreated }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleMember = (userId) => {
    setSelectedIds((previous) =>
      previous.includes(userId) ? previous.filter((id) => id !== userId) : [...previous, userId],
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const nextErrors = {};
    const trimmedName = name.trim();
    if (!trimmedName) nextErrors.name = 'Give your group a name.';
    if (selectedIds.length < 2) nextErrors.members = 'Pick at least two members to split with.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const group = await api.createGroup({
        name: trimmedName,
        description: description.trim(),
        memberIds: selectedIds,
      });
      onCreated(group);
    } catch (error) {
      setSubmitError(error.message || 'Could not create the group. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Create a new group"
      subtitle="Name your group and pick the people who share expenses in it."
      onClose={onClose}
    >
      <form className="form" onSubmit={handleSubmit} noValidate>
        {submitError && (
          <p className="form-banner-error" role="alert">
            {submitError}
          </p>
        )}

        <div className="field">
          <label htmlFor="group-name">Group name</label>
          <input
            id="group-name"
            type="text"
            placeholder="e.g. Goa Trip 2026"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={80}
            autoFocus
          />
          {errors.name && <p className="field-error">{errors.name}</p>}
        </div>

        <div className="field">
          <label htmlFor="group-description">
            Description <span className="optional">(optional)</span>
          </label>
          <input
            id="group-description"
            type="text"
            placeholder="What is this group saving up for?"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            maxLength={240}
          />
        </div>

        <fieldset className="field member-fieldset">
          <legend>
            Members <span className="optional">({selectedIds.length} selected)</span>
          </legend>
          <div className="member-grid">
            {users.map((user) => {
              const checked = selectedIds.includes(user.id);
              return (
                <label key={user.id} className={`member-chip ${checked ? 'is-selected' : ''}`}>
                  <input type="checkbox" checked={checked} onChange={() => toggleMember(user.id)} />
                  <Avatar name={user.name} color={user.avatarColor} size="sm" />
                  <span className="member-chip-name">{user.name}</span>
                </label>
              );
            })}
          </div>
          {errors.members && <p className="field-error">{errors.members}</p>}
        </fieldset>

        <div className="modal-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create group'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
