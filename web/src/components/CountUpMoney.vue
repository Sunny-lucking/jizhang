<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { formatYuan } from '@/lib/money';

const props = withDefaults(defineProps<{ cents: number; duration?: number }>(), { duration: 620 });

const shown = ref(0);
let raf = 0;
let from = 0;
let startedAt = 0;

function prefersReduced(): boolean {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function tick(now: number): void {
  const target = Number(props.cents) || 0;
  const elapsed = Math.min(1, (now - startedAt) / props.duration);
  shown.value = from + (target - from) * easeOutCubic(elapsed);
  if (elapsed < 1) {
    raf = window.requestAnimationFrame(tick);
  } else {
    shown.value = target;
  }
}

function animateTo(target: number): void {
  window.cancelAnimationFrame(raf);
  if (prefersReduced()) {
    shown.value = target;
    return;
  }
  from = shown.value;
  startedAt = performance.now();
  raf = window.requestAnimationFrame(tick);
}

watch(
  () => props.cents,
  (v) => animateTo(Number(v) || 0),
  { immediate: true },
);

onBeforeUnmount(() => window.cancelAnimationFrame(raf));

const text = computed(() => {
  const v = Math.round(shown.value);
  return `${v < 0 ? '-' : ''}¥${formatYuan(v)}`;
});
</script>

<template>
  <span class="count-up">{{ text }}</span>
</template>

<style scoped>
.count-up {
  display: inline;
}
</style>
