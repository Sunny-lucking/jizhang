const DAY_MS = 86400000;
const BJ_OFFSET_MS = 8 * 3600 * 1000;

/** 全站统一使用的北京时间（不随服务器时区变化） */
export const BEIJING = 'Asia/Shanghai';

const partsFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: BEIJING,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

function partsOf(date) {
  const map = {};
  for (const p of partsFmt.formatToParts(date)) map[p.type] = p.value;
  return map;
}

/** 某一时刻 → 北京时间 'YYYY-MM-DD HH:mm:ss'（数据库 DATETIME 统一存这个口径） */
export function beijingNow(date = new Date()) {
  const p = partsOf(date);
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}

/** 今天（北京时间）'YYYY-MM-DD' */
export function todayYmd(date = new Date()) {
  return beijingNow(date).slice(0, 10);
}

export function currentMonth(date = new Date()) {
  return todayYmd(date).slice(0, 7);
}

/** 北京时间的 'YYYY-MM-DD HH:mm:ss' → 毫秒时间戳（游标用） */
export function beijingMsOf(datetime) {
  const s = String(datetime).replace(' ', 'T') + '+08:00';
  const ms = Date.parse(s);
  return Number.isNaN(ms) ? 0 : ms;
}

/** 毫秒时间戳 → 北京时间 'YYYY-MM-DD HH:mm:ss' */
export function datetimeFromMs(ms) {
  return beijingNow(new Date(Number(ms)));
}

/** 今天（北京时间）的起止：['YYYY-MM-DD 00:00:00', 明天 'YYYY-MM-DD 00:00:00') */
export function todayRange(date = new Date()) {
  const day = todayYmd(date);
  return { start: `${day} 00:00:00`, end: `${nextDay(day)} 00:00:00`, day };
}

/* ---------------- 自然日工具（纯字符串运算，UTC 计算避免夏令时干扰） ---------------- */

function utcMs(ymd) {
  const [y, m, d] = String(ymd).split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const ms = utcMs(s);
  if (Number.isNaN(ms)) return false;
  return new Date(ms).toISOString().slice(0, 10) === s;
}

export function isValidMonth(s) {
  return typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
}

export function addDays(ymd, n) {
  return new Date(utcMs(ymd) + n * DAY_MS).toISOString().slice(0, 10);
}

export function nextDay(ymd) {
  return addDays(ymd, 1);
}

export function prevDay(ymd) {
  return addDays(ymd, -1);
}

/** 自然月范围：{ start: 'YYYY-MM-01', end: 'YYYY-MM-最后一天' } */
export function monthRange(month) {
  const [y, m] = String(month).split('-').map(Number);
  const start = `${month}-01`;
  const end = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  return { start, end };
}

export function daysInMonth(month) {
  const { end } = monthRange(month);
  return Number(end.slice(8, 10));
}

/** 该月每一天 ['YYYY-MM-DD', ...] */
export function eachDay(month) {
  const n = daysInMonth(month);
  const out = [];
  for (let d = 1; d <= n; d++) out.push(`${month}-${String(d).padStart(2, '0')}`);
  return out;
}

/** 月份加减：addMonths('2026-01', -1) → '2025-12' */
export function addMonths(month, n) {
  const [y, m] = String(month).split('-').map(Number);
  const idx = y * 12 + (m - 1) + n;
  const ny = Math.floor(idx / 12);
  const nm = idx % 12;
  return `${ny}-${String(nm + 1).padStart(2, '0')}`;
}

/** 周一 = 1 … 周日 = 7 */
export function weekdayOf(ymd) {
  const w = new Date(utcMs(ymd)).getUTCDay();
  return w === 7 ? 0 : w;
}

export function monthOf(ymd) {
  return String(ymd).slice(0, 7);
}

/** 解析分页游标 "<ms>_<id>"（或纯数字 id） */
export function parseMsCursor(raw) {
  if (!raw) return null;
  const s = String(raw);
  const idx = s.indexOf('_');
  if (idx <= 0) return null;
  const ms = Number(s.slice(0, idx));
  const id = s.slice(idx + 1);
  if (!Number.isFinite(ms) || ms <= 0 || !id) return null;
  return { ms, datetime: datetimeFromMs(ms), id };
}
