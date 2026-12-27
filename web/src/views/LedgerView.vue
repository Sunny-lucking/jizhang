<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useAuthStore } from '@peigexing/auth-kit/vue';
import { api } from '@/api/client';
import LedgerTabs from '@/components/LedgerTabs.vue';
import MonthSwitcher from '@/components/MonthSwitcher.vue';
import FilterSheet from '@/components/FilterSheet.vue';
import TopProgress from '@/components/TopProgress.vue';
import CuteImage from '@/components/CuteImage.vue';
import { useMetaStore, useRecordStore } from '@/stores/meta';
import { toast } from '@/stores/toast';
import { askConfirm } from '@/stores/confirm';
import { markRecentTx, uiState } from '@/stores/ui';
import { openImageViewer } from '@/stores/viewer';
import { formatTxAmount, formatYuan } from '@/lib/money';
import { currentMonth, dayLabel, monthLabel } from '@/lib/date';
import { thumbUrl } from '@/lib/image';
import type { LedgerFilters, Transaction, TxListResponse, TxQuery, TxSummary } from '@/types';

defineOptions({ name: 'LedgerView' });

const meta = useMetaStore();
const record = useRecordStore();
const auth = useAuthStore();

const month = ref(currentMonth());
const q = ref('');
const appliedQ = ref('');
let qTimer: number | undefined;

const filters = ref<LedgerFilters>({
  kind: 'all',
  categoryIds: [],
  accountId: null,
  minCents: null,
  maxCents: null,
  from: '',
  to: '',
});
const filterOpen = ref(false);
const actionTx = ref<Transaction | null>(null);

const items = ref<Transaction[]>([]);
const nextCursor = ref<string | null>(null);
const summary = ref<TxSummary>({ expenseCents: 0, incomeCents: 0, netCents: 0, count: 0 });
const loading = ref(true);
const refreshing = ref(false);
const loadingMore = ref(false);
const error = ref('');
const budget = ref<{ budgetCents: number; spentCents: number; percent: number } | null>(null);
let seq = 0;

const usingRange = computed(() => Boolean(filters.value.from || filters.value.to));
const hasFilters = computed(
  () =>
    filters.value.kind !== 'all' ||
    filters.value.categoryIds.length > 0 ||
    filters.value.accountId != null ||
    filters.value.minCents != null ||
    filters.value.maxCents != null ||
    usingRange.value,
);
const activeFilterCount = computed(() => {
  const f = filters.value;
  let n = 0;
  if (f.kind !== 'all') n++;
  if (f.categoryIds.length) n++;
  if (f.accountId != null) n++;
  if (f.minCents != null || f.maxCents != null) n++;
  if (f.from || f.to) n++;
  return n;
});
const isSearching = computed(() => Boolean(appliedQ.value) || hasFilters.value);

const sumTitle = computed(() => {
  if (isSearching.value) return '当前筛选 · 支出';
  return month.value === currentMonth() ? '本月支出' : `${monthLabel(month.value)}支出`;
});

const budgetClass = computed(() => {
  const p = budget.value?.percent ?? 0;
  if (p >= 100) return 'danger';
  if (p >= 70) return 'warn';
  return 'ok';
});
const budgetWidth = computed(() => `${Math.min(100, Math.max(0, budget.value?.percent ?? 0))}%`);

interface DayGroup {
  date: string;
  expenseCents: number;
  incomeCents: number;
  items: Transaction[];
}
const groups = computed<DayGroup[]>(() => {
  const map = new Map<string, DayGroup>();
  for (const t of items.value) {
    let g = map.get(t.occurredOn);
    if (!g) {
      g = { date: t.occurredOn, expenseCents: 0, incomeCents: 0, items: [] };
      map.set(t.occurredOn, g);
    }
    if (t.kind === 'expense') g.expenseCents += t.amountCents;
    else g.incomeCents += t.amountCents;
    g.items.push(t);
  }
  return [...map.values()];
});

function chipList(): { key: string; label: string; clear: () => void }[] {
  const f = filters.value;
  const list: { key: string; label: string; clear: () => void }[] = [];
  if (f.kind !== 'all') {
    list.push({
      key: 'kind',
      label: f.kind === 'expense' ? '仅支出' : '仅收入',
      clear: () => (filters.value = { ...filters.value, kind: 'all' }),
    });
  }
  if (f.categoryIds.length) {
    const names = meta.categories.filter((c) => f.categoryIds.includes(c.id)).map((c) => c.name);
    list.push({
      key: 'cat',
      label: `分类：${names.slice(0, 2).join('、')}${names.length > 2 ? ` 等 ${names.length} 个` : ''}`,
      clear: () => (filters.value = { ...filters.value, categoryIds: [] }),
    });
  }
  if (f.accountId != null) {
    const acc = meta.accountById(f.accountId);
    list.push({
      key: 'acc',
      label: `账户：${acc?.name || '已删除'}`,
      clear: () => (filters.value = { ...filters.value, accountId: null }),
    });
  }
  if (f.minCents != null || f.maxCents != null) {
    const min = f.minCents != null ? `¥${formatYuan(f.minCents)}` : '不限';
    const max = f.maxCents != null ? `¥${formatYuan(f.maxCents)}` : '不限';
    list.push({
      key: 'amount',
      label: `金额：${min} ~ ${max}`,
      clear: () => (filters.value = { ...filters.value, minCents: null, maxCents: null }),
    });
  }
  if (usingRange.value) {
    list.push({
      key: 'range',
      label: `日期：${f.from || '最早'} ~ ${f.to || '今天'}`,
      clear: () => (filters.value = { ...filters.value, from: '', to: '' }),
    });
  }
  return list;
}

function clearAllFilters() {
  filters.value = { kind: 'all', categoryIds: [], accountId: null, minCents: null, maxCents: null, from: '', to: '' };
  q.value = '';
  appliedQ.value = '';
}

function buildQuery(cursor: string | null): TxQuery {
  const f = filters.value;
  const query: TxQuery = {
    kind: f.kind,
    categoryIds: f.categoryIds,
    accountId: f.accountId,
    minCents: f.minCents,
    maxCents: f.maxCents,
    q: appliedQ.value || undefined,
    cursor: cursor || undefined,
    limit: 50,
  };
  if (usingRange.value) {
    query.from = f.from || undefined;
    query.to = f.to || undefined;
  } else {
    query.month = month.value;
  }
  return query;
}

async function load(reset = true) {
  // 游客：不请求接口，页面按 0 值空态展示，写操作时再提醒登录
  if (!auth.user) {
    seq++;
    items.value = [];
    nextCursor.value = null;
    summary.value = { expenseCents: 0, incomeCents: 0, netCents: 0, count: 0 };
    budget.value = null;
    error.value = '';
    loading.value = false;
    refreshing.value = false;
    loadingMore.value = false;
    return;
  }
  const mySeq = ++seq;
  if (reset) {
    error.value = '';
    // 已有内容时保留旧列表 + 顶部细进度条，避免切月 / 筛选时整块白屏闪烁
    if (items.value.length) refreshing.value = true;
    else loading.value = true;
  }
  try {
    const r: TxListResponse = await api.transactions(buildQuery(reset ? null : nextCursor.value));
    if (mySeq !== seq) return;
    items.value = reset ? r.items : [...items.value, ...r.items];
    nextCursor.value = r.nextCursor;
    summary.value = r.summary;
  } catch (err) {
    if (mySeq === seq) {
      const msg = err instanceof Error ? err.message : '加载失败';
      if (reset && items.value.length) toast(msg, 'error');
      else error.value = msg;
    }
  } finally {
    if (mySeq === seq) {
      loading.value = false;
      refreshing.value = false;
      loadingMore.value = false;
    }
  }
}

async function loadMore() {
  if (!nextCursor.value || loadingMore.value || loading.value) return;
  loadingMore.value = true;
  await load(false);
}

async function loadBudget() {
  if (!auth.user) {
    budget.value = null;
    return;
  }
  try {
    const b = await api.budgets(month.value);
    budget.value = b.total
      ? { budgetCents: b.total.budgetCents, spentCents: b.total.spentCents, percent: b.total.percent }
      : null;
  } catch {
    budget.value = null;
  }
}

function applyFilters(v: LedgerFilters) {
  filters.value = v;
  filterOpen.value = false;
}

/** 记一笔需要登录：未登录时弹登录弹窗，登录成功后由 App 自动打开记账面板 */
function openAdd() {
  if (!auth.user) {
    record.requestNewAfterLogin();
    auth.openLogin();
    return;
  }
  record.openNew();
}

function txImages(tx: Transaction): string[] {
  return tx.images?.length ? tx.images : tx.imageUrl ? [tx.imageUrl] : [];
}

function openEdit(tx: Transaction) {
  if (!auth.user) {
    auth.openLogin();
    return;
  }
  record.openEdit(tx);
}

async function cancelPublic(tx: Transaction) {
  actionTx.value = null;
  if (!auth.user) {
    auth.openLogin();
    return;
  }
  const ok = await askConfirm({
    title: '取消公开这条记录？',
    text: '取消后它会立即从广场消失，账本明细不受影响。',
    confirmText: '取消公开',
  });
  if (!ok) return;
  try {
    await api.updateTx(tx.id, { isPublic: false, hideAmount: false });
    toast('已取消公开', 'success');
    meta.bump();
    void meta.refresh();
  } catch (err) {
    toast(err instanceof Error ? err.message : '操作失败', 'error');
  }
}

async function removeTx(tx: Transaction) {
  actionTx.value = null;
  if (!auth.user) {
    auth.openLogin();
    return;
  }
  const ok = await askConfirm({
    title: '删除这笔记录？',
    text: tx.isPublic ? '删除后，它也会立即从广场消失，相关点赞与回应一并清除。' : '删除后无法恢复。',
    confirmText: '删除',
    danger: true,
  });
  if (!ok) return;
  try {
    await api.deleteTx(tx.id);
    const restorePublic = tx.isPublic && !tx.adminHidden;
    toast('已删除', 'success', 6500, {
      label: '撤销',
      run: () => {
        void (async () => {
          try {
            const r = await api.createTx({
              kind: tx.kind,
              amountCents: tx.amountCents,
              categoryId: tx.categoryId,
              accountId: tx.accountId,
              occurredOn: tx.occurredOn,
              note: tx.note,
              images: txImages(tx),
              isPublic: restorePublic,
              hideAmount: restorePublic && tx.hideAmount,
            });
            markRecentTx(r.transaction.id);
            toast('已恢复这笔记录', 'success');
            meta.bump();
            void meta.refresh();
          } catch (err) {
            toast(err instanceof Error ? err.message : '恢复失败', 'error');
          }
        })();
      },
    });
    meta.bump();
    void meta.refresh();
  } catch (err) {
    toast(err instanceof Error ? err.message : '删除失败', 'error');
  }
}

watch(q, (v) => {
  window.clearTimeout(qTimer);
  qTimer = window.setTimeout(() => {
    appliedQ.value = v.trim();
  }, 300);
});

watch([month, appliedQ], () => {
  if (!auth.user) return;
  if (usingRange.value && !appliedQ.value) return;
  void load(true);
});

watch(
  () => filters.value,
  () => {
    if (auth.user) void load(true);
  },
  { deep: true },
);

watch(month, () => {
  if (auth.user) void loadBudget();
});

watch(
  () => meta.version,
  () => {
    if (!auth.user) return;
    void load(true);
    void loadBudget();
  },
);

// 登录 / 退出时切换账本数据：游客不请求接口，只显示登录引导
watch(
  () => auth.user?.id,
  (id) => {
    if (id) {
      void load(true);
      void loadBudget();
    } else {
      seq++;
      items.value = [];
      nextCursor.value = null;
      summary.value = { expenseCents: 0, incomeCents: 0, netCents: 0, count: 0 };
      budget.value = null;
      error.value = '';
      loading.value = false;
      refreshing.value = false;
      loadingMore.value = false;
      actionTx.value = null;
      filterOpen.value = false;
    }
  },
);

onMounted(() => {
  if (!auth.user) {
    loading.value = false;
    return;
  }
  void load(true);
  void loadBudget();
});

onBeforeUnmount(() => window.clearTimeout(qTimer));
</script>

<template>
  <div class="page">
    <TopProgress :show="refreshing" />
    <div class="page-head">
      <div>
        <h1 class="page-title">账本</h1>
        <div class="page-sub">按月回看每一笔，随时改、随时删</div>
      </div>
      <button type="button" class="btn btn-soft btn-sm" @click="openAdd">＋ 记一笔</button>
    </div>

    <LedgerTabs />

    <MonthSwitcher v-model="month" />

    <!-- 汇总卡 -->
    <section class="card sum-card">
      <div class="sum-top">
        <div>
          <div class="muted tiny">{{ sumTitle }}</div>
          <div class="sum-big num">¥{{ formatYuan(summary.expenseCents) }}</div>
        </div>
        <div class="sum-side">
          <div class="row between">
            <span class="muted tiny">收入</span>
            <span class="num income-text small bold">+¥{{ formatYuan(summary.incomeCents) }}</span>
          </div>
          <div class="row between">
            <span class="muted tiny">结余</span>
            <span class="num small bold" :class="{ 'danger-text': summary.netCents < 0 }">
              {{ summary.netCents < 0 ? '-' : '' }}¥{{ formatYuan(summary.netCents) }}
            </span>
          </div>
          <div class="row between">
            <span class="muted tiny">笔数</span>
            <span class="num small muted">{{ summary.count }} 笔</span>
          </div>
        </div>
      </div>

      <RouterLink v-if="budget && !usingRange" to="/budgets" class="budget-mini">
        <div class="row between" style="margin-bottom: 5px">
          <span class="tiny muted">本月总预算 ¥{{ formatYuan(budget.budgetCents) }} · 已用 {{ budget.percent }}%</span>
          <span class="tiny" :class="{ 'danger-text': budgetClass === 'danger', 'warn-text': budgetClass === 'warn' }">预算详情 ›</span>
        </div>
        <div class="bar"><i class="bar-fill" :class="budgetClass" :style="{ width: budgetWidth }"></i></div>
      </RouterLink>
    </section>

    <!-- 搜索 + 筛选 -->
    <div class="row" style="gap: 8px; margin-top: 12px">
      <div class="search">
        <span class="search-ico" aria-hidden="true">🔍</span>
        <input v-model="q" class="input" type="search" placeholder="搜索备注或分类" aria-label="搜索备注或分类" />
      </div>
      <button type="button" class="btn filter-btn" :class="{ 'btn-soft': hasFilters }" @click="filterOpen = true">
        筛选<span v-if="activeFilterCount" class="filter-count">{{ activeFilterCount }}</span>
      </button>
    </div>

    <div v-if="hasFilters" class="chips" style="margin-top: 8px">
      <button v-for="c in chipList()" :key="c.key" type="button" class="pill on" :title="`移除：${c.label}`" @click="c.clear()">
        {{ c.label }} <span aria-hidden="true">✕</span>
      </button>
      <button type="button" class="btn-link" @click="clearAllFilters">重置</button>
    </div>

    <!-- 列表三态 -->
    <div v-if="loading" class="groups">
      <div v-for="n in 3" :key="n" class="card" style="padding: 14px">
        <div class="skeleton" style="height: 12px; width: 40%"></div>
        <div class="skeleton" style="height: 46px; margin-top: 12px"></div>
      </div>
    </div>

    <div v-else-if="error && !items.length" class="card empty" style="margin-top: 12px">
      <div class="empty-emoji" aria-hidden="true">😵</div>
      <h3>加载失败</h3>
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load(true)">重试</button>
    </div>

    <div v-else-if="!items.length" class="card empty" style="margin-top: 12px">
      <div class="empty-emoji" aria-hidden="true">{{ isSearching ? '🔍' : '🧾' }}</div>
      <h3>{{ isSearching ? '没有符合条件的记录' : '这个月还没有记账' }}</h3>
      <p v-if="isSearching">换个关键词，或清空筛选条件再看看。</p>
      <p v-else>点右下角的「＋」记下第一笔，或看看上个月有没有需要补记的。</p>
      <button v-if="isSearching" type="button" class="btn" @click="clearAllFilters">清空筛选</button>
      <button v-else type="button" class="btn btn-primary" @click="openAdd">记一笔</button>
    </div>

    <div v-else class="groups" :class="{ 'is-refreshing': refreshing }" :aria-busy="refreshing">
      <div v-for="g in groups" :key="g.date" class="day-group">
        <div class="day-head">
          <span class="day-title">{{ dayLabel(g.date) }}</span>
          <span class="muted tiny num">支 ¥{{ formatYuan(g.expenseCents) }} · 收 ¥{{ formatYuan(g.incomeCents) }}</span>
        </div>
        <TransitionGroup name="txlist" tag="div" class="card tx-list" appear>
          <div
            v-for="(tx, idx) in g.items"
            :key="tx.id"
            class="tx-row"
            :class="{ 'just-added': uiState.recentTxId === tx.id }"
            :style="{ '--i': Math.min(idx, 8) }"
            role="button"
            tabindex="0"
            :aria-label="`编辑：${tx.category.name} ${formatTxAmount(tx.kind, tx.amountCents)}`"
            @click="openEdit(tx)"
            @keydown.enter="openEdit(tx)"
          >
            <span class="cat-icon" style="width: 38px; height: 38px; font-size: 19px" aria-hidden="true">{{ tx.category.icon || '📦' }}</span>
            <div class="grow">
              <div class="tx-title">
                <span class="ell">{{ tx.category.name }}</span>
                <span v-if="tx.isPublic && tx.adminHidden" class="badge muted">已下架</span>
                <span v-else-if="tx.isPublic && tx.hideAmount" class="badge">公开 · 隐藏金额</span>
                <span v-else-if="tx.isPublic" class="badge">公开</span>
              </div>
              <div class="tx-sub muted tiny ell">{{ tx.note || tx.account.name }}</div>
            </div>
            <button
              v-if="txImages(tx).length"
              type="button"
              class="tx-thumb-btn"
              :aria-label="`查看大图（共 ${txImages(tx).length} 张）`"
              @click.stop="openImageViewer(txImages(tx), 0)"
            >
              <CuteImage :src="thumbUrl(txImages(tx)[0], 160)" class="tx-thumb" alt="" loading="lazy" size="sm" />
              <span v-if="txImages(tx).length > 1" class="tx-thumb-count">{{ txImages(tx).length }}图</span>
            </button>
            <span class="tx-amt num" :class="{ income: tx.kind === 'income' }">{{ formatTxAmount(tx.kind, tx.amountCents) }}</span>
            <button type="button" class="btn-icon tx-more" aria-label="更多操作" @click.stop="actionTx = tx">···</button>
          </div>
        </TransitionGroup>
      </div>

      <div class="list-tail">
        <button v-if="nextCursor" type="button" class="btn btn-block" :disabled="loadingMore" @click="loadMore">
          <span v-if="loadingMore" class="spinner sm"></span>
          {{ loadingMore ? '加载中…' : '加载更早的记录' }}
        </button>
        <span v-else class="muted tiny">没有更多了</span>
      </div>
    </div>

    <FilterSheet :open="filterOpen" :value="filters" @close="filterOpen = false" @apply="applyFilters" />

    <!-- 单条记录操作 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="actionTx" class="overlay" @click.self="actionTx = null">
          <section class="sheet narrow" role="dialog" aria-modal="true" aria-label="记录操作">
            <div class="handle"></div>
            <div class="sheet-head">
              <span style="width: 32px"></span>
              <div class="sheet-title">{{ actionTx.category.icon }} {{ actionTx.category.name }} · {{ formatTxAmount(actionTx.kind, actionTx.amountCents) }}</div>
              <button type="button" class="sheet-close" aria-label="关闭" @click="actionTx = null">✕</button>
            </div>
            <div class="action-sheet">
              <button
                type="button"
                class="action-item"
                @click="
                  () => {
                    const t = actionTx;
                    actionTx = null;
                    if (t) openEdit(t);
                  }
                "
              >
                ✏️ 编辑这笔
              </button>
              <button v-if="actionTx.isPublic && !actionTx.adminHidden" type="button" class="action-item" @click="cancelPublic(actionTx)">
                🙈 取消公开
              </button>
              <button type="button" class="action-item danger" @click="removeTx(actionTx)">🗑️ 删除这笔</button>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.sum-card {
  padding: 16px 18px;
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease;
  animation: card-3d-in 0.46s cubic-bezier(0.22, 1, 0.36, 1) backwards;
}
@keyframes card-3d-in {
  from {
    opacity: 0;
    transform: perspective(900px) translateY(14px) rotateX(8deg) scale(0.97);
  }
  to {
    opacity: 1;
    transform: perspective(900px) translateY(0) rotateX(0deg) scale(1);
  }
}
@media (hover: hover) and (min-width: 960px) and (prefers-reduced-motion: no-preference) {
  .sum-card:hover {
    transform: perspective(1000px) rotateX(1.4deg) rotateY(1.2deg) translateY(-3px);
    box-shadow: var(--shadow-2);
  }
}
.sum-top {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}
.sum-big {
  font-size: 30px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.2px;
  margin-top: 2px;
  color: var(--expense);
}
.sum-side {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 132px;
  padding-bottom: 2px;
}
.budget-mini {
  display: block;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--line);
}
.warn-text {
  color: var(--warn);
}
.bar {
  height: 7px;
  border-radius: 999px;
  background: var(--bg-3);
  overflow: hidden;
}
.bar-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--expense);
  transition: width 0.3s ease;
}
.bar-fill.warn {
  background: var(--amber);
}
.bar-fill.danger {
  background: var(--danger);
}
.filter-btn {
  height: 40px;
  padding: 0 12px;
  flex: none;
}
.filter-count {
  display: inline-grid;
  place-items: center;
  min-width: 17px;
  height: 17px;
  padding: 0 4px;
  margin-left: 4px;
  border-radius: 999px;
  background: var(--brand);
  color: #fff;
  font-size: 10.5px;
  font-weight: 700;
}
.groups {
  margin-top: 14px;
  transition: opacity 0.18s ease;
}
.groups.is-refreshing {
  opacity: 0.55;
}
.day-group {
  margin-bottom: 14px;
}
.day-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 4px 6px;
}
.day-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--ink-2);
}
.tx-list {
  padding: 2px 8px 2px 10px;
}
.tx-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 0;
  border-bottom: 1px solid var(--line);
  cursor: pointer;
  border-radius: 8px;
  transition: background 0.12s ease;
}
.tx-row:last-child {
  border-bottom: none;
}
.tx-row:hover {
  background: var(--bg-2);
}
.tx-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 600;
  min-width: 0;
}
.tx-sub {
  margin-top: 1px;
}
.tx-amt {
  font-size: 15px;
  font-weight: 700;
  white-space: nowrap;
  flex: none;
  color: var(--expense);
}
.tx-amt.income {
  color: var(--income);
}
.tx-thumb-btn {
  position: relative;
  padding: 0;
  border: none;
  background: none;
  flex: none;
  border-radius: 9px;
  cursor: zoom-in;
  transition: transform 0.12s ease;
}
.tx-thumb-btn:active {
  transform: scale(0.94);
}
.tx-thumb-count {
  position: absolute;
  right: -4px;
  bottom: -4px;
  padding: 0 4px;
  height: 15px;
  line-height: 15px;
  border-radius: 999px;
  background: rgba(27, 27, 31, 0.78);
  color: #fff;
  font-size: 9px;
  font-weight: 700;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 0 0 1.5px #fff;
}
.tx-thumb {
  width: 38px;
  height: 38px;
  border-radius: 9px;
  object-fit: cover;
  border: 1px solid var(--line);
  background: var(--bg-3);
  display: block;
}
.tx-more {
  position: relative;
  width: 36px;
  height: 36px;
  font-size: 16px;
  color: var(--ink-3);
  flex: none;
}
.tx-more::after {
  content: '';
  position: absolute;
  inset: -4px;
}
.tx-more:active {
  background: var(--bg-3);
}
.txlist-enter-active {
  transition: opacity 0.22s ease, transform 0.22s cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: calc(var(--i, 0) * 26ms);
}
.txlist-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease, max-height 0.22s ease, padding 0.22s ease;
  max-height: 72px;
  overflow: hidden;
}
.txlist-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.txlist-leave-to {
  opacity: 0;
  transform: translateX(14px);
  max-height: 0;
  padding-top: 0;
  padding-bottom: 0;
  border-bottom-color: transparent;
}
.txlist-move {
  transition: transform 0.22s ease;
}
.list-tail {
  display: flex;
  justify-content: center;
  padding: 6px 0 4px;
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
}
.chips .pill {
  height: 28px;
}
</style>
