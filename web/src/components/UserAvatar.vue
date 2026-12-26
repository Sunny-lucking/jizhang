<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{ name?: string; color?: string | null; src?: string | null; size?: number }>(),
  { name: '', color: null, src: null, size: 36 },
);

const initial = computed(() => (props.name || '账').trim().slice(0, 1));
const style = computed(() => ({
  width: `${props.size}px`,
  height: `${props.size}px`,
  fontSize: `${Math.max(11, Math.round(props.size * 0.42))}px`,
  background: props.src ? '#f1f1f4' : props.color || '#4d9de0',
}));
</script>

<template>
  <span class="avatar" :style="style" aria-hidden="true">
    <img v-if="src" :src="src" :alt="name" />
    <template v-else>{{ initial }}</template>
  </span>
</template>
