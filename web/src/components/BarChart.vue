<script setup lang="ts">
import { computed, ref } from 'vue';
import { formatYuan } from '@/lib/money';

export interface BarPoint {
  label: string;
  expenseCents: number;
  incomeCents: number;
}

const props = withDefaults(
  defineProps<{ points: BarPoint[]; mode?: 'single' | 'double'; kind?: 'expense' | 'income' }>(),
  { mode: 'single', kind: 'expense' },
);

const W = 340;
const H = 186;
const PAD = { l: 36, r: 6, t: 10, b: 24 };
const plotW = W - PAD.l - PAD.r;
const plotH = H - PAD.t - PAD.b;

const active = ref<number | null>(null);

function valueOf(p: BarPoint, k: 'expense' | 'income') {
  return k === 'expense' ? p.expenseCents : p.incomeCents;
}

const maxValue = computed(() => {
  const list = props.mode === 'double' ? props.points.flatMap((p) => [p.expenseCents, p.incomeCents]) : props.points.map((p) => valueOf(p, props.kind));
  return Math.max(1, ...list);
});

/** 取一个好看的刻度上限（1 / 2 / 5 × 10^n） */
const niceMax = computed(() => {
  const raw = maxValue.value;
  const exp = Math.pow(10, Math.floor(Math.log10(raw)));
  const frac = raw / exp;
  const step = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
  return step * exp;
});

function short(cents: number): string {
  const yuan = cents / 100;
  if (yuan >= 10000) return `${(yuan / 10000).toFixed(yuan % 10000 === 0 ? 0 : 1)}万`;
  if (yuan >= 1000) return `${(yuan / 1000).toFixed(yuan % 1000 === 0 ? 0 : 1)}k`;
  return String(Math.round(yuan));
}

const ticks = computed(() => {
  const out: { y: number; label: string }[] = [];
  const n = 3;
  for (let i = 0; i <= n; i++) {
    const v = (niceMax.value / n) * i;
    out.push({ y: PAD.t + plotH - (v / niceMax.value) * plotH, label: i === 0 ? '0' : short(v) });
  }
  return out;
});

const slot = computed(() => plotW / Math.max(1, props.points.length));

interface Bar {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'expense' | 'income';
  index: number;
}
const bars = computed<Bar[]>(() => {
  const out: Bar[] = [];
  const s = slot.value;
  props.points.forEach((p, i) => {
    const base = PAD.l + s * i;
    if (props.mode === 'double') {
      const bw = Math.max(2, s * 0.32);
      const vals: ('expense' | 'income')[] = ['expense', 'income'];
      vals.forEach((k, j) => {
        const v = valueOf(p, k);
        const h = (v / niceMax.value) * plotH;
        const x = base + s / 2 - bw - 1 + j * (bw + 2);
        if (h > 0) out.push({ x, y: PAD.t + plotH - h, w: bw, h: Math.max(1, h), kind: k, index: i });
      });
    } else {
      const bw = Math.max(2, s * 0.62);
      const v = valueOf(p, props.kind);
      const h = (v / niceMax.value) * plotH;
      if (h > 0) out.push({ x: base + s / 2 - bw / 2, y: PAD.t + plotH - h, w: bw, h: Math.max(1, h), kind: props.kind, index: i });
    }
  });
  return out;
});

const xLabels = computed(() => {
  const n = props.points.length;
  const step = props.mode === 'double' ? 1 : n > 20 ? 5 : n > 12 ? 3 : 1;
  const out: { x: number; label: string }[] = [];
  props.points.forEach((p, i) => {
    if (i % step !== 0 && i !== n - 1) return;
    // 末尾标签与上一个太近时让位
    out.push({ x: PAD.l + slot.value * i + slot.value / 2, label: p.label.replace('日', '').replace('月', '') });
  });
  return out;
});

const activePoint = computed(() => (active.value != null ? props.points[active.value] : null));
const baseY = PAD.t + plotH;
</script>

<template>
  <div class="bar-chart">
    <div class="bc-detail" aria-live="polite">
      <template v-if="activePoint">
        <b>{{ activePoint.label }}</b>
        <span v-if="mode === 'double'" class="num">支出 ¥{{ formatYuan(activePoint.expenseCents) }} · 收入 ¥{{ formatYuan(activePoint.incomeCents) }}</span>
        <span v-else class="num">{{ kind === 'expense' ? '支出' : '收入' }} ¥{{ formatYuan(valueOf(activePoint, kind)) }}</span>
      </template>
      <template v-else>
        <span class="muted tiny">{{ mode === 'double' ? '点击 / 悬停柱子查看当月收支' : '点击 / 悬停柱子查看金额' }}</span>
      </template>
    </div>
    <svg :viewBox="`0 0 ${W} ${H}`" class="bc-svg" role="img" aria-label="收支趋势柱状图" @mouseleave="active = null">
      <g v-for="t in ticks" :key="t.label + t.y">
        <line :x1="PAD.l" :x2="W - PAD.r" :y1="t.y" :y2="t.y" stroke="#eeeef2" stroke-width="1" />
        <text :x="PAD.l - 6" :y="t.y + 3.5" text-anchor="end" class="bc-axis">{{ t.label }}</text>
      </g>
      <g v-for="(b, i) in bars" :key="i">
        <rect
          class="bar-rect"
          :x="b.x"
          :y="b.y"
          :width="b.w"
          :height="b.h"
          :rx="Math.min(3, b.w / 2)"
          :fill="b.kind === 'expense' ? 'var(--expense)' : 'var(--income)'"
          :opacity="active === null || active === b.index ? 1 : 0.35"
          :style="{ animationDelay: `${Math.min(b.index, 16) * 18}ms` }"
        >
          <title>{{ points[b.index].label }} {{ b.kind === 'expense' ? '支出' : '收入' }} ¥{{ formatYuan(valueOf(points[b.index], b.kind)) }}</title>
        </rect>
      </g>
      <g v-for="(p, i) in points" :key="'hit' + i">
        <rect
          :x="PAD.l + slot * i"
          :y="PAD.t"
          :width="slot"
          :height="plotH"
          fill="transparent"
          @mouseenter="active = i"
          @click="active = active === i ? null : i"
        />
      </g>
      <line :x1="PAD.l" :x2="W - PAD.r" :y1="baseY" :y2="baseY" stroke="#dcdce4" stroke-width="1" />
      <text v-for="(l, i) in xLabels" :key="'x' + i" :x="l.x" :y="H - 7" text-anchor="middle" class="bc-axis">{{ l.label }}</text>
    </svg>
  </div>
</template>

<style scoped>
.bar-chart {
  width: 100%;
}
.bar-rect {
  transform-box: fill-box;
  transform-origin: center bottom;
  animation: bar-grow 0.5s cubic-bezier(0.22, 1, 0.36, 1) backwards;
}
@keyframes bar-grow {
  from {
    transform: scaleY(0);
  }
  to {
    transform: scaleY(1);
  }
}
.bc-detail {
  font-size: 12px;
  color: var(--ink-2);
  min-height: 20px;
  margin-bottom: 2px;
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  font-variant-numeric: tabular-nums;
}
.bc-svg {
  width: 100%;
  height: auto;
  display: block;
  overflow: visible;
}
.bc-axis {
  font-size: 9px;
  fill: #9b9ba4;
  font-variant-numeric: tabular-nums;
}
</style>
