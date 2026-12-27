import type {
  Account,
  BootstrapResponse,
  BudgetsResponse,
  Category,
  FeedResponse,
  Kind,
  ReactionItem,
  ReactionCode,
  ReportReason,
  StatsResponse,
  Transaction,
  TxListResponse,
  TxPayload,
  TxQuery,
} from '@/types';

/** 业务接口统一前缀 /jz/api（本地由 Vite 代理到 8793，线上由 Nginx 反代到本服务） */
const API_BASE = '/jz/api';

export class ApiError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

let unauthorizedHandler: (() => void) | null = null;

/** 全局 401 回调：游客访问受限接口 / 会话失效时弹出共享登录弹窗 */
export function setUnauthorizedHandler(fn: (() => void) | null): void {
  unauthorizedHandler = fn;
}

async function request<T>(path: string, opts: { method?: string; body?: unknown; silent401?: boolean } = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: opts.method || 'GET',
    credentials: 'include',
    headers: opts.body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const err = new ApiError(
      typeof data.error === 'string' ? data.error : `请求失败（${res.status}）`,
      res.status,
      typeof data.code === 'string' ? data.code : undefined,
    );
    // 只读拉取（silent401）未登录时不自动弹登录框，只有用户主动操作才提醒登录
    if (res.status === 401 && !opts.silent401 && unauthorizedHandler) unauthorizedHandler();
    throw err;
  }
  return data as T;
}

function qs(params: Record<string, unknown>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === '') continue;
    sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export const api = {
  // 启动数据
  bootstrap: () => request<BootstrapResponse>('/bootstrap', { silent401: true }),

  // 广场：scope=mine 只看自己的公开动态（需登录），scope=all 看所有人
  feed: (cursor?: string | null, limit = 20, scope: 'mine' | 'all' = 'all') =>
    request<FeedResponse>(`/feed${qs({ cursor, limit, scope })}`, { silent401: true }),
  like: (id: number, on: boolean) => request<{ likeCount: number; likedByMe: boolean }>(`/feed/${id}/like`, { method: 'POST', body: { on } }),
  react: (id: number, code: ReactionCode | null) =>
    request<{ reactions: ReactionItem[] }>(`/feed/${id}/reaction`, { method: 'POST', body: { code } }),
  report: (id: number, body: { reason: ReportReason; detail?: string }) =>
    request<{ ok: boolean }>(`/feed/${id}/report`, { method: 'POST', body }),

  // 账本明细
  transactions: (params: TxQuery = {}) =>
    request<TxListResponse>(
      `/transactions${qs({
        month: params.month,
        from: params.from,
        to: params.to,
        kind: params.kind && params.kind !== 'all' ? params.kind : undefined,
        categoryIds: params.categoryIds?.length ? params.categoryIds.join(',') : undefined,
        accountId: params.accountId ?? undefined,
        q: params.q,
        minCents: params.minCents ?? undefined,
        maxCents: params.maxCents ?? undefined,
        cursor: params.cursor,
        limit: params.limit,
      })}`,
      { silent401: true },
    ),
  uploadImage: async (file: File): Promise<{ url: string }> => {
    const res = await fetch(`${API_BASE}/uploads`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: file,
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      const err = new ApiError(
        typeof data.error === 'string' ? data.error : `上传失败（${res.status}）`,
        res.status,
        typeof data.code === 'string' ? data.code : undefined,
      );
      if (res.status === 401 && unauthorizedHandler) unauthorizedHandler();
      throw err;
    }
    return data as { url: string };
  },
  createTx: (body: TxPayload) => request<{ transaction: Transaction }>('/transactions', { method: 'POST', body }),
  updateTx: (id: number, body: Partial<TxPayload>) =>
    request<{ transaction: Transaction }>(`/transactions/${id}`, { method: 'PUT', body }),
  deleteTx: (id: number) => request<{ ok: boolean }>(`/transactions/${id}`, { method: 'DELETE' }),

  // 分类
  categories: () => request<{ categories: Category[] }>('/categories', { silent401: true }),
  createCategory: (body: { kind: Kind; name: string; icon: string }) =>
    request<{ category: Category }>('/categories', { method: 'POST', body }),
  updateCategory: (id: number, body: Partial<Pick<Category, 'name' | 'icon' | 'archived' | 'sort'>>) =>
    request<{ category: Category }>(`/categories/${id}`, { method: 'PUT', body }),
  deleteCategory: (id: number) => request<{ ok: boolean }>(`/categories/${id}`, { method: 'DELETE' }),
  reorderCategories: (kind: Kind, ids: number[]) =>
    request<{ ok: boolean }>('/categories/order', { method: 'PUT', body: { kind, ids } }),

  // 账户
  accounts: () => request<{ accounts: Account[] }>('/accounts', { silent401: true }),
  createAccount: (body: { name: string; type: string; initialBalanceCents: number }) =>
    request<{ account: Account }>('/accounts', { method: 'POST', body }),
  updateAccount: (id: number, body: Partial<Pick<Account, 'name' | 'type' | 'initialBalanceCents' | 'archived'>>) =>
    request<{ account: Account }>(`/accounts/${id}`, { method: 'PUT', body }),
  deleteAccount: (id: number) => request<{ ok: boolean }>(`/accounts/${id}`, { method: 'DELETE' }),

  // 预算
  budgets: (month: string) => request<BudgetsResponse>(`/budgets${qs({ month })}`, { silent401: true }),
  setBudget: (body: { month: string; categoryId?: number; amountCents: number }) =>
    request<{ budget: { month: string; categoryId: number; amountCents: number } }>('/budgets', { method: 'PUT', body }),
  deleteBudget: (month: string, categoryId = 0) => request<{ ok: boolean }>(`/budgets${qs({ month, categoryId })}`, { method: 'DELETE' }),
  copyBudgets: (fromMonth: string, toMonth: string) =>
    request<{ copied: number }>('/budgets/copy', { method: 'POST', body: { fromMonth, toMonth } }),

  // 统计
  stats: (period: 'month' | 'year', month: string) => request<StatsResponse>(`/stats${qs({ period, month })}`, { silent401: true }),
};
