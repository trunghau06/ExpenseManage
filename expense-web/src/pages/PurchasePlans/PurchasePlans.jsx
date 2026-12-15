import { useEffect, useRef, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import Sidebar from '../../components/layout/Sidebar/Sidebar';
import Breadcrumb from '../../components/ui/Breadcrumb/Breadcrumb';
import Header from '../../components/layout/Header/Header';
import AddTransactionModal from '../../components/common/AddModal/AddTransactionModal';
import DeleteConfirmModal from '../../components/common/DeleteConfirmModal/DeleteConfirmModal';
import '../../components/common/Transactions/TransactionsTable/TransactionsTable.css';
import SavingsGoalModal from '../../components/common/SavingsGoalModal/SavingsGoalModal';
import '../Balance/Balance.css';
import './PurchasePlans.css';

const formatMoney = (amount) => Number(amount).toLocaleString('vi-VN') + ' đ';

const formatTime = (value) => new Date(value).toLocaleString('vi-VN', {
  dateStyle: 'short',
  timeStyle: 'short',
});

export default function PurchasePlans() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [transactionOpen, setTransactionOpen] = useState(false);
  const [plans, setPlans] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [warning, setWarning] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);

  useEffect(() => {
    let active = true;
    axiosClient.get('/purchase-plans').then(({ data }) => {
      if (active) setPlans(data);
    }).catch(() => {
      if (active) setError('Không thể tải kế hoạch. Hãy tải lại trang.');
    });
    return () => { active = false; };
  }, []);

  const run = async (action) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      const data = err.response?.data;
      if (data?.code === 'INSUFFICIENT_BALANCE') setWarning(data.message);
      else setError(data?.message || 'Không thể thực hiện. Vui lòng thử lại.');
    } finally {
      pending.current = false;
      setBusy(false);
    }
  };

  const add = async ({ title, targetAmount }) => {
    const { data } = await axiosClient.post('/purchase-plans', { title, amount: targetAmount });
    setPlans((items) => [data, ...(items ?? [])]);
    setError('');
  };

  const complete = (plan) => run(async () => {
    const { data } = await axiosClient.post('/purchase-plans/' + plan.id + '/complete');
    setPlans((items) => items.map((item) => item.id === data.id ? data : item));
  });

  const remove = () => run(async () => {
    const { id } = deleting;
    setDeleting(null);
    await axiosClient.delete('/purchase-plans/' + id);
    setPlans((items) => items.filter((item) => item.id !== id));
  });

  const waiting = plans?.filter((plan) => !plan.completed_at) ?? [];
  const plannedTotal = waiting.reduce((sum, plan) => sum + Number(plan.amount), 0);

  return (
    <div className="balance-layout">
      {menuOpen && <div className="sidebar-overlay" onClick={() => setMenuOpen(false)} />}
      <Sidebar isOpen={menuOpen} onClose={() => setMenuOpen(false)} onOpenCreateModal={() => setTransactionOpen(true)} />
      <div className="balance-main">
        <Header isOpen={menuOpen} onToggleMenu={() => setMenuOpen(!menuOpen)} />
        <main className="balance-body purchase-plans purchase-plans--shopping">
          <Breadcrumb items={[{ label: "TỔNG QUAN", path: "/" }, { label: "KẾ HOẠCH MUA SẮM" }]} />
          <div className="purchase-plans__heading">
            <div>
              <h1>Kế hoạch mua sắm</h1>
              <p className="purchase-plans__subtitle">Lên danh sách món muốn mua và ghi nhận chi tiêu khi đã mua.</p>
            </div>
            <button className="goal-btn-primary" type="button" disabled={busy || plans === null} onClick={() => setFormOpen(true)}>
              <i className="fa-solid fa-plus" aria-hidden="true"></i> Thêm kế hoạch
            </button>
          </div>
          {error && <p className="purchase-plans__error" role="alert">{error}</p>}
          {plans?.length === 0 && <div className="balance-empty"><i className="fa-solid fa-list-check balance-empty__icon" aria-hidden="true"></i><p>Chưa có kế hoạch mua sắm</p></div>}
          {plans === null && !error && <p>Đang tải kế hoạch…</p>}
          {plans?.length > 0 && (
            <p className="purchase-plans__summary">
              <strong>{waiting.length}</strong> chưa mua · <strong>{plans.length - waiting.length}</strong> đã mua
            </p>
          )}
          <ul className="purchase-plans__list">
            {plans?.map((plan) => (
              <li key={plan.id}>
                <div className="purchase-plans__card-header">
                  <input
                    className="purchase-plans__check"
                    type="checkbox"
                    aria-label={'Đánh dấu đã mua ' + plan.title}
                    checked={Boolean(plan.completed_at)}
                    disabled={busy || Boolean(plan.completed_at)}
                    onChange={() => complete(plan)}
                  />
                  <div className="purchase-plans__field">
                    <strong>{plan.title}</strong>
                    <span className={plan.completed_at ? 'purchase-plans__status is-done' : 'purchase-plans__status'}>
                      {plan.completed_at ? 'Đã mua' : 'Chưa mua'}
                    </span>
                  </div>
                  {!plan.completed_at && (
                    <button type="button" aria-label={'Xóa kế hoạch ' + plan.title}
                      className="btn-delete-tx" disabled={busy} onClick={() => setDeleting(plan)}>
                      <i className="fa-regular fa-trash-can" aria-hidden="true"></i>
                    </button>
                  )}
                </div>
                <div className="purchase-plans__dates">
                  <span>Ngày lập <time dateTime={plan.created_at}>{formatTime(plan.created_at)}</time></span>
                  {plan.completed_at && (
                    <span>Ngày mua <time dateTime={plan.completed_at}>{formatTime(plan.completed_at)}</time></span>
                  )}
                </div>
                <div className="purchase-plans__amount">
                  <span>{plan.completed_at ? 'Đã chi' : 'Chi phí dự kiến'}</span>
                  <strong>{formatMoney(plan.amount)}</strong>
                </div>
              </li>
            ))}
          </ul>
          {plans?.length > 0 && (
            <p className="purchase-plans__total">
              Tổng tiền dự kiến còn lại <strong>{formatMoney(plannedTotal)}</strong>
            </p>
          )}
        </main>
      </div>
      {transactionOpen && <AddTransactionModal isOpen onClose={() => setTransactionOpen(false)} />}
      <DeleteConfirmModal isOpen={Boolean(deleting)} itemType="kế hoạch" itemTitle={deleting?.title}
        onClose={() => setDeleting(null)} onConfirm={remove} />
      {warning && (
        <div className="delete-modal-overlay">
          <div className="delete-modal-card" role="alertdialog" aria-modal="true" aria-labelledby="purchase-warning-title" aria-describedby="purchase-warning-text">
            <div className="delete-modal-icon"><i className="fa-solid fa-wallet" aria-hidden="true"></i></div>
            <h3 id="purchase-warning-title" className="delete-modal-title">Số dư không đủ</h3>
            <p id="purchase-warning-text" className="delete-modal-desc">{warning}</p>
            <button type="button" className="goal-btn-primary" autoFocus onClick={() => setWarning(null)}>Đã hiểu</button>
          </div>
        </div>
      )}
      <SavingsGoalModal isOpen={formOpen} onClose={() => setFormOpen(false)} purchasePlan onSave={add} />
    </div>
  );
}
