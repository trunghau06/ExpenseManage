import './SavingsGoalCard.css';
import '../RecentTransactionsCard/RecentTransactionsCard.css';
import '../../Transactions/TransactionsTable/TransactionsTable.css';

export default function SavingsGoalCard({
  data = null,
  accumulatedBalance = 0,
  onOpenModal,
  onViewAll,
  priority,
  onPriorityChange,
  priorityCount,
  busy,
  onDelete,
}) {
  const targetAmount = Number(data?.target_amount || 0);
  const currentAmount = Math.min(targetAmount, Math.max(Number(accumulatedBalance || 0), 0));
  const hasData = Boolean(data && targetAmount > 0);
  const progress = targetAmount > 0
    ? Math.min(Math.floor((currentAmount / targetAmount) * 100), 100)
    : 0;

  return (
    <div className={`dashboard-card saving-goal-card${onViewAll ? " saving-goal-card--overview" : ""}`}>
      <div className="saving-goal__header">
        <div className="saving-goal__title">
          <i className="fa-regular fa-flag"></i>
          <h3>{hasData ? data.title : 'Mục tiêu tiết kiệm'}</h3>
        </div>

        {hasData ? (
          <div className="saving-goal__header-actions">
            {priority && (onPriorityChange ? (
              <select className="goal-priority goal-priority--select"
                aria-label={`Ưu tiên của ${data.title}`} value={priority}
                disabled={busy || priorityCount < 2}
                onChange={(event) => onPriorityChange(Number(event.target.value))}>
                {Array.from({ length: priorityCount }, (_, index) => index + 1).map((position) => (
                  <option key={position} value={position}>Ưu tiên {position}</option>
                ))}
              </select>
            ) : <span className="goal-priority">Ưu tiên {priority}</span>)}
            {!onViewAll && (
              <button type="button" className="saving-goal__edit-btn" onClick={onOpenModal} aria-label="Chỉnh sửa mục tiêu">
                <i className="fa-solid fa-pen" aria-hidden="true"></i>
              </button>
            )}
            <span className="saving-goal__percent">{progress}%</span>
          </div>
        ) : (
          <button type="button" className="saving-goal__header-btn" onClick={onOpenModal}>
            <i className="fa-solid fa-plus"></i>
            <span>Thiết lập</span>
          </button>
        )}
      </div>

      {hasData ? (
        <>
          <div className="saving-goal__progress-bar">
            <div className="saving-goal__progress-fill" style={{ width: `${progress}%` }}></div>
          </div>

          <div className="saving-goal__footer">
            <span className="saving-goal__present">
              Đã tích lũy: {currentAmount.toLocaleString('vi-VN')} đ
            </span>
            <span className="saving-goal__future">
              Mục tiêu: {targetAmount.toLocaleString('vi-VN')} đ
            </span>
          </div>
        </>
      ) : (
        <div className="saving-goal__empty">
          <div className="saving-goal__empty-icon">
            <i className="fa-solid fa-bullseye"></i>
          </div>
          <p className="saving-goal__empty-text">Chưa có mục tiêu tiết kiệm</p>
          <span className="saving-goal__empty-sub">Chưa có dữ liệu</span>
          <button type="button" className="saving-goal__empty-btn" onClick={onOpenModal}>
            <i className="fa-solid fa-plus"></i>
            Tạo mục tiêu ngay
          </button>
        </div>
      )}
      {onViewAll && (
        <div className="saving-goal__bottom">
          <button type="button" className="dashboard-card__heading--viewAll" onClick={onViewAll}>
            <span>Xem tất cả</span>
            <i className="fa-solid fa-arrow-right" aria-hidden="true"></i>
          </button>
        </div>
      )}
      {onDelete && (
        <div className="saving-goal__bottom">
          <button type="button" className="btn-delete-tx" aria-label={`Xóa mục tiêu ${data.title}`} disabled={busy} onClick={onDelete}>
            <i className="fa-regular fa-trash-can" aria-hidden="true"></i>
          </button>
        </div>
      )}
    </div>
  );
}
