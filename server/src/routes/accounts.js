import { Router } from 'express';
import { asyncRoute, HttpError } from '../lib/http-error.js';
import { query } from '../mysql.js';
import { beijingNow } from '../lib/date.js';
import { ACCOUNT_TYPES, fail, requirePositiveId, requireSignedCents, requireText, toBool } from '../lib/validate.js';
import { accountView } from '../lib/serialize.js';
import { nextSort } from '../lib/seed.js';
import { requireLogin } from '../lib/auth.js';

export const accountsApi = Router();
// 本组接口全部需要登录（未登录返回 401）
accountsApi.use('/accounts', requireLogin);

/** 账户列表 + 实时余额：余额 = 初始余额 + 收入合计 − 支出合计（服务端聚合） */
export async function loadAccounts(userId) {
  const rows = await query(
    `SELECT a.*,
            a.initial_balance_cents + COALESCE(SUM(CASE t.kind WHEN 'income' THEN t.amount_cents ELSE -t.amount_cents END), 0) AS balance_cents
       FROM bk_accounts a
       LEFT JOIN bk_transactions t ON t.account_id = a.id AND t.user_id = a.user_id
      WHERE a.user_id = ?
      GROUP BY a.id
      ORDER BY a.archived ASC, a.sort ASC, a.id ASC`,
    [userId],
  );
  return rows.map(accountView);
}

async function loadAccount(userId, id) {
  const all = await loadAccounts(userId);
  return all.find((a) => a.id === id) || null;
}

async function nameTaken(userId, name, excludeId = 0) {
  const rows = await query('SELECT id FROM bk_accounts WHERE user_id = ? AND name = ? AND id <> ? LIMIT 1', [
    userId,
    name,
    excludeId,
  ]);
  return rows.length > 0;
}

accountsApi.get(
  '/accounts',
  asyncRoute(async (req, res) => {
    res.json({ accounts: await loadAccounts(req.user.id) });
  }),
);

accountsApi.post(
  '/accounts',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const name = requireText(req.body?.name, { label: '账户名', min: 1, max: 20 });
    const type = ACCOUNT_TYPES.includes(req.body?.type) ? req.body.type : 'cash';
    const initialBalanceCents = requireSignedCents(req.body?.initialBalanceCents ?? 0, '初始余额');
    if (await nameTaken(userId, name)) fail(409, '已有同名账户', 'DUPLICATE');
    const now = beijingNow();
    const sort = await nextSort('bk_accounts', userId);
    const r = await query(
      'INSERT INTO bk_accounts (user_id, name, type, initial_balance_cents, sort, archived, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)',
      [userId, name, type, initialBalanceCents, sort, now, now],
    );
    res.status(201).json({ account: await loadAccount(userId, Number(r.insertId)) });
  }),
);

accountsApi.put(
  '/accounts/:id',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const id = requirePositiveId(req.params.id, '账户');
    const rows = await query('SELECT * FROM bk_accounts WHERE id = ? AND user_id = ?', [id, userId]);
    const row = rows[0];
    if (!row) throw new HttpError(404, '账户不存在', 'NOT_FOUND');

    const name =
      req.body?.name !== undefined ? requireText(req.body.name, { label: '账户名', min: 1, max: 20 }) : row.name;
    const type = req.body?.type !== undefined ? (ACCOUNT_TYPES.includes(req.body.type) ? req.body.type : fail(400, '账户类型不合法', 'INVALID_TYPE')) : row.type;
    const initialBalanceCents =
      req.body?.initialBalanceCents !== undefined ? requireSignedCents(req.body.initialBalanceCents, '初始余额') : Number(row.initial_balance_cents);
    const archived = req.body?.archived !== undefined ? toBool(req.body.archived) : Boolean(Number(row.archived));

    if (name !== row.name && (await nameTaken(userId, name, id))) fail(409, '已有同名账户', 'DUPLICATE');

    await query(
      'UPDATE bk_accounts SET name = ?, type = ?, initial_balance_cents = ?, archived = ?, updated_at = ? WHERE id = ? AND user_id = ?',
      [name, type, initialBalanceCents, archived ? 1 : 0, beijingNow(), id, userId],
    );
    res.json({ account: await loadAccount(userId, id) });
  }),
);

accountsApi.delete(
  '/accounts/:id',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const id = requirePositiveId(req.params.id, '账户');
    const rows = await query('SELECT * FROM bk_accounts WHERE id = ? AND user_id = ?', [id, userId]);
    const row = rows[0];
    if (!row) throw new HttpError(404, '账户不存在', 'NOT_FOUND');

    const used = await query('SELECT COUNT(*) AS n FROM bk_transactions WHERE user_id = ? AND account_id = ?', [userId, id]);
    if (Number(used[0]?.n || 0) > 0) throw new HttpError(409, '该账户下还有流水，只能归档', 'IN_USE');

    if (Number(row.archived) === 0) {
      const active = await query('SELECT COUNT(*) AS n FROM bk_accounts WHERE user_id = ? AND archived = 0', [userId]);
      if (Number(active[0]?.n || 0) <= 1) throw new HttpError(409, '至少保留一个可用账户', 'LAST_ACCOUNT');
    }
    await query('DELETE FROM bk_accounts WHERE id = ? AND user_id = ?', [id, userId]);
    res.json({ ok: true });
  }),
);
