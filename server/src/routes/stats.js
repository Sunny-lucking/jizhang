import { Router } from 'express';
import { asyncRoute } from '../lib/http-error.js';
import { query } from '../mysql.js';
import { addMonths, currentMonth, eachDay, monthRange } from '../lib/date.js';
import { fail, requireMonth } from '../lib/validate.js';
import { requireLogin } from '../lib/auth.js';

export const statsApi = Router();
// 本组接口全部需要登录（未登录返回 401）
statsApi.use('/stats', requireLogin);

async function kpiOf(userId, from, to) {
  const rows = await query(
    `SELECT COALESCE(SUM(CASE WHEN kind = 'expense' THEN amount_cents ELSE 0 END), 0) AS expense_cents,
            COALESCE(SUM(CASE WHEN kind = 'income' THEN amount_cents ELSE 0 END), 0) AS income_cents
       FROM bk_transactions
      WHERE user_id = ? AND occurred_on BETWEEN ? AND ?`,
    [userId, from, to],
  );
  const expenseCents = Number(rows[0]?.expense_cents || 0);
  const incomeCents = Number(rows[0]?.income_cents || 0);
  return { expenseCents, incomeCents, netCents: incomeCents - expenseCents };
}

/**
 * GET /stats?period=month|year&month=YYYY-MM
 * 返回 { period, anchorMonth, range:{from,to}, kpi:{当前, prev*}, series:[{key,label,expenseCents,incomeCents}], byCategory:{expense:[],income:[]} }
 */
statsApi.get(
  '/stats',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const period = req.query.period === 'year' ? 'year' : req.query.period === 'month' || !req.query.period ? 'month' : null;
    if (!period) fail(400, 'period 只能是 month 或 year', 'INVALID_PERIOD');
    const anchorMonth = requireMonth(req.query.month, currentMonth());

    let from;
    let to;
    let prevFrom;
    let prevTo;
    let series; // [{ key, label }]

    if (period === 'month') {
      const cur = monthRange(anchorMonth);
      const prev = monthRange(addMonths(anchorMonth, -1));
      from = cur.start;
      to = cur.end;
      prevFrom = prev.start;
      prevTo = prev.end;
      series = eachDay(anchorMonth).map((d) => ({ key: d, label: `${Number(d.slice(8, 10))}日` }));
    } else {
      const year = Number(anchorMonth.slice(0, 4));
      from = `${year}-01-01`;
      to = `${year}-12-31`;
      prevFrom = `${year - 1}-01-01`;
      prevTo = `${year - 1}-12-31`;
      series = Array.from({ length: 12 }, (_, i) => {
        const m = String(i + 1).padStart(2, '0');
        return { key: `${year}-${m}`, label: `${i + 1}月` };
      });
    }

    const [curKpi, prevKpi] = await Promise.all([kpiOf(userId, from, to), kpiOf(userId, prevFrom, prevTo)]);

    // 趋势序列
    const expByKey = new Map();
    const incByKey = new Map();
    if (period === 'month') {
      const rows = await query(
        `SELECT occurred_on AS d, kind, SUM(amount_cents) AS s
           FROM bk_transactions WHERE user_id = ? AND occurred_on BETWEEN ? AND ? GROUP BY occurred_on, kind`,
        [userId, from, to],
      );
      for (const r of rows) {
        const key = String(r.d).slice(0, 10);
        if (r.kind === 'expense') expByKey.set(key, Number(r.s || 0));
        else incByKey.set(key, Number(r.s || 0));
      }
    } else {
      const rows = await query(
        `SELECT DATE_FORMAT(occurred_on, '%Y-%m') AS ym, kind, SUM(amount_cents) AS s
           FROM bk_transactions WHERE user_id = ? AND occurred_on BETWEEN ? AND ? GROUP BY ym, kind`,
        [userId, from, to],
      );
      for (const r of rows) {
        if (r.kind === 'expense') expByKey.set(r.ym, Number(r.s || 0));
        else incByKey.set(r.ym, Number(r.s || 0));
      }
    }
    const seriesOut = series.map((s) => ({
      key: s.key,
      label: s.label,
      expenseCents: expByKey.get(s.key) || 0,
      incomeCents: incByKey.get(s.key) || 0,
    }));

    // 分类占比
    const catRows = await query(
      `SELECT t.kind, t.category_id, c.name, c.icon, SUM(t.amount_cents) AS amount, COUNT(*) AS n
         FROM bk_transactions t
         JOIN bk_categories c ON c.id = t.category_id
        WHERE t.user_id = ? AND t.occurred_on BETWEEN ? AND ?
        GROUP BY t.kind, t.category_id, c.name, c.icon
        ORDER BY amount DESC`,
      [userId, from, to],
    );
    const byCategory = { expense: [], income: [] };
    for (const r of catRows) {
      const kind = r.kind === 'income' ? 'income' : 'expense';
      const total = kind === 'expense' ? curKpi.expenseCents : curKpi.incomeCents;
      const amountCents = Number(r.amount || 0);
      byCategory[kind].push({
        categoryId: Number(r.category_id),
        name: r.name || '',
        icon: r.icon || '',
        amountCents,
        count: Number(r.n || 0),
        percent: total > 0 ? Math.round((amountCents / total) * 1000) / 10 : 0,
      });
    }

    res.json({
      period,
      anchorMonth,
      range: { from, to },
      kpi: {
        ...curKpi,
        prevExpenseCents: prevKpi.expenseCents,
        prevIncomeCents: prevKpi.incomeCents,
        prevNetCents: prevKpi.netCents,
      },
      series: seriesOut,
      byCategory,
    });
  }),
);
