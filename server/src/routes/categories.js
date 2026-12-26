import { Router } from 'express';
import { asyncRoute, HttpError } from '../lib/http-error.js';
import { query, transaction } from '../mysql.js';
import { beijingNow } from '../lib/date.js';
import { fail, requireKind, requirePositiveId, requireText, toBool } from '../lib/validate.js';
import { categoryView } from '../lib/serialize.js';
import { nextSort } from '../lib/seed.js';
import { requireLogin } from '../lib/auth.js';

export const categoriesApi = Router();
// 本组接口全部需要登录（未登录返回 401）
categoriesApi.use('/categories', requireLogin);

async function loadCategory(userId, id) {
  const rows = await query('SELECT * FROM bk_categories WHERE id = ? AND user_id = ?', [id, userId]);
  return rows[0] || null;
}

async function nameTaken(userId, kind, name, excludeId = 0) {
  const rows = await query(
    'SELECT id FROM bk_categories WHERE user_id = ? AND kind = ? AND name = ? AND id <> ? LIMIT 1',
    [userId, kind, name, excludeId],
  );
  return rows.length > 0;
}

categoriesApi.get(
  '/categories',
  asyncRoute(async (req, res) => {
    const rows = await query(
      'SELECT * FROM bk_categories WHERE user_id = ? ORDER BY kind ASC, archived ASC, sort ASC, id ASC',
      [req.user.id],
    );
    res.json({ categories: rows.map(categoryView) });
  }),
);

categoriesApi.post(
  '/categories',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const kind = requireKind(req.body?.kind);
    const name = requireText(req.body?.name, { label: '分类名', min: 1, max: 12 });
    const icon = req.body?.icon === undefined ? '📌' : requireText(req.body.icon, { label: '图标', min: 1, max: 8 });
    if (await nameTaken(userId, kind, name)) fail(409, '同类型下已有同名分类', 'DUPLICATE');
    const now = beijingNow();
    const sort = await nextSort('bk_categories', userId, kind);
    const r = await query(
      'INSERT INTO bk_categories (user_id, kind, name, icon, sort, archived, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)',
      [userId, kind, name, icon, sort, now, now],
    );
    res.status(201).json({ category: categoryView(await loadCategory(userId, Number(r.insertId))) });
  }),
);

/** 拖拽排序：一次提交某类型下全部 id 的顺序（只重排 sort，不校验是否齐全） */
categoriesApi.put(
  '/categories/order',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const kind = requireKind(req.body?.kind);
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.map((x) => Number(x)) : [];
    if (!ids.length || ids.some((n) => !Number.isInteger(n) || n < 1)) {
      fail(400, '排序列表不合法', 'INVALID_ORDER');
    }
    await transaction(async (conn) => {
      const now = beijingNow();
      for (let i = 0; i < ids.length; i++) {
        await conn.query('UPDATE bk_categories SET sort = ?, updated_at = ? WHERE id = ? AND user_id = ? AND kind = ?', [
          i,
          now,
          ids[i],
          userId,
          kind,
        ]);
      }
    });
    res.json({ ok: true });
  }),
);

categoriesApi.put(
  '/categories/:id',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const id = requirePositiveId(req.params.id, '分类');
    const row = await loadCategory(userId, id);
    if (!row) throw new HttpError(404, '分类不存在', 'NOT_FOUND');

    const name = req.body?.name !== undefined ? requireText(req.body.name, { label: '分类名', min: 1, max: 12 }) : row.name;
    const icon = req.body?.icon !== undefined ? requireText(req.body.icon, { label: '图标', min: 1, max: 8 }) : row.icon;
    const archived = req.body?.archived !== undefined ? toBool(req.body.archived) : Boolean(Number(row.archived));
    const sort = req.body?.sort !== undefined && Number.isFinite(Number(req.body.sort)) ? Math.round(Number(req.body.sort)) : Number(row.sort);

    if (name !== row.name && (await nameTaken(userId, row.kind, name, id))) {
      fail(409, '同类型下已有同名分类', 'DUPLICATE');
    }
    await query('UPDATE bk_categories SET name = ?, icon = ?, archived = ?, sort = ?, updated_at = ? WHERE id = ? AND user_id = ?', [
      name,
      icon,
      archived ? 1 : 0,
      sort,
      beijingNow(),
      id,
      userId,
    ]);
    res.json({ category: categoryView(await loadCategory(userId, id)) });
  }),
);

categoriesApi.delete(
  '/categories/:id',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const id = requirePositiveId(req.params.id, '分类');
    const row = await loadCategory(userId, id);
    if (!row) throw new HttpError(404, '分类不存在', 'NOT_FOUND');
    const used = await query('SELECT COUNT(*) AS n FROM bk_transactions WHERE user_id = ? AND category_id = ?', [userId, id]);
    if (Number(used[0]?.n || 0) > 0) throw new HttpError(409, '该分类下还有流水，只能归档', 'IN_USE');
    await transaction(async (conn) => {
      await conn.query('DELETE FROM bk_budgets WHERE user_id = ? AND category_id = ?', [userId, id]);
      await conn.query('DELETE FROM bk_categories WHERE id = ? AND user_id = ?', [id, userId]);
    });
    res.json({ ok: true });
  }),
);
