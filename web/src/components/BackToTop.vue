<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';

const visible = ref(false);

function onScroll(): void {
  visible.value = window.scrollY > 520;
}

function toTop(): void {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

onMounted(() => {
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
});
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll));
</script>

<template>
  <Transition name="btt">
    <button v-if="visible" type="button" class="btt" aria-label="回到顶部" title="回到顶部" @click="toTop">
      <span aria-hidden="true">↑</span>
    </button>
  </Transition>
</template>

<style scoped>
.btt {
  position: fixed;
  right: 16px;
  bottom: calc(var(--tab-h) + 22px + env(safe-area-inset-bottom, 0px));
  z-index: 45;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.96);
  border: 1px solid var(--line-2);
  box-shadow: var(--shadow-2);
  color: var(--ink-2);
  font-size: 18px;
  font-weight: 700;
  display: grid;
  place-items: center;
  backdrop-filter: blur(8px);
  transition: transform 0.12s ease, background 0.15s ease, color 0.15s ease;
}
.btt:hover {
  color: var(--brand-dark);
  border-color: var(--brand-soft-2);
}
.btt:active {
  transform: scale(0.92);
}
@media (min-width: 960px) {
  .btt {
    right: 24px;
    bottom: 24px;
    width: 44px;
    height: 44px;
  }
}
.btt-enter-active,
.btt-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.btt-enter-from,
.btt-leave-to {
  opacity: 0;
  transform: translateY(8px) scale(0.9);
}
</style>
