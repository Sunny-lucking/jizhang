<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useRecordStore } from '@/stores/meta';

const emit = defineEmits<{ (e: 'add'): void }>();
const route = useRoute();
const record = useRecordStore();
const nav = computed(() => String(route.meta.nav || 'feed'));
</script>

<template>
  <nav class="tabbar" aria-label="底部导航">
    <RouterLink to="/" class="tab-item" :class="{ on: route.path === '/' }">
      <span class="tab-ico" aria-hidden="true">🏠</span>
      <span>首页</span>
    </RouterLink>
    <RouterLink to="/ledger" class="tab-item" :class="{ on: nav === 'ledger' }">
      <span class="tab-ico" aria-hidden="true">📒</span>
      <span>账本</span>
    </RouterLink>
    <div class="fab-wrap">
      <button type="button" class="fab" :class="{ open: record.open }" aria-label="记一笔" @click="emit('add')">＋</button>
    </div>
    <RouterLink to="/me" class="tab-item" :class="{ on: nav === 'me' }">
      <span class="tab-ico" aria-hidden="true">👤</span>
      <span>我的</span>
    </RouterLink>
  </nav>
</template>
