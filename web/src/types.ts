import type { SharedUser } from '@peigexing/auth-kit/vue';

export type { SharedUser };

export type Kind = 'expense' | 'income';
export type AccountType = 'cash' | 'bank' | 'ewallet' | 'credit' | 'other';
export type ReactionCode = 'save' | 'same' | 'wow' | 'ouch';
export type ReportReason = 'spam' | 'abuse' | 'privacy' | 'other';

export interface Account {
  id: number;
  name: string;
  type: AccountType;
  initialBalanceCents: number;
  balanceCents: number;
  sort: number;
  archived: boolean;
}

export interface Category {
  id: number;
  kind: Kind;
  name: string;
  icon: string;
  sort: number;
  archived: boolean;
}

export interface TxCategory {
  id: number;
  name: string;
  icon: string;
}

export interface TxAccount {
  id: number;
  name: string;
  type: AccountType;
}

export interface Transaction {
  id: number;
  kind: Kind;
  amountCents: number;
  categoryId: number;
  accountId: number;
  occurredOn: string;
  note: string;
  /** 第一张图片（兼容旧字段） */
  imageUrl: string | null;
  /** 图片列表，最多 9 张 */
  images: string[];
  isPublic: boolean;
  hideAmount: boolean;
  adminHidden: boolean;
  publicAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  category: TxCategory;
  account: TxAccount;
}

export interface BootstrapResponse {
  user: SharedUser | null;
  accounts?: Account[];
  categories?: Category[];
}

export interface TxSummary {
  expenseCents: number;
  incomeCents: number;
  netCents: number;
  count: number;
}

export interface TxListResponse {
  items: Transaction[];
  nextCursor: string | null;
  range: { from: string; to: string };
  summary: TxSummary;
}

export interface TxQuery {
  month?: string;
  from?: string;
  to?: string;
  kind?: Kind | 'all';
  categoryIds?: number[];
  accountId?: number | null;
  q?: string;
  minCents?: number | null;
  maxCents?: number | null;
  cursor?: string | null;
  limit?: number;
}

export interface ReactionItem {
  code: ReactionCode;
  count: number;
  mine: boolean;
}

export interface FeedAuthor {
  id: string;
  name: string;
  avatar: string | null;
  avatarColor: string;
}

export interface FeedItem {
  id: number;
  kind: Kind;
  amountCents: number | null;
  hideAmount: boolean;
  category: { id: number | null; name: string; icon: string };
  note: string;
  imageUrl: string | null;
  images: string[];
  occurredOn: string;
  publicAt: string | null;
  createdAt?: string | null;
  /** 列表排序/显示用时间：公开记录为公开时间，私密记录为创建时间 */
  feedTime?: string | null;
  /** 是否公开到广场（「只看自己」范围里私密记录也会出现） */
  isPublic: boolean;
  adminHidden: boolean;
  author: FeedAuthor;
  isMine: boolean;
  likedByMe: boolean;
  likeCount: number;
  reactions: ReactionItem[];
}

export interface FeedResponse {
  items: FeedItem[];
  nextCursor: string | null;
  todayCount: number;
}

export interface BudgetTotal {
  budgetCents: number;
  spentCents: number;
  remainingCents: number;
  percent: number;
  dailyAvailableCents: number | null;
}

export interface BudgetItem {
  categoryId: number;
  category: { id: number; name: string; icon: string };
  budgetCents: number;
  spentCents: number;
  remainingCents: number;
  percent: number;
  over: boolean;
}

export interface BudgetsResponse {
  month: string;
  isCurrentMonth: boolean;
  spentCents: number;
  total: BudgetTotal | null;
  items: BudgetItem[];
}

export interface CategoryStat {
  categoryId: number;
  name: string;
  icon: string;
  amountCents: number;
  count: number;
  percent: number;
}

export interface SeriesPoint {
  key: string;
  label: string;
  expenseCents: number;
  incomeCents: number;
}

export interface StatsResponse {
  period: 'month' | 'year';
  anchorMonth: string;
  range: { from: string; to: string };
  kpi: {
    expenseCents: number;
    incomeCents: number;
    netCents: number;
    prevExpenseCents: number;
    prevIncomeCents: number;
    prevNetCents: number;
  };
  series: SeriesPoint[];
  byCategory: { expense: CategoryStat[]; income: CategoryStat[] };
}

/** 记一笔 / 编辑提交体 */
export interface TxPayload {
  kind: Kind;
  amountCents: number;
  categoryId: number;
  accountId: number;
  occurredOn: string;
  note: string;
  /** 图片列表（最多 9 张） */
  images?: string[];
  /** 旧字段，仅兼容旧版服务端 */
  imageUrl?: string | null;
  isPublic: boolean;
  hideAmount: boolean;
}

/** 明细页筛选条件 */
export interface LedgerFilters {
  kind: Kind | 'all';
  categoryIds: number[];
  accountId: number | null;
  minCents: number | null;
  maxCents: number | null;
  from: string;
  to: string;
}
