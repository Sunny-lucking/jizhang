<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useAuthStore } from '@peigexing/auth-kit/vue';
import { api } from '@/api/client';
import LedgerTabs from '@/components/LedgerTabs.vue';
import MonthSwitcher from '@/components/MonthSwitcher.vue';
import AmountInputDialog from '@/components/AmountInputDialog.vue';
import { useMetaStore } from '@/stores/meta';
import { toast } from '@/stores/toast';
import { askConfirm } from '@/stores/confirm';
import { formatYuan } from '@/lib/money';
import { addMonths, currentMonth, daysInMonth, monthLabel, todayYmd } from '@/lib/date';
import type { BudgetsResponse, Category } from '@/types';

const meta = useMetaStore();
const auth = useAuthStore();

const month = ref(currentMonth());
const data = ref<BudgetsResponse | null>(null);
const prevData = ref<BudgetsResponse | null>(null);
const loading = ref(true);
const error = ref('');
let seq = 0;

const prevMonth = computed(() => addMonths(month.value, -1));

/* ---------- 金额弹窗 ---------- */
const dialog = ref<{ open: boolean; title: string; hint: string; initialCents: number | null; confirmText: string }>({
  open: false,
  title: '',
  hint: '',
  initialCents: null,
  confirmText: '保存',
});
let dialogAction: ((cents: number) => Promise<void>) | null = null;

function openDialog(opts: { title: string; hint?: string; initialCents?: number | null; confirmText?: string }, action: (cents: number) => Promise<void>) {
  dialogAction = action;
  dialog.value = { open: true, title: opts.title, hint: opts.hint || '', initialCents: opts.initialCents ?? null, confirmText: opts.confirmText || '保存' };
}

async function onDialogConfirm(cents: number) {
  const fn = dialogAction;
  dialog.value.open = false;
  dialogAction = null;
  if (!fn) return;
  try {
    await fn(cents);
  } catch (err) {
    toast(err instanceof Error ? err.message : '保存失败', 'error');
  }
}

function emptyBudgets(): BudgetsResponse {
  return {
    month: month.value,
    isCurrentMonth: month.value === currentMonth(),
    spentCents: 0,
    total: null,
    items: [],
  };
}

/* ---------- 数据 ---------- */
async function load() {
  // 游客：不请求接口，按 0 值空态展示；写操作时再提醒登录
  if (!auth.user) {
    seq++;
    loading.value = false;
    error.value = '';
    data.value = emptyBudgets();
    prevData.value = null;
    return;
  }
  const mySeq = ++seq;
  loading.value = true;
  error.value = '';
  try {
    const [cur, prev] = await Promise.all([api.budgets(month.value), api.budgets(prevMonth.value).catch(() => null)]);
    if (mySeq !== seq) return;
    data.value = cur;
    prevData.value = prev;
  } catch (err) {
    if (mySeq === seq) error.value = err instanceof Error ? err.message : '加载失败';
  } finally {
    if (mySeq === seq) loading.value = false;
  }
}

watch([month, () => meta.version], () => {
  void load();
});

// 登录后加载预算；退出后回到 0 值空态
watch(
  () => auth.user?.id,
  () => {
    void load();
  },
);

/** 预算相关操作都需要登录 */
function requireLogin(): boolean {
  if (auth.user) return true;
  auth.openLogin();
  return false;
}

/* ---------- 进度状态 ---------- */
function barClass(percent: number) {
  if (percent >= 100) return 'danger';
  if (percent >= 70) return 'warn';
  return 'ok';
}
const totalState = computed<'none' | 'ok' | 'warn' | 'danger'>(() => {
  const t = data.value?.total;
  if (!t) return 'none';
  const p = t.percent;
  return p >= 100 ? 'danger' : p >= 70 ? 'warn' : 'ok';
});
const totalWidth = computed(() => `${Math.min(100, Math.max(0, data.value?.total?.percent ?? 0))}%`);

const remainingDays = computed(() => {
  if (!data.value?.isCurrentMonth) return 0;
  return daysInMonth(month.value) - Number(todayYmd().slice(8, 10)) + 1;
});

const prevCopyLabel = computed(() => {
  const t = prevData.value?.total;
  return t ? `沿用上月预算（¥${formatYuan(t.budgetCents)}）` : '';
});
const prevHasAny = computed(() => Boolean(prevData.value?.total || prevData.value?.items.length));

/* ---------- 操作 ---------- */
function setTotal() {
  if (!requireLogin()) return;
  openDialog(
    { title: '设置总预算', hint: `${monthLabel(month.value)} 的支出上限（元）`, initialCents: data.value?.total?.budgetCents ?? null },
    async (cents) => {
      await api.setBudget({ month: month.value, categoryId: 0, amountCents: cents });
      toast('总预算已保存', 'success');
      await load();
    },
  );
}

async function removeTotal() {
  if (!requireLogin()) return;
  const ok = await askConfirm({ title: '删除本月总预算？', text: '删除后不再统计本月总预算进度，明细不受影响。', confirmText: '删除', danger: true });
  if (!ok) return;
  try {
    await api.deleteBudget(month.value, 0);
    toast('已删除总预算', 'success');
    await load();
  } catch (err) {
    toast(err instanceof Error ? err.message : '删除失败', 'error');
  }
}

async function copyPrev() {
  if (!requireLogin()) return;
  try {
    const r = await api.copyBudgets(prevMonth.value, month.value);
    if (r.copied > 0) toast(`已沿用上月预算 ${r.copied} 项`, 'success');
    else toast('上月没有可沿用的预算，或本月已全部设置');
    await load();
  } catch (err) {
    toast(err instanceof Error ? err.message : '沿用失败', 'error');
  }
}

/* ---------- 分类预算 ---------- */
const pickerOpen = ref(false);
const budgetedIds = computed(() => new Set((data.value?.items || []).map((x) => x.categoryId)));
const candidates = computed<Category[]>(() => meta.categoriesOf('expense').filter((c) => !budgetedIds.value.has(c.id)));

function addCategoryBudget() {
  if (!requireLogin()) return;
  if (!candidates.value.length) {
    toast('所有支出分类都已设置预算');
    return;
  }
  pickerOpen.value = true;
}

function onPickCategory(c: Category) {
  pickerOpen.value = false;
  if (!requireLogin()) return;
  const existing = data.value?.items.find((x) => x.categoryId === c.id);
  openDialog(
    {
      title: `「${c.name}」预算`,
      hint: `${monthLabel(month.value)} 这个分类的支出上限（元）`,
      initialCents: existing?.budgetCents ?? null,
    },
    async (cents) => {
      await api.setBudget({ month: month.value, categoryId: c.id, amountCents: cents });
      toast(`「${c.name}」预算已保存`, 'success');
      await load();
    },
  );
}

function editItem(categoryId: number, name: string, current: number) {
  if (!requireLogin()) return;
  openDialog(
    { title: `「${name}」预算`, hint: `${monthLabel(month.value)} 这个分类的支出上限（元）`, initialCents: current },
    async (cents) => {
      await api.setBudget({ month: month.value, categoryId, amountCents: cents });
      toast(`「${name}」预算已保存`, 'success');
      await load();
    },
  );
}

async function removeItem(categoryId: number, name: string) {
  if (!requireLogin()) return;
  const ok = await askConfirm({ title: `删除「${name}」的预算？`, text: '只删除这个分类的预算上限，流水不受影响。', confirmText: '删除', danger: true });
  if (!ok) return;
  try {
    await api.deleteBudget(month.value, categoryId);
    toast('已删除', 'success');
    await load();
  } catch (err) {
    toast(err instanceof Error ? err.message : '删除失败', 'error');
  }
}

onMounted(() => {
  void load();
});
</script>

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h1 class="page-title">账本</h1>
        <div class="page-sub">预算 · 给花钱设个上限，超支一眼看到</div>
      </div>
    </div>

    <LedgerTabs />

    <MonthSwitcher v-model="month" />

    <div v-if="loading && !data" class="card" style="padding: 18px">
      <div class="skeleton" style="height: 76px"></div>
      <div class="skeleton" style="height: 120px; margin-top: 12px"></div>
    </div>

    <div v-else-if="error && !data" class="card empty">
      <div class="empty-emoji" aria-hidden="true">😵</div>
      <h3>加载失败</h3>
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load">重试</button>
    </div>

    <template v-else-if="data">
      <!-- 总预算 -->
      <section v-if="data.total" class="card total-card" :class="totalState">
        <div class="row between" style="align-items: flex-start">
          <div>
            <div class="muted tiny">{{ data.isCurrentMonth ? '本月总预算' : `${monthLabel(month)}总预算` }}</div>
            <div class="total-num num">
              ¥{{ formatYuan(data.total.spentCents) }}
              <span class="total-of num">/ ¥{{ formatYuan(data.total.budgetCents) }}</span>
            </div>
          </div>
          <div class="row" style="gap: 4px">
            <button type="button" class="btn btn-sm btn-ghost" @click="setTotal">修改</button>
            <button type="button" class="btn-icon" aria-label="删除总预算" @click="removeTotal">🗑️</button>
          </div>
        </div>

        <div class="bar" style="margin-top: 10px"><i class="bar-fill" :class="totalState" :style="{ width: totalWidth }"></i></div>

        <div class="row between" style="margin-top: 8px; gap: 10px; flex-wrap: wrap">
          <span class="small" :class="{ 'danger-text': data.total.remainingCents < 0, 'warn-text': totalState === 'warn' }">
            <template v-if="data.total.remainingCents >= 0">剩余 ¥{{ formatYuan(data.total.remainingCents) }}</template>
            <template v-else>已超支 ¥{{ formatYuan(data.total.remainingCents) }}</template>
          </span>
          <span class="num tiny" :class="{ 'danger-text': totalState === 'danger', 'warn-text': totalState === 'warn' }">
            已用 {{ data.total.percent }}%
            <template v-if="totalState === 'danger'"> · 预算已用完</template>
            <template v-else-if="totalState === 'warn'"> · 接近预算，注意节奏</template>
          </span>
        </div>

        <div v-if="data.total.dailyAvailableCents != null" class="daily num">
          日均可用 <b>¥{{ formatYuan(data.total.dailyAvailableCents) }}</b>
          <span class="muted tiny">（本月还剩 {{ remainingDays }} 天，含今天）</span>
        </div>
      </section>

      <section v-else class="card total-card none">
        <div class="muted tiny">总预算</div>
        <div style="font-size: 15px; font-weight: 600; margin-top: 4px">{{ data.isCurrentMonth ? '本月' : monthLabel(month) }}还没有设置总预算</div>
        <p class="muted small" style="margin-top: 4px">设一个支出上限，页面会实时显示已用比例、剩余金额与日均可用。</p>
        <div class="row wrap" style="gap: 8px; margin-top: 12px">
          <button type="button" class="btn btn-primary btn-sm" @click="setTotal">设置总预算</button>
          <button v-if="prevCopyLabel" type="button" class="btn btn-ghost btn-sm" @click="copyPrev">{{ prevCopyLabel }}</button>
          <button v-else-if="prevHasAny" type="button" class="btn btn-ghost btn-sm" @click="copyPrev">沿用上月预算</button>
        </div>
      </section>

      <!-- 分类预算 -->
      <div class="section-title">
        <span>分类预算</span>
        <button type="button" class="btn-link" @click="addCategoryBudget">＋ 添加分类预算</button>
      </div>

      <div v-if="!data.items.length" class="card empty" style="padding: 28px 18px">
        <div class="empty-emoji" aria-hidden="true">🎯</div>
        <h3>还没有分类预算</h3>
        <p>给常花钱的分类（比如餐饮、购物）单独设个上限，超支时进度条会变红。</p>
        <button type="button" class="btn btn-soft btn-sm" @click="addCategoryBudget">添加分类预算</button>
      </div>

      <div v-else class="card cat-budget-list">
        <div v-for="it in data.items" :key="it.categoryId" class="cb-row">
          <button type="button" class="cb-main" :aria-label="`修改 ${it.category.name} 预算`" @click="editItem(it.categoryId, it.category.name, it.budgetCents)">
            <span class="cat-icon" style="width: 36px; height: 36px; font-size: 18px" aria-hidden="true">{{ it.category.icon || '📦' }}</span>
            <span class="grow" style="min-width: 0">
              <span class="row between" style="gap: 8px">
                <span class="cb-name ell">{{ it.category.name }}</span>
                <span class="num tiny" :class="{ 'danger-text': it.percent >= 100, 'warn-text': it.percent >= 70 && it.percent < 100 }">
                  已用 {{ it.percent }}%
                </span>
              </span>
              <span class="bar" style="display: block; margin: 5px 0 4px"><i class="bar-fill" :class="barClass(it.percent)" :style="{ width: `${Math.min(100, it.percent)}%` }"></i></span>
              <span class="row between tiny muted">
                <span class="num">¥{{ formatYuan(it.spentCents) }} / ¥{{ formatYuan(it.budgetCents) }}</span>
                <span class="num" :class="{ 'danger-text': it.remainingCents < 0 }">
                  {{ it.remainingCents >= 0 ? `剩 ¥${formatYuan(it.remainingCents)}` : `超支 ¥${formatYuan(it.remainingCents)}` }}
                </span>
              </span>
            </span>
          </button>
          <button type="button" class="btn-icon cb-del" :aria-label="`删除 ${it.category.name} 预算`" @click="removeItem(it.categoryId, it.category.name)">✕</button>
        </div>
      </div>

      <p class="hint" style="margin-top: 10px">
        预算按月单独维护，不自动结转；「沿用上月预算」只会补上本月缺失的项，不会覆盖已有预算。分类预算合计可以超过总预算。
      </p>
    </template>

    <!-- 选择分类 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="pickerOpen" class="overlay" @click.self="pickerOpen = false">
          <section class="sheet narrow" role="dialog" aria-modal="true" aria-label="选择要设置预算的分类">
            <div class="handle"></div>
            <div class="sheet-head">
              <span style="width: 32px"></span>
              <div class="sheet-title">选择分类</div>
              <button type="button" class="sheet-close" aria-label="关闭" @click="pickerOpen = false">✕</button>
            </div>
            <div class="sheet-body">
              <p class="hint" style="margin-bottom: 10px">只能给支出分类设置预算；已设置过的分类可在列表里直接修改。</p>
              <div v-if="candidates.length" class="pick-grid">
                <button v-for="c in candidates" :key="c.id" type="button" class="pick-item" @click="onPickCategory(c)">
                  <span style="font-size: 21px" aria-hidden="true">{{ c.icon }}</span>
                  <span class="tiny">{{ c.name }}</span>
                </button>
              </div>
              <div v-else class="empty" style="padding: 20px 0">
                <p>所有支出分类都已设置预算。</p>
              </div>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>

    <AmountInputDialog
      :open="dialog.open"
      :title="dialog.title"
      :hint="dialog.hint"
      :initial-cents="dialog.initialCents"
      :confirm-text="dialog.confirmText"
      @close="dialog.open = false"
      @confirm="onDialogConfirm"
    />
  </div>
</template>

<style scoped>
.total-card {
  padding: 16px 18px;
}
.total-card.warn {
  border-color: #f6d9a8;
  background: #fffdf8;
}
.total-card.danger {
  border-color: #f3c1c1;
  background: #fffafa;
}
.total-card.none {
  border-style: dashed;
}
.total-num {
  font-size: 26px;
  font-weight: 700;
  line-height: 1.3;
  margin-top: 2px;
}
.total-of {
  font-size: 14px;
  font-weight: 500;
  color: var(--ink-3);
}
.bar {
  display: block;
  height: 8px;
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
.warn-text {
  color: var(--warn);
}
.daily {
  margin-top: 8px;
  font-size: 12.5px;
  color: var(--ink-2);
  background: var(--bg-2);
  border-radius: 10px;
  padding: 7px 10px;
}
.cat-budget-list {
  padding: 2px 8px 2px 6px;
}
.cb-row {
  display: flex;
  align-items: center;
  gap: 2px;
  border-bottom: 1px solid var(--line);
}
.cb-row:last-child {
  border-bottom: none;
}
.cb-main {
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 4px;
  text-align: left;
  border-radius: 10px;
}
.cb-main:hover {
  background: var(--bg-2);
}
.cb-name {
  font-size: 14px;
  font-weight: 600;
}
.cb-del {
  width: 32px;
  height: 32px;
  font-size: 13px;
  color: var(--ink-3);
  flex: none;
}
.pick-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.pick-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 10px 4px;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: #fff;
}
.pick-item:hover {
  border-color: var(--brand);
  background: var(--brand-soft);
}
</style>
