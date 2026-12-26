import type { Kind } from '@/types';

const nf = new Intl.NumberFormat('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 分 → "1,234.56"（不带货币符号，取绝对值） */
export function formatYuan(cents: number): string {
  return nf.format(Math.abs(Number(cents) || 0) / 100);
}

/** 分 → "¥1,234.56"（带符号：可选 auto 时正数带 +） */
export function formatMoney(cents: number, opts: { sign?: 'none' | 'auto' } = {}): string {
  const n = Number(cents) || 0;
  const abs = `¥${formatYuan(n)}`;
  if (opts.sign === 'auto') return `${n < 0 ? '-' : '+'}${abs}`;
  return `${n < 0 ? '-' : ''}${abs}`;
}

/** 收支方向 + 金额：支出 -¥28.00，收入 +¥8,500.00 */
export function formatTxAmount(kind: Kind, cents: number): string {
  return `${kind === 'income' ? '+' : '-'}¥${formatYuan(cents)}`;
}

/** 分 → 输入框里的元字符串（去掉无意义的小数 0）：2800 → "28"，2850 → "28.5"，2855 → "28.55" */
export function centsToYuanInput(cents: number): string {
  const n = (Number(cents) || 0) / 100;
  if (Number.isInteger(n)) return String(n);
  return String(Math.round(n * 100) / 100);
}

/** 元输入字符串 → 分（最多两位小数，非法返回 null，空串返回 null） */
export function yuanInputToCents(input: string): number | null {
  const s = String(input ?? '').trim();
  if (!s) return null;
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(s)) return null;
  const [intPart, frac = ''] = s.split('.');
  const cents = Number(intPart) * 100 + Number((frac + '00').slice(0, 2));
  return Number.isSafeInteger(cents) ? cents : null;
}

/** 金额输入框实时格式化：只保留数字与一个小数点、最多两位小数 */
export function sanitizeYuanInput(raw: string): string {
  let s = String(raw ?? '').replace(/[^\d.]/g, '');
  const firstDot = s.indexOf('.');
  if (firstDot >= 0) {
    s = s.slice(0, firstDot + 1) + s.slice(firstDot + 1).replace(/\./g, '');
    const [i, f] = s.split('.');
    s = `${(i || '0').slice(0, 7)}.${f.slice(0, 2)}`;
  } else {
    s = s.replace(/^0+(?=\d)/, '').slice(0, 7);
  }
  return s;
}
