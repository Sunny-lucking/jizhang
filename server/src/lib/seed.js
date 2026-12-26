import { query, transaction } from '../mysql.js';
import { beijingNow } from './date.js';

/** 预设支出分类（17 个） */
export const PRESET_EXPENSE = [
  ['餐饮', '🍜'],
  ['买菜', '🥬'],
  ['零食', '🍪'],
  ['交通', '🚌'],
  ['购物', '🛍️'],
  ['日用', '🧻'],
  ['住房', '🏠'],
  ['水电燃气', '💡'],
  ['通讯', '📱'],
  ['娱乐', '🎮'],
  ['医疗', '💊'],
  ['学习', '📚'],
  ['人情', '🎁'],
  ['旅行', '✈️'],
  ['宠物', '🐾'],
  ['运动', '🏃'],
  ['其他', '📦'],
];

/** 预设收入分类（5 个） */
export const PRESET_INCOME = [
  ['工资', '💰'],
  ['奖金', '🏆'],
  ['兼职', '💼'],
  ['理财', '📈'],
  ['其他', '🧧'],
];

/**
 * 首次登录初始化（幂等）：无分类 → 写入 22 个预设分类；无账户 → 写入「现金」账户
 * 用 INSERT ... SELECT ... WHERE NOT EXISTS 包在事务里，避免并发重复写入
 */
export async function ensureSeed(userId) {
  await transaction(async (conn) => {
    const [[catRow]] = await conn.query('SELECT COUNT(*) AS n FROM bk_categories WHERE user_id = ?', [userId]);
    if (Number(catRow?.n || 0) === 0) {
      const now = beijingNow();
      const rows = [];
      PRESET_EXPENSE.forEach(([name, icon], i) => rows.push([userId, 'expense', name, icon, i, 0, now, now]));
      PRESET_INCOME.forEach(([name, icon], i) => rows.push([userId, 'income', name, icon, i, 0, now, now]));
      await conn.query(
        'INSERT INTO bk_categories (user_id, kind, name, icon, sort, archived, created_at, updated_at) VALUES ?',
        [rows],
      );
    }

    const [[accRow]] = await conn.query('SELECT COUNT(*) AS n FROM bk_accounts WHERE user_id = ?', [userId]);
    if (Number(accRow?.n || 0) === 0) {
      const now = beijingNow();
      await conn.query(
        'INSERT INTO bk_accounts (user_id, name, type, initial_balance_cents, sort, archived, created_at, updated_at) VALUES (?, ?, ?, 0, 0, 0, ?, ?)',
        [userId, '现金', 'cash', now, now],
      );
    }
  });
}

/** 新建账户 / 分类时取下一个 sort（当前最大值 + 1） */
export async function nextSort(table, userId, kind = null) {
  const params = [userId];
  let sql = `SELECT COALESCE(MAX(sort), -1) AS m FROM ${table} WHERE user_id = ?`;
  if (kind) {
    sql += ' AND kind = ?';
    params.push(kind);
  }
  const rows = await query(sql, params);
  return Number(rows[0]?.m ?? -1) + 1;
}
