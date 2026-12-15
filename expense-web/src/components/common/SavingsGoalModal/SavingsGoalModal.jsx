import { useEffect, useRef, useState } from 'react';
import axiosClient from '../../../api/axiosClient';
import './SavingsGoalModal.css';

export default function SavingsGoalModal({
  isOpen, onClose, onSuccess, initialData = null, purchasePlan = false, onSave,
}) {
  const [title, setTitle] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    setTitle(initialData?.title || '');
    setTargetAmount(initialData?.target_amount || '');
    setError('');
  }, [isOpen, initialData]);

  // Tạo hoặc cập nhật mục tiêu tiết kiệm.
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (pending.current) return;
    const amount = Number(targetAmount);
    if (!title.trim() || !Number.isSafeInteger(amount) || amount < 1 || amount > 9_999_999_999) {
      setError('Nhập tên và số tiền từ 1 đến 9.999.999.999 đ.');
      return;
    }

    pending.current = true;
    setSaving(true);
    setError('');
    try {
      const payload = { title: title.trim(), targetAmount: amount };
      if (onSave) {
        await onSave(payload);
      } else if (initialData?.id) {
        await axiosClient.put('/savings-goals/items/' + initialData.id, payload);
      } else {
        await axiosClient.post('/savings-goals/items', payload);
      }
      onClose();
      onSuccess?.();
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể lưu. Vui lòng thử lại.');
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  const close = () => { if (!pending.current) onClose(); };

  return (
    <div className="goal-modal-overlay" onClick={close}>
      <div className="goal-modal" role="dialog" aria-modal="true" aria-labelledby="goal-dialog-title" onClick={(e) => e.stopPropagation()}>
        <div className="goal-modal__header">
          <div>
            <h3 id="goal-dialog-title" className="goal-modal__title">{purchasePlan ? "Thêm kế hoạch" : initialData ? "Chỉnh sửa mục tiêu" : "Thêm mục tiêu"}</h3>

          </div>

          <button type="button" className="goal-modal__close" aria-label="Đóng" onClick={close} disabled={saving}>
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <form className="goal-modal__form" onSubmit={handleSubmit}>
          {error && <div className="goal-modal__alert" role="alert">{error}</div>}

          <div className="goal-form-group">
            <label htmlFor="goal-dialog-name" className="goal-form-label">{purchasePlan ? "Tên món" : "Tên mục tiêu"}</label>
            <input
              id="goal-dialog-name" type="text" required maxLength={120} disabled={saving} autoFocus
              className="goal-form-input"
              placeholder={purchasePlan ? "Ví dụ Bàn phím" : "Ví dụ Quỹ dự phòng"}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="goal-form-group">
            <label htmlFor="goal-dialog-amount" className="goal-form-label">{purchasePlan ? "Số tiền dự kiến (đ)" : "Số tiền mục tiêu (đ)"}</label>
            <input
              id="goal-dialog-amount" type="number" required max="9999999999" disabled={saving}
              min="1"
              className="goal-form-input"
              placeholder="Nhập số tiền"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
            />
          </div>

          <div className="goal-modal__actions">
            <button type="button" className="goal-btn-secondary" onClick={close} disabled={saving}>Hủy</button>
            <button type="submit" className="goal-btn-primary" disabled={saving}>{saving ? "Đang lưu…" : "Lưu"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
