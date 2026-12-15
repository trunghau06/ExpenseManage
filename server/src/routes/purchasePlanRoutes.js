const express = require('express');
const { Prisma } = require('@prisma/client');
const prisma = require('../config/prisma');
const authenticateToken = require('../middlewares/authMiddleware');

const router = express.Router();
router.use(authenticateToken);

router.get('/', async (req, res) => {
  try {
    const plans = await prisma.purchasePlan.findMany({
      where: { user_id: req.user.userId },
      orderBy: { created_at: 'desc' },
    });
    return res.json(plans);
  } catch (error) {
    console.error('Lỗi tải kế hoạch mua sắm:', error);
    return res.status(500).json({ message: 'Không thể tải kế hoạch mua sắm.' });
  }
});

router.post('/', async (req, res) => {
  const { title, amount } = req.body ?? {};
  const name = typeof title === 'string' ? title.trim() : '';

  if (!name || name.length > 120 || !Number.isSafeInteger(amount) ||
      amount <= 0 || amount > 9_999_999_999) {
    return res.status(400).json({ message: 'Nhập tên món và số tiền dự kiến từ 1 đến 9.999.999.999 đ.' });
  }

  try {
    const plan = await prisma.purchasePlan.create({
      data: { user_id: req.user.userId, title: name, amount },
    });
    return res.status(201).json(plan);
  } catch (error) {
    console.error('Lỗi tạo kế hoạch mua sắm:', error);
    return res.status(500).json({ message: 'Không thể tạo kế hoạch mua sắm.' });
  }
});

router.post('/:id/complete', async (req, res) => {
  const userId = req.user.userId;
  const where = { id: req.params.id, user_id: userId };

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const result = await prisma.$transaction(async (tx) => {
        const plan = await tx.purchasePlan.findFirst({ where });
        if (!plan) return { status: 404, body: { message: 'Không tìm thấy kế hoạch.' } };
        if (plan.completed_at) return { status: 200, body: plan };

        const [totals, adjustments] = await Promise.all([
          tx.transaction.groupBy({ by: ['type'], where: { user_id: userId }, _sum: { amount: true } }),
          tx.balanceAdjustment.aggregate({ where: { user_id: userId }, _sum: { amount: true } }),
        ]);
        const balance = totals.reduce((total, entry) => {
          const amount = entry._sum.amount ?? 0;
          return entry.type === 'INCOME' ? total.plus(amount) : total.minus(amount);
        }, new Prisma.Decimal(adjustments._sum.amount ?? 0));

        if (balance.lessThan(plan.amount)) {
          return { status: 409, body: { code: 'INSUFFICIENT_BALANCE', message: 'Số dư không đủ để mua món này.' } };
        }

        const categoryData = { user_id: userId, name: 'Mua sắm', type: 'EXPENSE' };
        const category = await tx.category.findFirst({ where: categoryData }) ??
          await tx.category.create({ data: categoryData });
        const now = new Date();
        await tx.transaction.create({
          data: {
            user_id: userId,
            category_id: category.id,
            type: 'EXPENSE',
            amount: plan.amount,
            note: plan.title,
            transaction_date: now,
          },
        });

        const updated = await tx.purchasePlan.update({
          where: { id: plan.id },
          data: { completed_at: now },
        });
        return { status: 200, body: updated };
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

      return res.status(result.status).json(result.body);
    } catch (error) {
      if (error.code === 'P2034') continue;
      console.error('Lỗi hoàn tất kế hoạch mua sắm:', error);
      return res.status(500).json({ message: 'Không thể ghi nhận khoản mua.' });
    }
  }

  return res.status(409).json({ message: 'Số dư vừa thay đổi. Vui lòng thử lại.' });
});

router.delete('/:id', async (req, res) => {
  try {
    const result = await prisma.purchasePlan.deleteMany({
      where: { id: req.params.id, user_id: req.user.userId, completed_at: null },
    });
    if (!result.count) {
      return res.status(404).json({ message: 'Không tìm thấy kế hoạch chưa mua.' });
    }
    return res.sendStatus(204);
  } catch (error) {
    console.error('Lỗi xóa kế hoạch mua sắm:', error);
    return res.status(500).json({ message: 'Không thể xóa kế hoạch.' });
  }
});

module.exports = router;
