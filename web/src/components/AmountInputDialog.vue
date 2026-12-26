<script setup lang="ts">
import { ref, watch } from 'vue';
import { centsToYuanInput, formatYuan, sanitizeYuanInput, yuanInputToCents } from '@/lib/money';

const props = withDefaults(
  defineProps<{ open: boolean; title: string; hint?: string; initialCents?: number | null; confirmText?: string; placeholder?: string }>(),
  { hint: '', initialCents: null, confirmText: '保存', placeholder: '0.00' },
);
const emit = defineEmits<{ (e: 'close'): void; (e: 'confirm', cents: number): void }>();

const str = ref('');
const err = ref('');

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    err.value = '';
    str.value = props.initialCents != null && props.initialCents > 0 ? centsToYuanInput(props.initialCents) : '';
  },
);

function onInput(e: Event) {
  const el = e.target as HTMLInputElement;
  const next = sanitizeYuanInput(el.value);
  str.value = next;
  el.value = next;
  err.value = '';
}

function confirm() {
  const cents = yuanInputToCents(str.value);
  if (cents == null || cents < 1) {
    err.value = '请输入大于 0 的金额（最多两位小数）';
    return;
  }
  if (cents > 999999999) {
    err.value = '金额不能超过 9,999,999.99';
    return;
  }
  emit('confirm', cents);
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="open" class="overlay" @click.self="emit('close')">
        <section class="sheet narrow" role="dialog" aria-modal="true" :aria-label="title">
          <div class="handle"></div>
          <div class="sheet-head">
            <span style="width: 32px"></span>
            <div class="sheet-title">{{ title }}</div>
            <button type="button" class="sheet-close" aria-label="关闭" @click="emit('close')">✕</button>
          </div>
          <div class="sheet-body">
            <div class="amt-row">
              <span class="yen">¥</span>
              <input
                class="amt-input"
                :value="str"
                :placeholder="placeholder"
                inputmode="decimal"
                autocomplete="off"
                aria-label="金额（元）"
                @input="onInput"
                @keydown.enter="confirm"
              />
            </div>
            <div v-if="err" class="err-text">{{ err }}</div>
            <div v-else-if="str && yuanInputToCents(str) != null" class="preview num">= ¥{{ formatYuan(yuanInputToCents(str) || 0) }}</div>
            <p v-if="hint" class="hint" style="text-align: center; margin-top: 8px">{{ hint }}</p>
          </div>
          <div class="sheet-foot">
            <div class="row" style="gap: 10px">
              <button type="button" class="btn btn-ghost" @click="emit('close')">取消</button>
              <button type="button" class="btn btn-primary grow" @click="confirm">{{ confirmText }}</button>
            </div>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.amt-row {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 6px;
  padding: 8px 0 2px;
}
.yen {
  font-size: 22px;
  font-weight: 600;
  color: var(--ink-3);
}
.amt-input {
  width: min(220px, 70vw);
  border: none;
  outline: none;
  border-bottom: 1.5px solid var(--line-2);
  background: transparent;
  font-size: 36px;
  font-weight: 700;
  text-align: center;
  font-variant-numeric: tabular-nums;
  padding: 0 4px 4px;
  color: var(--ink);
}
.amt-input:focus {
  border-bottom-color: var(--brand);
}
.amt-input::placeholder {
  color: #d5d5dd;
}
.preview {
  text-align: center;
  font-size: 12px;
  color: var(--ink-3);
  margin-top: 6px;
}
.err-text {
  text-align: center;
  font-size: 12.5px;
  color: var(--danger);
  margin-top: 8px;
}
</style>
