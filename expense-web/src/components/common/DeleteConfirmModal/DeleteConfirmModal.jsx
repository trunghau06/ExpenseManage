import './DeleteConfirmModal.css';

export default function DeleteConfirmModal({ isOpen, onClose, onConfirm, itemTitle, itemType = "giao dịch", busy = false }) {
  if (!isOpen) return null;

  return (
    <div className="delete-modal-overlay" onClick={busy ? undefined : onClose}>
      <div className="delete-modal-card" role="dialog" aria-modal="true" aria-labelledby="delete-confirm-title" onClick={(e) => e.stopPropagation()}>
        <h3 id="delete-confirm-title" className="delete-modal-title">Xác nhận xóa {itemType}</h3>
        <p className="delete-modal-desc">
          Bạn có chắc chắn muốn xóa {itemType} <strong>"{itemTitle || 'này'}"</strong>? Thao tác này không thể hoàn tác.
        </p>

        <div className="delete-modal-actions">
          <button type="button" className="btn-modal-cancel" disabled={busy} onClick={busy ? undefined : onClose}>
            Hủy bỏ
          </button>
          <button type="button" className="btn-modal-delete" disabled={busy} onClick={onConfirm}>
            Xóa {itemType}
          </button>
        </div>
      </div>
    </div>
  );
}