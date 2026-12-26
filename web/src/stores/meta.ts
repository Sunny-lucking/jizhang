import { defineStore } from 'pinia';
import { api } from '@/api/client';
import type { Account, Category, Kind, Transaction } from '@/types';

/** 账户 / 分类等启动数据；version 用于写操作后通知各页面重新拉取自己的数据 */
export const useMetaStore = defineStore('meta', {
  state: () => ({
    accounts: [] as Account[],
    categories: [] as Category[],
    loaded: false,
    loading: false,
    version: 0,
    lastReason: '' as string,
  }),
  getters: {
    activeAccounts(state): Account[] {
      return state.accounts.filter((a) => !a.archived).sort((a, b) => a.sort - b.sort || a.id - b.id);
    },
    archivedAccounts(state): Account[] {
      return state.accounts.filter((a) => a.archived).sort((a, b) => a.sort - b.sort || a.id - b.id);
    },
    totalAssetsCents(state): number {
      return state.accounts.filter((a) => !a.archived).reduce((sum, a) => sum + a.balanceCents, 0);
    },
  },
  actions: {
    async refresh(): Promise<void> {
      if (this.loading) return;
      this.loading = true;
      try {
        const r = await api.bootstrap();
        if (r.user) {
          this.accounts = r.accounts || [];
          this.categories = r.categories || [];
        } else {
          this.accounts = [];
          this.categories = [];
        }
        this.loaded = true;
      } finally {
        this.loading = false;
      }
    },
    /** 记一笔 / 编辑 / 删除后调用：递增版本号触发页面刷新 */
    bump(reason = ''): void {
      this.version++;
      this.lastReason = reason;
    },
    categoriesOf(kind: Kind): Category[] {
      return this.categories
        .filter((c) => c.kind === kind && !c.archived)
        .sort((a, b) => a.sort - b.sort || a.id - b.id);
    },
    accountById(id: number): Account | undefined {
      return this.accounts.find((a) => a.id === id);
    },
    reset(): void {
      this.accounts = [];
      this.categories = [];
      this.loaded = false;
    },
  },
});

export const useRecordStore = defineStore('record', {
  state: () => ({
    open: false,
    editing: null as Transaction | null,
    /** 未登录时点了「记一笔」：登录成功后自动接着打开记账面板 */
    pendingAdd: false,
  }),
  actions: {
    openNew(): void {
      this.editing = null;
      this.pendingAdd = false;
      this.open = true;
    },
    openEdit(tx: Transaction): void {
      this.editing = tx;
      this.pendingAdd = false;
      this.open = true;
    },
    requestNewAfterLogin(): void {
      this.pendingAdd = true;
    },
    takePendingAdd(): boolean {
      const pending = this.pendingAdd;
      this.pendingAdd = false;
      return pending;
    },
    clearPendingAdd(): void {
      this.pendingAdd = false;
    },
    close(): void {
      this.open = false;
      this.editing = null;
    },
  },
});
