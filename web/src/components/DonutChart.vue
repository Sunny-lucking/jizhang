<script setup lang="ts">
import { computed } from 'vue';

export interface DonutSegment {
  label: string;
  value: number;
  color: string;
}

const props = withDefaults(defineProps<{ segments: DonutSegment[]; centerLabel?: string; centerText?: string }>(), {
  centerLabel: '合计',
  centerText: '',
});

/** 当前高亮的扇区下标（可由父组件用 v-model:active 控制，便于和外部图例联动） */
const active = defineModel<number | null>('active', { default: null });

const SIZE = 168;
const R = 62;
const STROKE = 24;
const C = 2 * Math.PI * R;

const total = computed(() => props.segments.reduce((a, s) => a + Math.max(0, s.value), 0));

interface Arc {
  dash: number;
  offset: number;
  color: string;
  index: number;
}
const arcs = computed<Arc[]>(() => {
  const out: Arc[] = [];
  let acc = 0;
  const totalV = total.value || 1;
  props.segments.forEach((s, i) => {
    const frac = Math.max(0, s.value) / totalV;
    const dash = frac * C;
    out.push({ dash, offset: -acc * C, color: s.color, index: i });
    acc += frac;
  });
  return out;
});

const centerTitle = computed(() => (active.value != null ? props.segments[active.value]?.label || '' : props.centerLabel));
const centerValue = computed(() => {
  if (active.value != null) {
    const s = props.segments[active.value];
    return `${Math.round((s.value / (total.value || 1)) * 100)}%`;
  }
  return props.centerText;
});
</script>

<template>
  <div class="donut">
    <svg :viewBox="`0 0 ${SIZE} ${SIZE}`" class="donut-svg" role="img" aria-label="分类占比环形图">
      <circle :cx="SIZE / 2" :cy="SIZE / 2" :r="R" fill="none" stroke="#f1f1f5" :stroke-width="STROKE" />
      <g :transform="`rotate(-90 ${SIZE / 2} ${SIZE / 2})`">
        <circle
          v-for="a in arcs"
          :key="a.index"
          :cx="SIZE / 2"
          :cy="SIZE / 2"
          :r="R"
          fill="none"
          :stroke="a.color"
          :stroke-width="STROKE"
          :stroke-dasharray="`${a.dash} ${C - a.dash}`"
          :stroke-dashoffset="a.offset"
          :opacity="active === null || active === a.index ? 1 : 0.3"
          class="arc"
          :style="{ animationDelay: `${a.index * 45}ms` }"
          @mouseenter="active = a.index"
          @mouseleave="active = null"
          @click="active = active === a.index ? null : a.index"
        />
      </g>
      <text :x="SIZE / 2" :y="SIZE / 2 - 6" text-anchor="middle" class="donut-label">{{ centerTitle }}</text>
      <text :x="SIZE / 2" :y="SIZE / 2 + 14" text-anchor="middle" class="donut-value">{{ centerValue }}</text>
    </svg>
  </div>
</template>

<style scoped>
.donut {
  display: flex;
  justify-content: center;
}
.donut-svg {
  width: 168px;
  height: 168px;
  overflow: visible;
}
.arc {
  cursor: pointer;
  transition: opacity 0.15s ease;
  transform-box: fill-box;
  transform-origin: center;
  animation: arc-in 0.44s cubic-bezier(0.22, 1, 0.36, 1) backwards;
}
@keyframes arc-in {
  from {
    transform: scale(0.84) rotate(-8deg);
  }
  to {
    transform: none;
  }
}
.donut-label {
  font-size: 11px;
  fill: #7a7a84;
}
.donut-value {
  font-size: 17px;
  font-weight: 700;
  fill: #1b1b1f;
  font-variant-numeric: tabular-nums;
}
</style>
