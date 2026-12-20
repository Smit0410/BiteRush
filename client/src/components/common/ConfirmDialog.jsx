import Modal from './Modal';
import Button from './Button';

const ConfirmDialog = ({
  isOpen,
  onClose,
  onCancel,
  onConfirm,
  title = 'Confirm Action',
  message,
  confirmLabel,
  confirmText,
  cancelText,
  variant = 'danger',
  loading,
}) => {
  // Pages use two prop names for the same actions. Accept both.
  const handleClose = onClose || onCancel || (() => {});
  const confirmButtonText = confirmLabel || confirmText || 'Confirm';
  const cancelButtonText = cancelText || 'Cancel';

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title} size="sm">
      <p className="text-gray-600 mb-6 text-sm">{message}</p>
      <div className="flex justify-end gap-3">
        <Button variant="ghost" onClick={handleClose}>
          {cancelButtonText}
        </Button>
        <Button variant={variant} onClick={onConfirm} loading={loading}>
          {confirmButtonText}
        </Button>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;
