import { Router } from 'express';
import { asyncRoute, HttpError } from '../lib/http-error.js';
import { query, transaction } from '../mysql.js';
import { beijingNow } from '../lib/date.js';
import { requireAdmin } from '../lib/auth.js';

export const adminApi = Router();

const REPORT_SELECT = `
  SELECT r.*, t.id AS tx_id, t.kind AS tx_kind, t.amount_cents AS tx_amount_cents, t.hide_amount AS tx_hide_amount,
         t.note AS tx_note, t.occurred_on AS tx_occurred_on, t.public_at AS tx_public_at, t.is_public AS tx_is_public,
         t.admin_hidden AS tx_admin_hidden, t.user_id AS tx_user_id,
         c.name AS tx_category_name, c.icon AS tx_category_icon,
         u.name AS tx_author_name, u.avatar_color AS tx_author_color
    FROM bk_feed_reports r
    LEFT JOIN bk_transactions t ON t.id = r.transaction_id
    LEFT JOIN bk_categories c ON c.id = t.category_id
    LEFT JOIN users u ON u.id = t.user_id`;

function reportView(r) {
  const exists = r.tx_id != null;
  return {
    id: Number(r.id),
    transactionId: Number(r.transaction_id),
    reporterId: r.reporter_id,
    reason: r.reason,
    detail: r.detail || '',
    status: r.status,
    createdAt: r.created_at,
    handledAt: r.handled_at || null,
    transaction: exists
      ? {
          id: Number(r.tx_id),
          author: r.tx_author_name || '记账用户',
          authorColor: r.tx_author_color || '#4d9de0',
          kind: r.tx_kind,
          category: { name: r.tx_category_name || '', icon: r.tx_category_icon || '' },
          amountCents: Number(r.tx_hide_amount) === 1 ? null : Number(r.tx_amount_cents),
          hideAmount: Boolean(Number(r.tx_hide_amount)),
          note: r.tx_note || '',
          occurredOn: String(r.tx_occurred_on || '').slice(0, 10),
          publicAt: r.tx_public_at || null,
          isPublic: Boolean(Number(r.tx_is_public)),
          adminHidden: Boolean(Number(r.tx_admin_hidden)),
          deleted: false,
        }
      : null,
  };
}

/** GET /admin/reports?status=pending|all|hidden|dismissed */
adminApi.get(
  '/admin/reports',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const status = String(req.query.status || 'pending');
    const allowed = ['pending', 'hidden', 'dismissed', 'all'];
    if (!allowed.includes(status)) throw new HttpError(400, 'status 参数不合法', 'INVALID_STATUS');

    let sql = REPORT_SELECT;
    const params = [];
    if (status !== 'all') {
      sql += ' WHERE r.status = ?';
      params.push(status);
    }
    sql += ' ORDER BY (r.status = \'pending\') DESC, r.created_at DESC, r.id DESC LIMIT 200';
    const rows = await query(sql, params);

    const countsRows = await query('SELECT status, COUNT(*) AS n FROM bk_feed_reports GROUP BY status');
    const counts = { pending: 0, hidden: 0, dismissed: 0, total: 0 };
    for (const c of countsRows) {
      const n = Number(c.n || 0);
      counts[c.status] = n;
      counts.total += n;
    }
    res.json({ reports: rows.map(reportView), counts });
  }),
);

/**
 * POST /admin/reports/:id/action { action: 'hide' | 'dismiss' | 'restore' }
 * hide：动态 admin_hidden=1，该动态所有 pending 举报标 hidden
 * dismiss：本条举报标 dismissed
 * restore：动态恢复（admin_hidden=0），该动态 hidden/pending 的举报标 dismissed
 */
adminApi.post(
  '/admin/reports/:id/action',
  requireAdmin,
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw new HttpError(404, '举报不存在', 'NOT_FOUND');
    const rows = await query('SELECT * FROM bk_feed_reports WHERE id = ?', [id]);
    const report = rows[0];
    if (!report) throw new HttpError(404, '举报不存在', 'NOT_FOUND');

    const action = String(req.body?.action || '');
    if (!['hide', 'dismiss', 'restore'].includes(action)) throw new HttpError(400, '操作不合法', 'INVALID_ACTION');

    const now = beijingNow();
    const txId = report.transaction_id;
    await transaction(async (conn) => {
      if (action === 'hide') {
        await conn.query('UPDATE bk_transactions SET admin_hidden = 1, updated_at = ? WHERE id = ?', [now, txId]);
        await conn.query("UPDATE bk_feed_reports SET status = 'hidden', handled_at = ? WHERE transaction_id = ? AND status = 'pending'", [
          now,
          txId,
        ]);
      } else if (action === 'dismiss') {
        await conn.query("UPDATE bk_feed_reports SET status = 'dismissed', handled_at = ? WHERE id = ?", [now, id]);
      } else {
        await conn.query('UPDATE bk_transactions SET admin_hidden = 0, updated_at = ? WHERE id = ?', [now, txId]);
        await conn.query(
          "UPDATE bk_feed_reports SET status = 'dismissed', handled_at = ? WHERE transaction_id = ? AND status IN ('hidden', 'pending')",
          [now, txId],
        );
      }
    });
    res.json({ ok: true, action });
  }),
);
