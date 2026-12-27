import { HttpError } from './http-error.js';

export const KINDS = ['expense', 'income'];
export const ACCOUNT_TYPES = ['cash', 'bank', 'ewallet', 'credit', 'other'];
export const REACTION_CODES = ['save', 'same', 'wow', 'ouch'];
export const REPORT_REASONS = ['spam', 'abuse', 'privacy', 'other'];
export const MAX_AMOUNT_CENTS = 999999999; // 上限 ¥9,999,999.99
export const MIN_DATE = '2000-01-01';

export function fail(status, message, code) {
  throw new HttpError(status, message, code);
}

export function requireKind(v) {
  if (!KINDS.includes(v)) fail(400, '类型不合法', 'INVALID_KIND');
  return v;
}

export function requireAmountCents(v) {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > MAX_AMOUNT_CENTS) {
    fail(400, '金额需为 0.01 ~ 9,999,999.99 之间的合法数字', 'INVALID_AMOUNT');
  }
  return n;
}

/** 记账图片地址：只允许本站上传接口返回的 /jz/uploads/<32位hex>.<ext>，空串 / null 表示无图 */
const IMAGE_URL_RE = /^\/jz\/uploads\/[a-f0-9]{32}\.(?:jpg|png|webp|gif)$/;

export function optionalImageUrl(v) {
  if (v === undefined || v === null) return null;
  if (typeof v !== 'string') fail(400, '图片地址不合法', 'INVALID_IMAGE');
  const s = v.trim();
  if (!s) return null;
  if (!IMAGE_URL_RE.test(s)) fail(400, '图片地址不合法', 'INVALID_IMAGE');
  return s;
}

/** 单条记录最多 9 张图片 */
export const MAX_TX_IMAGES = 9;

/** 记账图片列表：每项都必须是本站上传地址，自动去重，最多 9 张 */
export function optionalImageUrls(v) {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) fail(400, '图片列表格式不合法', 'INVALID_IMAGE');
  if (v.length > MAX_TX_IMAGES) fail(400, `最多上传 ${MAX_TX_IMAGES} 张图片`, 'TOO_MANY_IMAGES');
  const out = [];
  for (const item of v) {
    const u = optionalImageUrl(item);
    if (u && !out.includes(u)) out.push(u);
  }
  return out;
}

/** 初始余额可为负、可为 0，上限 ±9,999,999.99 */
export function requireSignedCents(v, label = '金额') {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  if (typeof n !== 'number' || !Number.isInteger(n) || Math.abs(n) > MAX_AMOUNT_CENTS) {
    fail(400, `${label}不合法`, 'INVALID_AMOUNT');
  }
  return n;
}

export function requirePositiveId(v, label = 'ID') {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) fail(400, `${label}不合法`, 'INVALID_ID');
  return n;
}

export function parseOptionalId(v) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) fail(400, 'ID 不合法', 'INVALID_ID');
  return n;
}

/** 清理文本：去首尾空白，按字符（码点）截断校验 */
export function requireText(v, { label, min = 1, max }) {
  const s = typeof v === 'string' ? v.trim() : '';
  const len = [...s].length;
  if (len < min) fail(400, min <= 1 ? `${label}不能为空` : `${label}至少 ${min} 个字`, 'INVALID_TEXT');
  if (len > max) fail(400, `${label}最多 ${max} 个字`, 'INVALID_TEXT');
  return s;
}

export function optionalNote(v) {
  if (v === undefined || v === null) return '';
  if (typeof v !== 'string') fail(400, '备注格式不合法', 'INVALID_NOTE');
  const s = v.trim();
  if ([...s].length > 100) fail(400, '备注最多 100 个字', 'INVALID_NOTE');
  return s;
}

export function toBool(v, fallback = false) {
  if (typeof v === 'boolean') return v;
  if (v === 1 || v === 0) return v === 1;
  if (v === 'true' || v === '1') return true;
  if (v === 'false' || v === '0') return false;
  return fallback;
}

export function requireMonth(v, fallback) {
  const s = v === undefined || v === null || v === '' ? fallback : String(v);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(s || '')) fail(400, '月份格式应为 YYYY-MM', 'INVALID_MONTH');
  return s;
}

export function requireDate(v, label = '日期') {
  const s = String(v ?? '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    fail(400, `${label}格式应为 YYYY-MM-DD`, 'INVALID_DATE');
  }
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) {
    fail(400, `${label}不是真实存在的日期`, 'INVALID_DATE');
  }
  return s;
}
