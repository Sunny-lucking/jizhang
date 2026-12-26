<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { addMonths, currentMonth, monthLabel } from '@/lib/date';

const props = defineProps<{ modelValue: string; max?: string }>();
const emit = defineEmits<{ (e: 'update:modelValue', v: string): void }>();

const pickerOpen = ref(false);
const pickerYear = ref(Number(props.modelValue.slice(0, 4)));

const maxMonth = computed(() => props.max || currentMonth());
const canNext = computed(() => props.modelValue < maxMonth.value);

const months = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));

watch(pickerOpen, (open) => {
  if (open) pickerYear.value = Number(props.modelValue.slice(0, 4));
});

function shift(n: number) {
  const next = addMonths(props.modelValue, n);
  if (next > maxMonth.value) return;
  emit('update:modelValue', next);
}

function pick(m: string) {
  const value = `${pickerYear.value}-${m}`;
  pickerOpen.value = false;
  if (value > maxMonth.value) {
    emit('update:modelValue', maxMonth.value);
    return;
  }
  emit('update:modelValue', value);
}
</script>

<template>
  <div class="month-switcher">
    <button type="button" class="ms-arrow" aria-label="上个月" @click="shift(-1)">‹</button>
    <button type="button" class="ms-label" :aria-expanded="pickerOpen" @click="pickerOpen = true">
      {{ monthLabel(modelValue) }} <span class="ms-caret" aria-hidden="true">▾</span>
    </button>
    <button type="button" class="ms-arrow" aria-label="下个月" :disabled="!canNext" @click="shift(1)">›</button>

    <Teleport to="body">
      <Transition name="fade">
        <div v-if="pickerOpen" class="overlay" @click.self="pickerOpen = false">
          <section class="sheet narrow" role="dialog" aria-modal="true" aria-label="选择月份">
            <div class="handle"></div>
            <div class="sheet-head">
              <span style="width: 32px"></span>
              <div class="sheet-title">选择月份</div>
              <button type="button" class="sheet-close" aria-label="关闭" @click="pickerOpen = false">✕</button>
            </div>
            <div class="sheet-body">
              <div class="row between" style="margin-bottom: 10px">
                <button type="button" class="btn-icon" aria-label="上一年" @click="pickerYear--">‹</button>
                <strong style="font-size: 16px">{{ pickerYear }} 年</strong>
                <button
                  type="button"
                  class="btn-icon"
                  aria-label="下一年"
                  :disabled="pickerYear >= Number(maxMonth.slice(0, 4))"
                  @click="pickerYear = Math.min(pickerYear + 1, Number(maxMonth.slice(0, 4)))"
                >
                  ›
                </button>
              </div>
              <div class="month-grid">
                <button
                  v-for="m in months"
                  :key="m"
                  type="button"
                  class="month-cell"
                  :class="{
                    on: modelValue === `${pickerYear}-${m}`,
                    future: `${pickerYear}-${m}` > maxMonth,
                  }"
                  :disabled="`${pickerYear}-${m}` > maxMonth"
                  @click="pick(m)"
                >
                  {{ Number(m) }} 月
                </button>
              </div>
              <button type="button" class="btn btn-ghost btn-block" style="margin-top: 10px" @click="pick(maxMonth.slice(5, 7))">
                回到本月
              </button>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.month-switcher {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  margin-bottom: 12px;
}
.ms-arrow {
  position: relative;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  font-size: 20px;
  color: var(--ink-2);
  display: grid;
  place-items: center;
  transition: background 0.15s ease, transform 0.1s ease;
}
.ms-arrow::after {
  content: '';
  position: absolute;
  inset: -3px;
}
.ms-arrow:active:not(:disabled) {
  transform: scale(0.9);
}
.ms-arrow:hover:not(:disabled) {
  background: var(--bg-3);
}
.ms-arrow:disabled {
  color: #d0d0d8;
}
.ms-label {
  height: 36px;
  padding: 0 14px;
  border-radius: 999px;
  background: #fff;
  border: 1px solid var(--line-2);
  font-size: 14px;
  font-weight: 700;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.ms-caret {
  font-size: 10px;
  color: var(--ink-3);
}
.month-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.month-cell {
  height: 44px;
  border-radius: 12px;
  border: 1px solid var(--line-2);
  background: #fff;
  font-size: 14px;
  font-weight: 500;
}
.month-cell:hover:not(:disabled) {
  border-color: var(--brand);
}
.month-cell.on {
  background: var(--brand);
  border-color: var(--brand);
  color: #fff;
  font-weight: 700;
}
.month-cell.future {
  opacity: 0.35;
}
</style>
