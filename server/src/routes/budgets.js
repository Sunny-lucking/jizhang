import { Router } from 'express';
import { asyncRoute } from '../lib/http-error.js';
import { query } from '../mysql.js';
import { beijingNow, currentMonth, daysInMonth, monthRange, todayYmd } from '../lib/date.js';
import { fail, requireAmountCents, requireMonth } from '../lib/validate.js';
import { requireLogin } from '../lib/auth.js';

export const budgetsApi = Router();
// 本组接口全部需要登录（未登录返回 401）
budgetsApi.use('/budgets', requireLogin);

/** percent = ceil(spent / budget × 100)，budget > 0 */
function percentOf(spentCents, budgetCents) {
  return Math.ceil((spentCents / budgetCents) * 100);
}

async function spentByCategory(userId, from, to) {
  const rows = await query(
    `SELECT category_id, SUM(amount_cents) AS spent, COUNT(*) AS n
       FROM bk_transactions
      WHERE user_id = ? AND kind = 'expense' AND occurred_on BETWEEN ? AND ?
      GROUP BY category_id`,
    [userId, from, to],
  );
  const map = new Map();
  let total = 0;
  for (const r of rows) {
    const spent = Number(r.spent || 0);
    map.set(Number(r.category_id), { spentCents: spent, count: Number(r.n || 0) });
    total += spent;
  }
  return { map, total };
}

/**
 * GET /budgets?month=YYYY-MM
 * 返回 { month, isCurrentMonth, spentCents, total, items }
 * total: { budgetCents, spentCents, remainingCents, percent, dailyAvailableCents } | null
 */
budgetsApi.get(
  '/budgets',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const month = requireMonth(req.query.month, currentMonth());
    const { start, end } = monthRange(month);
    const { map: spentMap, total: spentTotal } = await spentByCategory(userId, start, end);

    const rows = await query(
      `SELECT b.*, c.name AS category_name, c.icon AS category_icon, c.sort AS category_sort
         FROM bk_budgets b
         LEFT JOIN bk_categories c ON c.id = b.category_id AND c.user_id = b.user_id
        WHERE b.user_id = ? AND b.month = ?
        ORDER BY (b.category_id = 0) DESC, c.archived ASC, c.sort ASC, b.id ASC`,
      [userId, month],
    );

    const today = todayYmd();
    const isCurrentMonth = month === today.slice(0, 7);
    let remainingDays = 0;
    if (isCurrentMonth) {
      remainingDays = daysInMonth(month) - Number(today.slice(8, 10)) + 1;
    }

    let total = null;
    const items = [];
    for (const r of rows) {
      const budgetCents = Number(r.amount_cents);
      if (Number(r.category_id) === 0) {
        const remainingCents = budgetCents - spentTotal;
        total = {
          budgetCents,
          spentCents: spentTotal,
          remainingCents,
          percent: percentOf(spentTotal, budgetCents),
          // 日均可用：仅当月且未超支时给出（剩余天数含今天）
          dailyAvailableCents:
            isCurrentMonth && remainingCents >= 0 && remainingDays > 0 ? Math.floor(remainingCents / remainingDays) : null,
        };
      } else {
        const spentCents = spentMap.get(Number(r.category_id))?.spentCents || 0;
        const remainingCents = budgetCents - spentCents;
        items.push({
          categoryId: Number(r.category_id),
          category: {
            id: Number(r.category_id),
            name: r.category_name || '已删除的分类',
            icon: r.category_icon || '',
          },
          budgetCents,
          spentCents,
          remainingCents,
          percent: percentOf(spentCents, budgetCents),
          over: remainingCents < 0,
        });
      }
    }

    res.json({ month, isCurrentMonth, spentCents: spentTotal, total, items });
  }),
);

/** PUT /budgets { month, categoryId?, amountCents }：categoryId 省略或 0 = 总预算；有则更新无则新增 */
budgetsApi.put(
  '/budgets',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const b = req.body || {};
    const month = requireMonth(b.month, null);
    const categoryId = b.categoryId === undefined || b.categoryId === null ? 0 : Number(b.categoryId);
    if (!Number.isInteger(categoryId) || categoryId < 0) fail(400, '分类不合法', 'INVALID_CATEGORY');
    const amountCents = requireAmountCents(b.amountCents);

    if (categoryId > 0) {
      const cats = await query('SELECT id, kind FROM bk_categories WHERE id = ? AND user_id = ?', [categoryId, userId]);
      if (!cats.length) fail(400, '分类不存在', 'INVALID_CATEGORY');
      if (cats[0].kind !== 'expense') fail(400, '只能给支出分类设置预算', 'INVALID_CATEGORY');
    }

    const now = beijingNow();
    await query(
      `INSERT INTO bk_budgets (user_id, month, category_id, amount_cents, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE amount_cents = VALUES(amount_cents), updated_at = VALUES(updated_at)`,
      [userId, month, categoryId, amountCents, now, now],
    );
    res.json({ budget: { month, categoryId, amountCents } });
  }),
);

/** DELETE /budgets?month=&categoryId=：categoryId 省略 = 0（总预算） */
budgetsApi.delete(
  '/budgets',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const month = requireMonth(req.query.month, null);
    const categoryId = req.query.categoryId === undefined || req.query.categoryId === '' ? 0 : Number(req.query.categoryId);
    if (!Number.isInteger(categoryId) || categoryId < 0) fail(400, '分类不合法', 'INVALID_CATEGORY');
    await query('DELETE FROM bk_budgets WHERE user_id = ? AND month = ? AND category_id = ?', [userId, month, categoryId]);
    res.json({ ok: true });
  }),
);

/** POST /budgets/copy { fromMonth, toMonth }：只补目标月缺失的项，不覆盖已有预算 */
budgetsApi.post(
  '/budgets/copy',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const fromMonth = requireMonth(req.body?.fromMonth, null);
    const toMonth = requireMonth(req.body?.toMonth, null);
    if (fromMonth === toMonth) fail(400, '来源月份与目标月份相同', 'INVALID_RANGE');
    const now = beijingNow();
    const r = await query(
      `INSERT INTO bk_budgets (user_id, month, category_id, amount_cents, created_at, updated_at)
       SELECT b.user_id, ?, b.category_id, b.amount_cents, ?, ?
         FROM bk_budgets b
        WHERE b.user_id = ? AND b.month = ?
          AND NOT EXISTS (
            SELECT 1 FROM bk_budgets x
             WHERE x.user_id = b.user_id AND x.month = ? AND x.category_id = b.category_id
          )`,
      [toMonth, now, now, userId, fromMonth, toMonth],
    );
    res.json({ copied: Number(r.affectedRows || 0) });
  }),
);
