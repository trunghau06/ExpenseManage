import { useCallback, useEffect, useRef, useState } from 'react';
import axiosClient from '../../api/axiosClient';
import Sidebar from '../../components/layout/Sidebar/Sidebar';
import Breadcrumb from '../../components/ui/Breadcrumb/Breadcrumb';
import Header from '../../components/layout/Header/Header';
import AddTransactionModal from '../../components/common/AddModal/AddTransactionModal';
import DeleteConfirmModal from '../../components/common/DeleteConfirmModal/DeleteConfirmModal';
import SavingsGoalModal from '../../components/common/SavingsGoalModal/SavingsGoalModal';
import SavingsGoalCard from '../../components/common/DashBoard/SavingsGoalCard/SavingsGoalCard';
import '../Balance/Balance.css';
import '../PurchasePlans/PurchasePlans.css';

export default function SavingsGoals() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [transactionOpen, setTransactionOpen] = useState(false);
  const [editing, setEditing] = useState(undefined);
  const [goals, setGoals] = useState(null);
  const [balance, setBalance] = useState(0);
  const [error, setError] = useState('');
  const [moving, setMoving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const pendingMove = useRef(false);

  const load = useCallback(async () => {
    setError('');
    try {
      const [goalResponse, balanceResponse] = await Promise.all([
        axiosClient.get('/savings-goals/items'),
        axiosClient.get('/balance'),
      ]);
      setGoals(goalResponse.data);
      setBalance(Math.max(0, Number(balanceResponse.data.currentBalance)));
    } catch {
      setError('Không thể tải mục tiêu tiết kiệm.');
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const changeGoals = async (action) => {
    if (pendingMove.current) return;
    pendingMove.current = true;
    setMoving(true);
    setError('');
    try {
      await action();
    } catch (err) {
      setError(err.response?.data?.message || 'Không thể cập nhật mục tiêu.');
    } finally {
      pendingMove.current = false;
      setMoving(false);
    }
  };

  const moveGoal = (id, position) => changeGoals(async () => {
    const { data } = await axiosClient.patch('/savings-goals/items/' + id + '/priority', { position });
    setGoals(data);
  });

  const deleteGoal = () => changeGoals(async () => {
    const { id } = deleting;
    setDeleting(null);
    await axiosClient.delete('/savings-goals/items/' + id);
    setGoals((items) => items.filter((item) => item.id !== id));
  });

  let available = balance;

  return (
    <div className="balance-layout">
      {menuOpen && <div className="sidebar-overlay" onClick={() => setMenuOpen(false)} />}
      <Sidebar isOpen={menuOpen} onClose={() => setMenuOpen(false)} onOpenCreateModal={() => setTransactionOpen(true)} />
      <div className="balance-main">
        <Header isOpen={menuOpen} onToggleMenu={() => setMenuOpen(!menuOpen)} />
        <main className="balance-body purchase-plans">
          <Breadcrumb items={[{ label: "TỔNG QUAN", path: "/" }, { label: "MỤC TIÊU TIẾT KIỆM" }]} />
          <div className="purchase-plans__heading">
            <div>
              <h1>Mục tiêu tiết kiệm</h1>
              <p className="purchase-plans__subtitle">Theo dõi tiến độ tích lũy và sắp xếp mục tiêu theo thứ tự ưu tiên.</p>
            </div>
            <button className="goal-btn-primary" type="button" onClick={() => setEditing(null)}>
              <i className="fa-solid fa-plus" aria-hidden="true"></i> Thêm mục tiêu
            </button>
          </div>
          {error && <p className="purchase-plans__error" role="alert">{error}</p>}
          {goals === null && !error && <p>Đang tải mục tiêu…</p>}
          {goals?.length === 0 && <div className="balance-empty"><p>Chưa có mục tiêu tiết kiệm</p></div>}
          <div className="purchase-plans__grid">
            {goals?.map((goal, index) => {
              const saved = Math.min(available, Number(goal.target_amount));
              available -= saved;
              return (
                <SavingsGoalCard
                  key={goal.id}
                  data={goal}
                  accumulatedBalance={saved}
                  priority={index + 1}
                  onOpenModal={() => setEditing(goal)}
                  onPriorityChange={(position) => moveGoal(goal.id, position)}
                  priorityCount={goals.length}
                  busy={moving}
                  onDelete={() => setDeleting(goal)}
                />
              );
            })}
          </div>
        </main>
      </div>
      <AddTransactionModal isOpen={transactionOpen} onClose={() => setTransactionOpen(false)} onSuccess={load} />
      <DeleteConfirmModal isOpen={Boolean(deleting)} itemType="mục tiêu" itemTitle={deleting?.title}
        busy={moving} onClose={() => setDeleting(null)} onConfirm={deleteGoal} />
      <SavingsGoalModal isOpen={editing !== undefined} initialData={editing ?? null}
        onClose={() => setEditing(undefined)} onSuccess={load} />
    </div>
  );
}
