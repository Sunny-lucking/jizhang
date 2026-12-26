/** 日期工具：全部按北京时间（Asia/Shanghai）口径，与后端一致 */

const bjDateFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function todayYmd(date = new Date()): string {
  return bjDateFmt.format(date);
}

export function currentMonth(): string {
  return todayYmd().slice(0, 7);
}

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

/** 'YYYY-MM-DD' → 周一..周日 index（0 = 周一） */
export function mondayIndex(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number);
  const w = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return w === 0 ? 6 : w - 1;
}

const WEEK = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];

/** '2026-12-25' → '12月25日' */
export function shortDate(ymd: string): string {
  const [, m, d] = ymd.split('-');
  return `${Number(m)}月${Number(d)}日`;
}

/** 字符并分组标题：今天/昨天 + 星期 */
export function dayLabel(ymd: string, today = todayYmd()): string {
  const base = shortDate(ymd);
  if (ymd === today) return `今天 · ${base}`;
  if (ymd === yesterdayOf(today)) return `昨天 · ${base}`;
  return `${base} ${WEEK[mondayIndex(ymd)]}`;
}

export function yesterdayOf(ymd: string): string {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
}

export function monthLabel(month: string): string {
  const [y, m] = month.split('-');
  return `${y}年${Number(m)}月`;
}

export function daysInMonth(month: string): number {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number);
  const idx = y * 12 + (m - 1) + n;
  return `${Math.floor(idx / 12)}-${pad((idx % 12) + 1)}`;
}

/** 北京时间 'YYYY-MM-DD HH:mm:ss' → 毫秒 */
export function parseBeijing(datetime: string | null): number {
  if (!datetime) return 0;
  const ms = Date.parse(`${datetime.replace(' ', 'T')}+08:00`);
  return Number.isFinite(ms) ? ms : 0;
}

function hhmm(ms: number): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Shanghai',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(ms));
  return parts;
}

/** 相对时间：刚刚 / 5 分钟前 / 今天 14:05 / 昨天 21:10 / 12月24日 21:10 */
export function relativeTime(datetime: string | null, now = Date.now()): string {
  const ms = parseBeijing(datetime);
  if (!ms) return '';
  const diff = now - ms;
  if (diff < 60_000) return '刚刚';
  if (diff < 3600_000) return `${Math.floor(diff / 60_000)} 分钟前`;
  const day = todayYmd(new Date(ms));
  const today = todayYmd(new Date(now));
  if (day === today) return `今天 ${hhmm(ms)}`;
  if (day === yesterdayOf(today)) return `昨天 ${hhmm(ms)}`;
  return `${shortDate(day)} ${hhmm(ms)}`;
}

export { pad };
