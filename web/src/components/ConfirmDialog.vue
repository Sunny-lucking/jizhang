<script setup lang="ts">
import { onBeforeUnmount, onMounted } from 'vue';
import { confirmState, settleConfirm } from '@/stores/confirm';

function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape' && confirmState.open) settleConfirm(false);
}
onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="confirmState.open" class="overlay" @click.self="settleConfirm(false)">
        <section class="sheet narrow" role="alertdialog" aria-modal="true" :aria-label="confirmState.title">
          <div class="sheet-body" style="padding: 20px 20px 6px">
            <h3 style="font-size: 17px; font-weight: 700; line-height: 1.4">{{ confirmState.title }}</h3>
            <p v-if="confirmState.text" class="small muted" style="margin-top: 8px; line-height: 1.65">{{ confirmState.text }}</p>
          </div>
          <div class="row" style="justify-content: flex-end; gap: 10px; padding: 14px 20px 18px">
            <button type="button" class="btn btn-ghost" @click="settleConfirm(false)">取消</button>
            <button
              type="button"
              class="btn"
              :class="confirmState.danger ? 'btn-danger' : 'btn-primary'"
              @click="settleConfirm(true)"
            >
              {{ confirmState.confirmText }}
            </button>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>
