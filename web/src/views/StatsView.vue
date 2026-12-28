<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { useAuthStore } from '@peigexing/auth-kit/vue';
import { api } from '@/api/client';
import LedgerTabs from '@/components/LedgerTabs.vue';
import MonthSwitcher from '@/components/MonthSwitcher.vue';
import BarChart from '@/components/BarChart.vue';
import DonutChart from '@/components/DonutChart.vue';
import CountUpMoney from '@/components/CountUpMoney.vue';
import TopProgress from '@/components/TopProgress.vue';
import { useMetaStore, useRecordStore } from '@/stores/meta';
import { toast } from '@/stores/toast';
import { formatYuan } from '@/lib/money';
import { addMonths, currentMonth, monthLabel } from '@/lib/date';
import type { CategoryStat, Kind, StatsResponse } from '@/types';

const meta = useMetaStore();
const record = useRecordStore();
const auth = useAuthStore();

const period = ref<'month' | 'year'>('month');
const month = ref(currentMonth());
const kind = ref<Kind>('expense');
const data = ref<StatsResponse | null>(null);
const loading = ref(true);
const refreshing = ref(false);
const error = ref('');
const donutActive = ref<number | null>(null);
let seq = 0;

const PALETTE = ['#ff2b4e', '#0e9f6e', '#f59e0b', '#4d9de0', '#8b5cf6', '#ec4899', '#14b8a6', '#94a3b8'];

const year = computed(() => month.value.slice(0, 4));
const canNextYear = computed(() => year.value < currentMonth().slice(0, 4));

function emptyStats(): StatsResponse {
  return {
    period: period.value,
    anchorMonth: month.value,
    range: { from: '', to: '' },
    kpi: { expenseCents: 0, incomeCents: 0, netCents: 0, prevExpenseCents: 0, prevIncomeCents: 0, prevNetCents: 0 },
    series: [],
    byCategory: { expense: [], income: [] },
  };
}

async function load() {
  // 游客：不请求接口，按 0 值空态展示；写操作时再提醒登录
  if (!auth.user) {
    seq++;
    error.value = '';
    loading.value = false;
    refreshing.value = false;
    donutActive.value = null;
    data.value = emptyStats();
    return;
  }
  const mySeq = ++seq;
  error.value = '';
  if (data.value) refreshing.value = true;
  else loading.value = true;
  try {
    const r = await api.stats(period.value, month.value);
    if (mySeq !== seq) return;
    data.value = r;
    donutActive.value = null;
  } catch (err) {
    if (mySeq === seq) {
      const msg = err instanceof Error ? err.message : '加载失败';
      if (data.value) toast(msg, 'error');
      else error.value = msg;
    }
  } finally {
    if (mySeq === seq) {
      loading.value = false;
      refreshing.value = false;
    }
  }
}

function shiftYear(n: number) {
  const next = addMonths(month.value, n * 12);
  if (next > currentMonth()) return;
  month.value = next;
}

function changePct(cur: number, prev: number): number | null {
  if (!prev) return null;
  return Math.round(((cur - prev) / Math.abs(prev)) * 1000) / 10;
}

function pctText(cur: number, prev: number): string {
  const p = changePct(cur, prev);
  if (p == null) return '';
  return `较上期 ${p > 0 ? '+' : ''}${p}%`;
}

/** 金额字符数越多，字号越小，保证「结余」等大额负数在窄屏卡片里也能完整显示 */
function kpiSize(cents: number): string {
  const len = `${cents < 0 ? '-' : ''}¥${formatYuan(cents)}`.length;
  if (len >= 13) return 'size-3';
  if (len >= 11) return 'size-2';
  if (len >= 9) return 'size-1';
  return '';
}

const kpiCards = computed(() => {
  const k = data.value?.kpi;
  if (!k) return [];
  return [
    { title: '支出', cents: k.expenseCents, prev: k.prevExpenseCents, cls: 'expense', size: kpiSize(k.expenseCents) },
    { title: '收入', cents: k.incomeCents, prev: k.prevIncomeCents, cls: 'income', size: kpiSize(k.incomeCents) },
    { title: '结余', cents: k.netCents, prev: k.prevNetCents, cls: 'net', size: kpiSize(k.netCents) },
  ];
});

const hasData = computed(() => {
  const k = data.value?.kpi;
  return Boolean(k && (k.expenseCents > 0 || k.incomeCents > 0));
});

const barPoints = computed(() => (data.value?.series || []).map((s) => ({ label: s.label, expenseCents: s.expenseCents, incomeCents: s.incomeCents })));

interface DonutDatum {
  label: string;
  icon: string;
  amountCents: number;
  count: number;
  percent: number;
  color: string;
}
const donutData = computed<DonutDatum[]>(() => {
  const list: CategoryStat[] = [...(data.value?.byCategory[kind.value] || [])].sort((a, b) => b.amountCents - a.amountCents);
  const total = list.reduce((a, x) => a + x.amountCents, 0);
  if (!list.length || total <= 0) return [];
  const top = list.slice(0, 7);
  const rest = list.slice(7);
  const merged: DonutDatum[] = top.map((x) => ({
    label: x.name,
    icon: x.icon,
    amountCents: x.amountCents,
    count: x.count,
    percent: Math.round((x.amountCents / total) * 1000) / 10,
    color: '',
  }));
  if (rest.length) {
    const amountCents = rest.reduce((a, x) => a + x.amountCents, 0);
    merged.push({
      label: `其他（${rest.length} 个分类）`,
      icon: '📦',
      amountCents,
      count: rest.reduce((a, x) => a + x.count, 0),
      percent: Math.round((amountCents / total) * 1000) / 10,
      color: '',
    });
  }
  merged.forEach((d, i) => (d.color = PALETTE[i % PALETTE.length]));
  return merged;
});

const donutTotal = computed(() => donutData.value.reduce((a, x) => a + x.amountCents, 0));
const donutSegments = computed(() => donutData.value.map((d) => ({ label: d.label, value: d.amountCents, color: d.color })));

watch([period, month], () => {
  void load();
});
watch(
  () => meta.version,
  () => {
    if (auth.user) void load();
  },
);
// 登录后加载统计；退出后回到 0 值空态，不保留上一个账号的数据
watch(
  () => auth.user?.id,
  () => {
    void load();
  },
);
onMounted(() => {
  void load();
});

function openAdd() {
  if (!auth.user) {
    record.requestNewAfterLogin();
    auth.openLogin();
    return;
  }
  record.openNew();
}
</script>

<template>
  <div class="page">
    <TopProgress :show="refreshing" />
    <div class="page-head">
      <div>
        <h1 class="page-title">账本</h1>
        <div class="page-sub">统计 · 看清每一笔钱花在了哪里</div>
      </div>
      <button type="button" class="btn btn-soft btn-sm" @click="openAdd">＋ 记一笔</button>
    </div>

    <LedgerTabs />

    <!-- 期间控制 -->
    <div class="row between wrap" style="gap: 10px; margin-bottom: 10px">
      <div class="seg">
        <button type="button" :class="{ on: period === 'month' }" @click="period = 'month'">按月</button>
        <button type="button" :class="{ on: period === 'year' }" @click="period = 'year'">按年</button>
      </div>
      <div v-if="period === 'month'" style="flex: 1 1 180px; max-width: 240px">
        <MonthSwitcher v-model="month" />
      </div>
      <div v-else class="row year-switch">
        <button type="button" class="btn-icon" aria-label="上一年" @click="shiftYear(-1)">‹</button>
        <strong class="num" style="font-size: 15px">{{ year }} 年</strong>
        <button type="button" class="btn-icon" aria-label="下一年" :disabled="!canNextYear" @click="shiftYear(1)">›</button>
      </div>
    </div>

    <div v-if="loading" class="card" style="padding: 18px">
      <div class="skeleton" style="height: 60px"></div>
      <div class="skeleton" style="height: 160px; margin-top: 14px"></div>
    </div>

    <div v-else-if="error && !data" class="card empty">
      <div class="empty-emoji" aria-hidden="true">😵</div>
      <h3>加载失败</h3>
      <p>{{ error }}</p>
      <button type="button" class="btn btn-primary" @click="load">重试</button>
    </div>

    <div v-else-if="data" class="stats-body" :class="{ 'is-refreshing': refreshing }" :aria-busy="refreshing">
      <!-- KPI -->
      <div class="kpi-grid">
        <div v-for="c in kpiCards" :key="c.title" class="card kpi-card">
          <div class="muted tiny">{{ c.title }}</div>
          <div class="kpi-num num" :class="[c.cls, c.size]">
            <CountUpMoney :cents="c.cents" />
          </div>
          <div v-if="pctText(c.cents, c.prev)" class="kpi-pct tiny num muted">{{ pctText(c.cents, c.prev) }}</div>
          <div v-else class="kpi-pct tiny muted">—</div>
        </div>
      </div>

      <div v-if="!hasData" class="card empty" style="margin-top: 12px">
        <div class="empty-emoji" aria-hidden="true">📊</div>
        <h3>{{ period === 'month' ? monthLabel(month) : year + ' 年' }}还没有记账</h3>
        <p>记下第一笔后，这里会出现趋势柱状图和分类占比。</p>
        <button type="button" class="btn btn-primary" @click="openAdd">记一笔</button>
      </div>

      <template v-else>
        <!-- 趋势 -->
        <section class="card chart-card" style="margin-top: 12px">
          <div class="row between" style="margin-bottom: 6px">
            <h2 class="card-title">{{ period === 'year' ? '每月收支' : '每日支出' }}</h2>
            <div v-if="period === 'year'" class="row tiny muted" style="gap: 10px">
              <span class="row" style="gap: 4px"><i class="dot" style="background: var(--expense)"></i>支出</span>
              <span class="row" style="gap: 4px"><i class="dot" style="background: var(--income)"></i>收入</span>
            </div>
            <span v-else class="tiny muted">单位：元</span>
          </div>
          <BarChart
            :key="`bar-${period}-${month}-${data.range?.from || ''}`"
            :points="barPoints"
            :mode="period === 'year' ? 'double' : 'single'"
            kind="expense"
          />
        </section>

        <!-- 分类占比 -->
        <section class="card chart-card" style="margin-top: 12px">
          <div class="row between" style="margin-bottom: 4px">
            <h2 class="card-title">分类占比</h2>
            <div class="seg">
              <button type="button" :class="{ on: kind === 'expense' }" @click="kind = 'expense'">支出</button>
              <button type="button" :class="{ on: kind === 'income' }" @click="kind = 'income'">收入</button>
            </div>
          </div>

          <div v-if="!donutData.length" class="empty" style="padding: 26px 0">
            <p>这个期间没有{{ kind === 'expense' ? '支出' : '收入' }}记录。</p>
          </div>
          <template v-else>
            <DonutChart
              :key="`donut-${period}-${month}-${kind}-${donutData.length}`"
              v-model:active="donutActive"
              :segments="donutSegments"
              :center-label="kind === 'expense' ? '总支出' : '总收入'"
              :center-text="`¥${formatYuan(donutTotal)}`"
            />
            <ul class="legend">
              <li
                v-for="(d, i) in donutData"
                :key="d.label"
                class="legend-row"
                :class="{ on: donutActive === i }"
                @mouseenter="donutActive = i"
                @mouseleave="donutActive = null"
                @click="donutActive = donutActive === i ? null : i"
              >
                <i class="dot" :style="{ background: d.color }"></i>
                <span class="legend-name ell">{{ d.icon }} {{ d.label }}</span>
                <span class="muted tiny num legend-count">{{ d.count }} 笔</span>
                <span class="num legend-amt">¥{{ formatYuan(d.amountCents) }}</span>
                <span class="num legend-pct">{{ d.percent }}%</span>
              </li>
            </ul>
            <p class="hint" style="margin-top: 8px">占比按所选期间的总金额计算，前 7 名以外的分类合并为「其他」；百分比四舍五入到 1 位小数。</p>
          </template>
        </section>
      </template>
    </div>
  </div>
</template>

<style scoped>
.year-switch {
  gap: 4px;
}
.stats-body {
  transition: opacity 0.18s ease;
}
.stats-body.is-refreshing {
  opacity: 0.58;
}
.kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
@media (min-width: 390px) {
  .kpi-grid {
    gap: 8px;
  }
}
@media (min-width: 720px) {
  .kpi-grid {
    gap: 12px;
  }
}
.kpi-card {
  padding: 12px 10px 10px;
  min-width: 0;
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease;
  animation: card-3d-in 0.46s cubic-bezier(0.22, 1, 0.36, 1) backwards;
}
@media (min-width: 390px) {
  .kpi-card {
    padding: 12px 12px 10px;
  }
}
.kpi-card:nth-child(2) {
  animation-delay: 60ms;
}
.kpi-card:nth-child(3) {
  animation-delay: 120ms;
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
.kpi-num {
  font-size: clamp(13.5px, 4.2vw, 21px);
  font-weight: 700;
  line-height: 1.35;
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-variant-numeric: tabular-nums;
}
/* 金额更长时自动缩小字号，避免「-¥108.00」这类结余被截断 */
.kpi-num.size-1 {
  font-size: clamp(12px, 3.7vw, 18px);
}
.kpi-num.size-2 {
  font-size: clamp(10.5px, 3.3vw, 16px);
  letter-spacing: -0.2px;
}
.kpi-num.size-3 {
  font-size: clamp(9.5px, 2.95vw, 14px);
  letter-spacing: -0.3px;
}
.kpi-num.expense {
  color: var(--expense);
}
.kpi-num.income {
  color: var(--income);
}
.kpi-pct {
  margin-top: 2px;
}
.chart-card {
  padding: 14px 14px 10px;
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease;
  animation: card-3d-in 0.5s cubic-bezier(0.22, 1, 0.36, 1) 140ms backwards;
}
.chart-card + .chart-card {
  animation-delay: 220ms;
}
@media (hover: hover) and (min-width: 960px) and (prefers-reduced-motion: no-preference) {
  .kpi-card:hover {
    transform: perspective(800px) rotateX(2.4deg) rotateY(-2deg) translateY(-3px);
    box-shadow: var(--shadow-2);
  }
  .chart-card:hover {
    transform: perspective(1200px) rotateX(0.8deg) translateY(-2px);
    box-shadow: var(--shadow-2);
  }
}
.card-title {
  font-size: 15px;
  font-weight: 700;
}
.dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex: none;
}
.legend {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
}
.legend-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 6px;
  border-top: 1px solid var(--line);
  border-radius: 8px;
  font-size: 13px;
  cursor: default;
}
.legend-row.on {
  background: var(--bg-2);
}
.legend-name {
  flex: 1 1 auto;
  min-width: 0;
  font-weight: 500;
}
.legend-count {
  flex: none;
  width: 44px;
  text-align: right;
}
.legend-amt {
  flex: none;
  width: 82px;
  text-align: right;
  font-weight: 600;
}
.legend-pct {
  flex: none;
  width: 48px;
  text-align: right;
  color: var(--ink-3);
}
</style>
