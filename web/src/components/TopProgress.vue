<script setup lang="ts">
defineProps<{ show: boolean }>();
</script>

<template>
  <Transition name="top-progress">
    <div v-if="show" class="top-progress" role="progressbar" aria-label="加载中">
      <i></i>
    </div>
  </Transition>
</template>

<style scoped>
.top-progress {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: 2.5px;
  z-index: 180;
  overflow: hidden;
  pointer-events: none;
  background: rgba(255, 43, 78, 0.1);
}
.top-progress i {
  display: block;
  position: absolute;
  top: 0;
  bottom: 0;
  width: 38%;
  border-radius: 999px;
  background: linear-gradient(90deg, rgba(255, 43, 78, 0), var(--brand), rgba(255, 43, 78, 0));
  animation: top-progress-slide 1s ease-in-out infinite;
}
@keyframes top-progress-slide {
  0% {
    left: -40%;
  }
  100% {
    left: 102%;
  }
}
.top-progress-enter-active,
.top-progress-leave-active {
  transition: opacity 0.18s ease;
}
.top-progress-enter-from,
.top-progress-leave-to {
  opacity: 0;
}
</style>
