import { useState } from 'react';
import Modal from './Modal.jsx';
import { IconAlert } from './Icons.jsx';

/**
 * Small confirmation dialog for destructive actions. `onConfirm` may be async;
 * while it runs the buttons are disabled, and if it throws the error is shown
 * inside the dialog instead of closing it.
 */
export default function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  busyLabel = 'Working…',
  danger = false,
  onConfirm,
  onCancel,
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    setBusy(true);
    setError('');
    try {
      await onConfirm();
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
      setBusy(false);
    }
  };

  return (
    <Modal title={title} onClose={busy ? () => {} : onCancel} size="sm">
      <div className="confirm-body">
        <p className="confirm-message">{message}</p>
        {error && (
          <p className="form-error" role="alert">
            <IconAlert size={16} />
            <span>{error}</span>
          </p>
        )}
      </div>
      <div className="modal-foot">
        <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className={`btn ${danger ? 'btn-danger' : 'btn-primary'}`}
          onClick={handleConfirm}
          disabled={busy}
        >
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
