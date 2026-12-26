<script setup lang="ts">
import { dismissToast, toasts, type ToastItem } from '@/stores/toast';

function runAction(t: ToastItem): void {
  const action = t.action;
  dismissToast(t.id);
  action?.run();
}
</script>

<template>
  <div class="toasts" aria-live="polite">
    <TransitionGroup name="toast">
      <div v-for="t in toasts" :key="t.id" class="toast" :class="[t.kind, { 'has-action': t.action }]">
        <span>{{ t.text }}</span>
        <button v-if="t.action" type="button" class="toast-action" @click="runAction(t)">{{ t.action.label }}</button>
      </div>
    </TransitionGroup>
  </div>
</template>
