import { Router } from 'express';
import { asyncRoute, HttpError } from '../lib/http-error.js';
import { query, transaction } from '../mysql.js';
import { beijingNow, currentMonth, isValidDate, monthRange, todayYmd } from '../lib/date.js';
import {
  fail,
  KINDS,
  MIN_DATE,
  optionalImageUrl,
  optionalImageUrls,
  optionalNote,
  parseOptionalId,
  requireAmountCents,
  requireDate,
  requireKind,
  requireMonth,
} from '../lib/validate.js';
import { txView } from '../lib/serialize.js';
import { requireLogin } from '../lib/auth.js';
import { cancelUploadRemoval, scheduleUploadRemoval } from './uploads.js';

export const transactionsApi = Router();
// 本组接口全部需要登录（未登录返回 401）
transactionsApi.use('/transactions', requireLogin);

const TX_SELECT = `
  SELECT t.*, c.name AS category_name, c.icon AS category_icon, a.name AS account_name, a.type AS account_type
    FROM bk_transactions t
    JOIN bk_categories c ON c.id = t.category_id
    JOIN bk_accounts a ON a.id = t.account_id`;

async function loadTx(userId, id) {
  const rows = await query(`${TX_SELECT} WHERE t.id = ? AND t.user_id = ?`, [id, userId]);
  return rows[0] ? txView(rows[0]) : null;
}

function parseDayCursor(raw) {
  if (!raw) return null;
  const m = /^(\d{4}-\d{2}-\d{2})_(\d+)$/.exec(String(raw));
  if (!m) return null;
  return { occurredOn: m[1], id: m[2] };
}

function likeEscape(s) {
  return `%${String(s).replace(/[\\%_]/g, (ch) => `\\${ch}`)}%`;
}

/**
 * 构造列表 / 汇总共用的 WHERE 子句
 * 支持 month 或 from/to、kind、categoryIds（逗号分隔）、accountId、q、minCents、maxCents
 */
function buildFilters(req) {
  const userId = req.user.id;
  const q = req.query || {};
  const today = todayYmd();

  let from;
  let to;
  if (q.from || q.to) {
    from = q.from ? requireDate(q.from, '开始日期') : MIN_DATE;
    to = q.to ? requireDate(q.to, '结束日期') : today;
    if (from > to) fail(400, '开始日期不能晚于结束日期', 'INVALID_RANGE');
  } else {
    const month = requireMonth(q.month, currentMonth());
    const r = monthRange(month);
    from = r.start;
    to = r.end;
  }

  const where = ['t.user_id = ?', 't.occurred_on BETWEEN ? AND ?'];
  const params = [userId, from, to];

  if (q.kind !== undefined && q.kind !== '' && q.kind !== 'all') {
    where.push('t.kind = ?');
    params.push(requireKind(q.kind));
  }
  if (q.categoryIds !== undefined && String(q.categoryIds).trim() !== '') {
    const ids = String(q.categoryIds)
      .split(',')
      .map((x) => Number(x.trim()))
      .filter((n) => Number.isInteger(n) && n > 0);
    if (ids.length) {
      where.push(`t.category_id IN (${ids.map(() => '?').join(',')})`);
      params.push(...ids);
    }
  }
  const accountId = parseOptionalId(q.accountId);
  if (accountId) {
    where.push('t.account_id = ?');
    params.push(accountId);
  }
  if (typeof q.q === 'string' && q.q.trim()) {
    where.push("(t.note LIKE ? OR c.name LIKE ?)");
    const kw = likeEscape(q.q.trim());
    params.push(kw, kw);
  }
  if (q.minCents !== undefined && q.minCents !== '') {
    const n = Number(q.minCents);
    if (Number.isFinite(n) && n > 0) {
      where.push('t.amount_cents >= ?');
      params.push(Math.round(n));
    }
  }
  if (q.maxCents !== undefined && q.maxCents !== '') {
    const n = Number(q.maxCents);
    if (Number.isFinite(n) && n > 0) {
      where.push('t.amount_cents <= ?');
      params.push(Math.round(n));
    }
  }
  return { whereSql: where.join(' AND '), params, from, to };
}

/** 明细列表：按 occurred_on 分组倒序，游标 <YYYY-MM-DD>_<id> */
transactionsApi.get(
  '/transactions',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const { whereSql, params, from, to } = buildFilters(req);
    const limit = Math.max(1, Math.min(200, Math.round(Number(req.query.limit || 50)) || 50));
    const cursor = parseDayCursor(req.query.cursor);

    // 汇总（不受游标影响）
    const [sumRow] = await query(
      `SELECT COALESCE(SUM(CASE WHEN t.kind = 'expense' THEN t.amount_cents ELSE 0 END), 0) AS expense_cents,
              COALESCE(SUM(CASE WHEN t.kind = 'income' THEN t.amount_cents ELSE 0 END), 0) AS income_cents,
              COUNT(*) AS n
         FROM bk_transactions t
         JOIN bk_categories c ON c.id = t.category_id
        WHERE ${whereSql}`,
      params,
    );
    const expenseCents = Number(sumRow?.expense_cents || 0);
    const incomeCents = Number(sumRow?.income_cents || 0);

    let listWhere = whereSql;
    const listParams = [...params];
    if (cursor) {
      listWhere += ' AND (t.occurred_on < ? OR (t.occurred_on = ? AND t.id < ?))';
      listParams.push(cursor.occurredOn, cursor.occurredOn, cursor.id);
    }
    listParams.push(limit);
    const rows = await query(
      `${TX_SELECT} WHERE ${listWhere} ORDER BY t.occurred_on DESC, t.id DESC LIMIT ?`,
      listParams,
    );
    const items = rows.map(txView);
    const last = items[items.length - 1];
    const nextCursor = rows.length === limit && last ? `${last.occurredOn}_${last.id}` : null;

    res.json({
      items,
      nextCursor,
      range: { from, to },
      summary: { expenseCents, incomeCents, netCents: incomeCents - expenseCents, count: Number(sumRow?.n || 0) },
    });
  }),
);

/** 校验分类 / 账户归属与可用性；editing 传入原记录 id 时，允许保留原本已归档的分类 / 账户 */
async function assertCategory(userId, categoryId, kind, editing = null) {
  const rows = await query('SELECT * FROM bk_categories WHERE id = ? AND user_id = ?', [categoryId, userId]);
  const cat = rows[0];
  if (!cat) fail(400, '分类不存在', 'INVALID_CATEGORY');
  if (cat.kind !== kind) fail(400, '分类类型与收支类型不一致', 'CATEGORY_KIND_MISMATCH');
  if (Number(cat.archived) === 1 && !(editing && editing.categoryId === categoryId)) {
    fail(400, '该分类已归档，不能再用于新记录', 'CATEGORY_ARCHIVED');
  }
  return cat;
}

async function assertAccount(userId, accountId, editing = null) {
  const rows = await query('SELECT * FROM bk_accounts WHERE id = ? AND user_id = ?', [accountId, userId]);
  const acc = rows[0];
  if (!acc) fail(400, '账户不存在', 'INVALID_ACCOUNT');
  if (Number(acc.archived) === 1 && !(editing && editing.accountId === accountId)) {
    fail(400, '该账户已归档，不能再用于新记录', 'ACCOUNT_ARCHIVED');
  }
  return acc;
}

function assertOccurredOn(occurredOn) {
  const today = todayYmd();
  if (occurredOn > today) fail(400, '不能记未来日期的账', 'FUTURE_DATE');
  if (occurredOn < MIN_DATE) fail(400, '日期太早了（最早 2000-01-01）', 'DATE_TOO_EARLY');
  if (!isValidDate(occurredOn)) fail(400, '日期不合法', 'INVALID_DATE');
  return occurredOn;
}

transactionsApi.post(
  '/transactions',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const b = req.body || {};
    const kind = requireKind(b.kind);
    const amountCents = requireAmountCents(b.amountCents);
    const categoryId = Number(b.categoryId);
    const accountId = Number(b.accountId);
    if (!Number.isInteger(categoryId) || categoryId < 1) fail(400, '请选择分类', 'INVALID_CATEGORY');
    if (!Number.isInteger(accountId) || accountId < 1) fail(400, '请选择账户', 'INVALID_ACCOUNT');
    const occurredOn = assertOccurredOn(requireDate(b.occurredOn, '记账日期'));
    const note = optionalNote(b.note);
    // 优先 images 数组（最多 9 张）；旧客户端只传 imageUrl 时按单图兼容
    const images = optionalImageUrls(b.images !== undefined ? b.images : b.imageUrl !== undefined ? [b.imageUrl] : []);
    const imageUrl = images[0] || '';
    const imageUrls = images.length ? JSON.stringify(images) : null;
    const isPublic = b.isPublic === true || b.isPublic === 1 || b.isPublic === 'true' || b.isPublic === '1';
    // 不公开时隐藏金额无意义，强制归零
    const hideAmount = isPublic && (b.hideAmount === true || b.hideAmount === 1 || b.hideAmount === 'true' || b.hideAmount === '1');

    await assertCategory(userId, categoryId, kind);
    await assertAccount(userId, accountId);
    for (const u of images) cancelUploadRemoval(u);

    const now = beijingNow();
    const publicAt = isPublic ? now : null;
    const r = await query(
      `INSERT INTO bk_transactions
        (user_id, kind, amount_cents, category_id, account_id, occurred_on, note, image_url, image_urls, is_public, hide_amount, public_at, admin_hidden, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
      [userId, kind, amountCents, categoryId, accountId, occurredOn, note, imageUrl, imageUrls, isPublic ? 1 : 0, hideAmount ? 1 : 0, publicAt, now, now],
    );
    res.status(201).json({ transaction: await loadTx(userId, Number(r.insertId)) });
  }),
);

/**
 * 编辑记录：省略的字段保持原值；isPublic / hideAmount 省略也保持原值
 * 公开状态变化：私密 → 公开刷新 public_at 并清除 admin_hidden；公开 → 私密清空 public_at、hide_amount、admin_hidden
 */
transactionsApi.put(
  '/transactions/:id',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw new HttpError(404, '记录不存在', 'NOT_FOUND');
    const existing = await loadTx(userId, id);
    if (!existing) throw new HttpError(404, '记录不存在', 'NOT_FOUND');

    const b = req.body || {};
    const kind = b.kind !== undefined ? requireKind(b.kind) : existing.kind;
    const amountCents = b.amountCents !== undefined ? requireAmountCents(b.amountCents) : existing.amountCents;
    const categoryId = b.categoryId !== undefined ? Number(b.categoryId) : existing.categoryId;
    const accountId = b.accountId !== undefined ? Number(b.accountId) : existing.accountId;
    if (!Number.isInteger(categoryId) || categoryId < 1) fail(400, '请选择分类', 'INVALID_CATEGORY');
    if (!Number.isInteger(accountId) || accountId < 1) fail(400, '请选择账户', 'INVALID_ACCOUNT');
    const occurredOn = b.occurredOn !== undefined ? assertOccurredOn(requireDate(b.occurredOn, '记账日期')) : existing.occurredOn;
    const note = b.note !== undefined ? optionalNote(b.note) : existing.note;
    // 图片：images 数组优先；旧客户端只传 imageUrl 时按单图处理
    let images = existing.images;
    if (b.images !== undefined) images = optionalImageUrls(b.images);
    else if (b.imageUrl !== undefined) images = b.imageUrl ? [optionalImageUrl(b.imageUrl)].filter(Boolean) : [];
    const imageUrl = images[0] || '';
    const imageUrls = images.length ? JSON.stringify(images) : null;

    let isPublic = b.isPublic !== undefined ? b.isPublic === true || b.isPublic === 1 || b.isPublic === 'true' || b.isPublic === '1' : existing.isPublic;
    let hideAmount = b.hideAmount !== undefined ? b.hideAmount === true || b.hideAmount === 1 || b.hideAmount === 'true' || b.hideAmount === '1' : existing.hideAmount;

    await assertCategory(userId, categoryId, kind, existing);
    await assertAccount(userId, accountId, existing);
    for (const u of images) cancelUploadRemoval(u);

    const now = beijingNow();
    let publicAt = existing.publicAt;
    let adminHidden = existing.adminHidden;
    if (isPublic) {
      if (!existing.isPublic) {
        // 重新公开：刷新公开时间，排到时间流最前
        publicAt = now;
        adminHidden = false;
      }
      if (!publicAt) publicAt = now;
    } else {
      hideAmount = false;
      publicAt = null;
      adminHidden = false;
    }

    await query(
      `UPDATE bk_transactions
          SET kind = ?, amount_cents = ?, category_id = ?, account_id = ?, occurred_on = ?, note = ?, image_url = ?, image_urls = ?,
              is_public = ?, hide_amount = ?, public_at = ?, admin_hidden = ?, updated_at = ?
        WHERE id = ? AND user_id = ?`,
      [
        kind,
        amountCents,
        categoryId,
        accountId,
        occurredOn,
        note,
        imageUrl,
        imageUrls,
        isPublic ? 1 : 0,
        hideAmount ? 1 : 0,
        publicAt,
        adminHidden ? 1 : 0,
        now,
        id,
        userId,
      ],
    );
    // 被移除的旧图延迟清理（保留撤销窗口）
    for (const u of existing.images) {
      if (!images.includes(u)) scheduleUploadRemoval(u);
    }
    res.json({ transaction: await loadTx(userId, id) });
  }),
);

transactionsApi.delete(
  '/transactions/:id',
  asyncRoute(async (req, res) => {
    const userId = req.user.id;
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw new HttpError(404, '记录不存在', 'NOT_FOUND');
    const existing = await loadTx(userId, id);
    if (!existing) throw new HttpError(404, '记录不存在', 'NOT_FOUND');

    await transaction(async (conn) => {
      await conn.query('DELETE FROM bk_feed_likes WHERE transaction_id = ?', [id]);
      await conn.query('DELETE FROM bk_feed_reactions WHERE transaction_id = ?', [id]);
      await conn.query('DELETE FROM bk_feed_reports WHERE transaction_id = ?', [id]);
      await conn.query('DELETE FROM bk_transactions WHERE id = ? AND user_id = ?', [id, userId]);
    });
    for (const u of existing.images) scheduleUploadRemoval(u);
    res.json({ ok: true });
  }),
);

export { KINDS };
