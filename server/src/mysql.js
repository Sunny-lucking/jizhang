import mysql from 'mysql2/promise';
import { CONFIG } from './config.js';

let pool = null;

/** 连接池：只连接主站已有的 peigexing 库，不创建新库 */
export function getPool() {
  if (!pool) {
    const { host, port, user, password, database, connectionLimit } = CONFIG.mysql;
    pool = mysql.createPool({
      host,
      port,
      user,
      password,
      database,
      waitForConnections: true,
      connectionLimit,
      queueLimit: 0,
      charset: 'utf8mb4',
      allowPublicKeyRetrieval: true,
      // DATE / DATETIME 列按字符串返回，避免时区偏移（本项目 DATETIME 统一写北京时间字符串）
      dateStrings: true,
    });
  }
  return pool;
}

/** 普通查询：返回行数组 */
export async function query(sql, params = []) {
  const [rows] = await getPool().query(sql, params);
  return rows;
}

/** 事务：回调里用 conn.query 执行 SQL */
export async function transaction(fn) {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      /* ignore rollback failure */
    }
    throw err;
  } finally {
    conn.release();
  }
}

/** 本项目自己的表：全部 bk_ 前缀，CREATE TABLE IF NOT EXISTS，不改动主站任何表 */
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS bk_accounts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    name VARCHAR(30) NOT NULL,
    type VARCHAR(16) NOT NULL DEFAULT 'cash',
    initial_balance_cents BIGINT NOT NULL DEFAULT 0,
    sort INT NOT NULL DEFAULT 0,
    archived TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    KEY idx_bk_acc_user (user_id, archived, sort)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS bk_categories (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    kind VARCHAR(16) NOT NULL,
    name VARCHAR(20) NOT NULL,
    icon VARCHAR(16) NOT NULL DEFAULT '',
    sort INT NOT NULL DEFAULT 0,
    archived TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    KEY idx_bk_cat_user (user_id, kind, archived, sort)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS bk_transactions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    kind VARCHAR(16) NOT NULL,
    amount_cents BIGINT NOT NULL,
    category_id BIGINT UNSIGNED NOT NULL,
    account_id BIGINT UNSIGNED NOT NULL,
    occurred_on DATE NOT NULL,
    note VARCHAR(200) NOT NULL DEFAULT '',
    image_url VARCHAR(255) NOT NULL DEFAULT '',
    image_urls TEXT NULL,
    is_public TINYINT(1) NOT NULL DEFAULT 0,
    hide_amount TINYINT(1) NOT NULL DEFAULT 0,
    public_at DATETIME NULL,
    admin_hidden TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    KEY idx_bk_tx_user_date (user_id, occurred_on, id),
    KEY idx_bk_tx_user_cat (user_id, category_id, occurred_on),
    KEY idx_bk_tx_user_acc (user_id, account_id, occurred_on),
    KEY idx_bk_tx_public_at (is_public, admin_hidden, public_at, id),
    KEY idx_bk_tx_public_time (public_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS bk_budgets (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    month CHAR(7) NOT NULL,
    category_id BIGINT UNSIGNED NOT NULL DEFAULT 0,
    amount_cents BIGINT NOT NULL,
    created_at DATETIME NOT NULL,
    updated_at DATETIME NOT NULL,
    UNIQUE KEY uk_bk_budget (user_id, month, category_id)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS bk_feed_likes (
    transaction_id BIGINT UNSIGNED NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (transaction_id, user_id),
    KEY idx_bk_like_user (user_id, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS bk_feed_reactions (
    transaction_id BIGINT UNSIGNED NOT NULL,
    user_id VARCHAR(64) NOT NULL,
    code VARCHAR(16) NOT NULL,
    created_at DATETIME NOT NULL,
    PRIMARY KEY (transaction_id, user_id),
    KEY idx_bk_reaction_code (transaction_id, code)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

  `CREATE TABLE IF NOT EXISTS bk_feed_reports (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    transaction_id BIGINT UNSIGNED NOT NULL,
    reporter_id VARCHAR(64) NOT NULL,
    reason VARCHAR(16) NOT NULL,
    detail VARCHAR(200) NOT NULL DEFAULT '',
    status VARCHAR(16) NOT NULL DEFAULT 'pending',
    created_at DATETIME NOT NULL,
    handled_at DATETIME NULL,
    UNIQUE KEY uk_bk_report (transaction_id, reporter_id),
    KEY idx_bk_report_status (status, created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
];

async function ensureColumn(table, column, ddl) {
  const rows = await query(
    'SELECT 1 FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ? LIMIT 1',
    [table, column],
  );
  if (!rows.length) await getPool().query(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
}

/** 启动时确保 bk_* 表存在（只建自己的表，不动主站表结构） */
export async function ensureSchema() {
  for (const sql of SCHEMA) {
    await getPool().query(sql);
  }
  // 兼容已存在的旧表：补充后加的列
  await ensureColumn('bk_transactions', 'image_url', "image_url VARCHAR(255) NOT NULL DEFAULT '' AFTER note");
  // 多图（最多 9 张）存 JSON 数组；image_url 继续保留第一张，兼容旧接口
  await ensureColumn('bk_transactions', 'image_urls', 'image_urls TEXT NULL AFTER image_url');
}
