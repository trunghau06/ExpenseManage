const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');

// Lấy mục tiêu tiết kiệm hiện tại của người dùng.
exports.getSavingsGoal = async (req, res) => {
  try {
    const userId = req.user.userId;

    const goal = await prisma.savingsGoal.findFirst({
      where: { user_id: userId },
      orderBy: { created_at: 'desc' },
    });

    return res.status(200).json(goal || null);
  } catch (error) {
    console.error('Lỗi getSavingsGoal:', error);
    return res.status(500).json({ message: 'Lỗi server khi lấy mục tiêu tiết kiệm!' });
  }
};

// Tạo mới hoặc cập nhật tên và số tiền mục tiêu.
exports.upsertSavingsGoal = async (req, res) => {
  try {
    const userId = req.user.userId;
    const { title, targetAmount } = req.body;
    const target = Number(targetAmount);

    if (!title?.trim() || !Number.isFinite(target) || target <= 0) {
      return res.status(400).json({ message: 'Vui lòng nhập tên mục tiêu và số tiền hợp lệ!' });
    }

    const existingGoal = await prisma.savingsGoal.findFirst({
      where: { user_id: userId },
    });

    const data = {
      title: title.trim(),
      target_amount: target,
    };

    const goal = existingGoal
      ? await prisma.savingsGoal.update({
          where: { id: existingGoal.id },
          data,
        })
      : await prisma.savingsGoal.create({
          data: {
            user_id: userId,
            ...data,
          },
        });

    return res.status(200).json({
      message: 'Lưu mục tiêu tiết kiệm thành công!',
      goal,
    });
  } catch (error) {
    console.error('Lỗi upsertSavingsGoal:', error);
    return res.status(500).json({ message: 'Lỗi server khi lưu mục tiêu tiết kiệm!' });
  }
};

const savingsGoalOrder = [
  { priority: { sort: 'asc', nulls: 'last' } },
  { created_at: 'asc' },
  { id: 'asc' },
];

exports.listSavingsGoals = async (req, res) => {
  try {
    const goals = await prisma.savingsGoal.findMany({
      where: { user_id: req.user.userId },
      orderBy: savingsGoalOrder,
    });
    return res.json(goals);
  } catch (error) {
    console.error('Lỗi tải danh sách mục tiêu:', error);
    return res.status(500).json({ message: 'Không thể tải mục tiêu tiết kiệm.' });
  }
};

exports.saveSavingsGoal = async (req, res) => {
  const { title, targetAmount } = req.body ?? {};
  const name = typeof title === 'string' ? title.trim() : '';
  if (!name || name.length > 120 || !Number.isSafeInteger(targetAmount) ||
      targetAmount < 1 || targetAmount > 9_999_999_999) {
    return res.status(400).json({ message: 'Nhập tên mục tiêu và số tiền từ 1 đến 9.999.999.999 đ.' });
  }

  const userId = req.user.userId;
  const data = { title: name, target_amount: targetAmount };

  try {
    if (!req.params.id) {
      const goal = await prisma.savingsGoal.create({ data: { ...data, user_id: userId } });
      return res.status(201).json(goal);
    }
    const result = await prisma.savingsGoal.updateMany({
      where: { id: req.params.id, user_id: userId },
      data,
    });
    if (!result.count) return res.status(404).json({ message: 'Không tìm thấy mục tiêu.' });
    return res.sendStatus(204);
  } catch (error) {
    console.error('Lỗi lưu mục tiêu tiết kiệm:', error);
    return res.status(500).json({ message: 'Không thể lưu mục tiêu tiết kiệm.' });
  }
};


exports.moveSavingsGoal = async (req, res) => {
  const { direction, position } = req.body ?? {};
  if (!Number.isSafeInteger(position) && direction !== 'up' && direction !== 'down') {
    return res.status(400).json({ message: 'Thứ tự ưu tiên không hợp lệ.' });
  }

  try {
    const goals = await prisma.$transaction(async (tx) => {
      const items = await tx.savingsGoal.findMany({
        where: { user_id: req.user.userId },
        orderBy: savingsGoalOrder,
      });
      const index = items.findIndex((goal) => goal.id === req.params.id);
      if (index < 0) return null;

      const next = Number.isSafeInteger(position) ? position - 1 : index + (direction === 'up' ? -1 : 1);
      if (next < 0 || next >= items.length || next === index) return items;

      const [goal] = items.splice(index, 1);
      items.splice(next, 0, goal);
      return Promise.all(items.map((goal, position) => {
        const priority = position + 1;
        return goal.priority === priority
          ? goal
          : tx.savingsGoal.update({ where: { id: goal.id }, data: { priority } });
      }));
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

    if (!goals) return res.status(404).json({ message: 'Không tìm thấy mục tiêu.' });
    return res.json(goals);
  } catch (error) {
    if (error.code === 'P2034') {
      return res.status(409).json({ message: 'Danh sách vừa thay đổi. Hãy tải lại và thử lại.' });
    }
    console.error('Lỗi đổi ưu tiên mục tiêu:', error);
    return res.status(500).json({ message: 'Không thể đổi thứ tự ưu tiên.' });
  }
};


exports.deleteSavingsGoal = async (req, res) => {
  try {
    const result = await prisma.savingsGoal.deleteMany({
      where: { id: req.params.id, user_id: req.user.userId },
    });
    if (!result.count) return res.status(404).json({ message: 'Không tìm thấy mục tiêu.' });
    return res.sendStatus(204);
  } catch (error) {
    console.error('Lỗi xóa mục tiêu:', error);
    return res.status(500).json({ message: 'Không thể xóa mục tiêu tiết kiệm.' });
  }
};
