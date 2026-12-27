import { Router } from 'express';
import { asyncRoute, HttpError } from '../lib/http-error.js';
import { query } from '../mysql.js';
import { beijingNow, parseMsCursor, todayRange, todayYmd } from '../lib/date.js';
import { REACTION_CODES, REPORT_REASONS, fail, toBool } from '../lib/validate.js';
import { requireLogin } from '../lib/auth.js';
import { parseTxImages } from '../lib/serialize.js';

export const feedApi = Router();

/* ------------------------------ 公共读取 ------------------------------ */

/** 可互动 / 可举报的公开动态：is_public=1 且 admin_hidden=0，否则 null */
async function loadPublicTarget(id) {
  const rows = await query(
    'SELECT id, user_id, is_public, admin_hidden FROM bk_transactions WHERE id = ? AND is_public = 1 AND admin_hidden = 0',
    [id],
  );
  return rows[0] || null;
}

async function likeCountOf(txId) {
  const rows = await query('SELECT COUNT(*) AS n FROM bk_feed_likes WHERE transaction_id = ?', [txId]);
  return Number(rows[0]?.n || 0);
}

/** 某条动态的 4 个回应计数（含 viewer 是否已选）：固定顺序、count 可为 0 */
async function reactionsOf(txId, viewerId) {
  const rows = await query(
    `SELECT code, COUNT(*) AS n, MAX(user_id = ?) AS mine
       FROM bk_feed_reactions WHERE transaction_id = ? GROUP BY code`,
    [viewerId || '', txId],
  );
  const map = new Map(rows.map((r) => [r.code, { count: Number(r.n || 0), mine: Boolean(Number(r.mine || 0)) }]));
  return REACTION_CODES.map((code) => ({ code, count: map.get(code)?.count || 0, mine: map.get(code)?.mine || false }));
}

/** 批量取多条动态的回应（避免 N+1） */
async function reactionsByTx(txIds, viewerId) {
  const out = new Map();
  for (const id of txIds) out.set(String(id), []);
  if (!txIds.length) return out;
  const rows = await query(
    `SELECT transaction_id, code, COUNT(*) AS n, MAX(user_id = ?) AS mine
       FROM bk_feed_reactions WHERE transaction_id IN (?) GROUP BY transaction_id, code`,
    [viewerId || '', txIds],
  );
  const byTx = new Map();
  for (const r of rows) {
    const key = String(r.transaction_id);
    if (!byTx.has(key)) byTx.set(key, new Map());
    byTx.get(key).set(r.code, { count: Number(r.n || 0), mine: Boolean(Number(r.mine || 0)) });
  }
  for (const id of txIds) {
    const m = byTx.get(String(id));
    out.set(
      String(id),
      REACTION_CODES.map((code) => ({ code, count: m?.get(code)?.count || 0, mine: m?.get(code)?.mine || false })),
    );
  }
  return out;
}

/* ------------------------------ 广场时间流 ------------------------------ */

/**
 * GET /feed：游标分页，按时间倒序（id DESC 兜底）
 * - scope=all（默认，兼容旧客户端）：全站公开且未下架的动态，按 public_at 排序
 * - scope=mine（需登录）：自己的全部记账记录（公开 + 私密 + 已下架），按 COALESCE(public_at, created_at) 排序
 * 返回 { items, nextCursor, todayCount, scope }；todayCount：all=全站今日公开数，mine=我今日记账笔数
 */
feedApi.get(
  '/feed',
  asyncRoute(async (req, res) => {
    const limit = Math.max(1, Math.min(50, Math.round(Number(req.query.limit || 20)) || 20));
    const cursor = parseMsCursor(req.query.cursor);
    const viewer = req.user?.id || '';
    const scope = req.query.scope === 'mine' ? 'mine' : 'all';
    if (scope === 'mine' && !viewer) throw new HttpError(401, '请先登录', 'UNAUTHORIZED');

    const where = [];
    const whereParams = [];
    if (scope === 'mine') {
      // 自己的全部记录，不管是否公开
      where.push('t.user_id = ?');
      whereParams.push(viewer);
    } else {
      where.push('t.is_public = 1', 't.admin_hidden = 0');
    }
    // 排序时间：公开动态用公开时间，私密记录用创建时间
    const feedTimeExpr = 'COALESCE(t.public_at, t.created_at)';

    const params = [viewer, ...whereParams];
    let sql = `
      SELECT t.id, t.user_id, t.kind, t.amount_cents, t.hide_amount, t.note, t.image_url, t.image_urls, t.occurred_on,
             t.public_at, t.created_at, t.is_public, t.admin_hidden, ${feedTimeExpr} AS feed_time,
             c.name AS category_name, c.icon AS category_icon,
             u.name AS author_name, u.avatar AS author_avatar, u.avatar_color AS author_avatar_color,
             (SELECT COUNT(*) FROM bk_feed_likes l WHERE l.transaction_id = t.id) AS like_count,
             EXISTS(SELECT 1 FROM bk_feed_likes l2 WHERE l2.transaction_id = t.id AND l2.user_id = ?) AS liked_by_me
        FROM bk_transactions t
        JOIN bk_categories c ON c.id = t.category_id
        JOIN users u ON u.id = t.user_id
       WHERE ${where.join(' AND ')}`;
    if (cursor) {
      sql += ` AND (${feedTimeExpr} < ? OR (${feedTimeExpr} = ? AND t.id < ?))`;
      params.push(cursor.datetime, cursor.datetime, cursor.id);
    }
    sql += ` ORDER BY ${feedTimeExpr} DESC, t.id DESC LIMIT ?`;
    params.push(limit);

    const rows = await query(sql, params);
    const reactionMap = await reactionsByTx(
      rows.map((r) => r.id),
      viewer,
    );

    const items = rows.map((r) => {
      const hideAmount = Boolean(Number(r.hide_amount));
      const images = parseTxImages(r);
      return {
        id: Number(r.id),
        kind: r.kind,
        amountCents: hideAmount ? null : Number(r.amount_cents),
        hideAmount,
        category: { id: null, name: r.category_name || '', icon: r.category_icon || '' },
        note: r.note || '',
        imageUrl: images[0] || null,
        images,
        occurredOn: String(r.occurred_on).slice(0, 10),
        publicAt: r.public_at || null,
        createdAt: r.created_at || null,
        feedTime: r.feed_time || r.public_at || r.created_at || null,
        isPublic: Boolean(Number(r.is_public)),
        adminHidden: Boolean(Number(r.admin_hidden)),
        author: {
          id: r.user_id,
          name: r.author_name || '记账用户',
          avatar: r.author_avatar || null,
          avatarColor: r.author_avatar_color || '#4d9de0',
        },
        isMine: Boolean(viewer) && viewer === r.user_id,
        likedByMe: Boolean(viewer) && Boolean(Number(r.liked_by_me)),
        likeCount: Number(r.like_count || 0),
        reactions: reactionMap.get(String(r.id)) || REACTION_CODES.map((code) => ({ code, count: 0, mine: false })),
      };
    });

    const last = items[items.length - 1];
    const nextCursor = rows.length === limit && last ? `${cursorMs(last.feedTime)}_${last.id}` : null;

    let todayCount;
    if (scope === 'mine') {
      // 我今天记的账（含未公开）
      const [cnt] = await query('SELECT COUNT(*) AS n FROM bk_transactions WHERE user_id = ? AND occurred_on = ?', [
        viewer,
        todayYmd(),
      ]);
      todayCount = Number(cnt?.n || 0);
    } else {
      const { start, end } = todayRange();
      const [cnt] = await query(
        'SELECT COUNT(*) AS n FROM bk_transactions WHERE is_public = 1 AND admin_hidden = 0 AND public_at >= ? AND public_at < ?',
        [start, end],
      );
      todayCount = Number(cnt?.n || 0);
    }

    res.json({ items, nextCursor, todayCount, scope });
  }),
);

/** 把 public_at 'YYYY-MM-DD HH:mm:ss'（北京时间）转成毫秒，用于游标 */
function cursorMs(publicAt) {
  const ms = Date.parse(String(publicAt).replace(' ', 'T') + '+08:00');
  return Number.isFinite(ms) ? ms : 0;
}

/* ------------------------------ 点赞 ------------------------------ */

/** POST /feed/:id/like { on: boolean }：幂等；不能给自己点赞（400 CANNOT_SELF） */
feedApi.post(
  '/feed/:id/like',
  requireLogin,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw new HttpError(404, '动态不存在或已隐藏', 'NOT_FOUND');
    const target = await loadPublicTarget(id);
    if (!target) throw new HttpError(404, '动态不存在或已隐藏', 'NOT_FOUND');
    if (target.user_id === req.user.id) fail(400, '不能给自己点赞哦', 'CANNOT_SELF');

    const on = toBool(req.body?.on, true);
    if (on) {
      await query('INSERT IGNORE INTO bk_feed_likes (transaction_id, user_id, created_at) VALUES (?, ?, ?)', [
        id,
        req.user.id,
        beijingNow(),
      ]);
    } else {
      await query('DELETE FROM bk_feed_likes WHERE transaction_id = ? AND user_id = ?', [id, req.user.id]);
    }
    res.json({ likeCount: await likeCountOf(id), likedByMe: on });
  }),
);

/* ------------------------------ 快捷回应 ------------------------------ */

/** POST /feed/:id/reaction { code: 'save'|'same'|'wow'|'ouch'|null }：每人每条只能一种，再点同一种即取消 */
feedApi.post(
  '/feed/:id/reaction',
  requireLogin,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw new HttpError(404, '动态不存在或已隐藏', 'NOT_FOUND');
    const target = await loadPublicTarget(id);
    if (!target) throw new HttpError(404, '动态不存在或已隐藏', 'NOT_FOUND');
    if (target.user_id === req.user.id) fail(400, '不能给自己回应哦', 'CANNOT_SELF');

    const raw = req.body?.code;
    if (raw !== null && raw !== undefined && !REACTION_CODES.includes(raw)) {
      fail(400, '回应类型不合法', 'INVALID_REACTION');
    }
    const code = raw ?? null;
    const mine = await query('SELECT code FROM bk_feed_reactions WHERE transaction_id = ? AND user_id = ?', [id, req.user.id]);

    if (code === null) {
      await query('DELETE FROM bk_feed_reactions WHERE transaction_id = ? AND user_id = ?', [id, req.user.id]);
    } else if (mine[0]?.code === code) {
      await query('DELETE FROM bk_feed_reactions WHERE transaction_id = ? AND user_id = ?', [id, req.user.id]);
    } else {
      await query(
        `INSERT INTO bk_feed_reactions (transaction_id, user_id, code, created_at) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE code = VALUES(code), created_at = VALUES(created_at)`,
        [id, req.user.id, code, beijingNow()],
      );
    }
    res.json({ reactions: await reactionsOf(id, req.user.id) });
  }),
);

/* ------------------------------ 举报 ------------------------------ */

/** POST /feed/:id/report { reason, detail? }：同一用户重复举报视为更新并重置为 pending */
feedApi.post(
  '/feed/:id/report',
  requireLogin,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw new HttpError(404, '动态不存在或已隐藏', 'NOT_FOUND');
    const target = await loadPublicTarget(id);
    if (!target) throw new HttpError(404, '动态不存在或已隐藏', 'NOT_FOUND');

    const reason = String(req.body?.reason || '');
    if (!REPORT_REASONS.includes(reason)) fail(400, '请选择举报原因', 'INVALID_REASON');
    let detail = typeof req.body?.detail === 'string' ? req.body.detail.trim() : '';
    if ([...detail].length > 100) fail(400, '补充说明最多 100 个字', 'INVALID_DETAIL');
    if (reason !== 'other') detail = detail.slice(0, 100);

    const now = beijingNow();
    await query(
      `INSERT INTO bk_feed_reports (transaction_id, reporter_id, reason, detail, status, created_at, handled_at)
       VALUES (?, ?, ?, ?, 'pending', ?, NULL)
       ON DUPLICATE KEY UPDATE reason = VALUES(reason), detail = VALUES(detail), status = 'pending', handled_at = NULL`,
      [id, req.user.id, reason, detail, now],
    );
    res.json({ ok: true });
  }),
);
