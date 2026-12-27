<script setup lang="ts">
import { computed } from 'vue';
import { useRoute } from 'vue-router';
import { useMessagesStore } from '@peigexing/auth-kit/vue';
import { useRecordStore } from '@/stores/meta';

const emit = defineEmits<{ (e: 'add'): void }>();
const route = useRoute();
const record = useRecordStore();
const messages = useMessagesStore();
const nav = computed(() => String(route.meta.nav || 'feed'));
// 聊天页有自己的输入区，底部 Tab 隐藏（与主站一致）
const hidden = computed(() => route.name === 'message-thread');
</script>

<template>
  <nav v-if="!hidden" class="tabbar" aria-label="底部导航">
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
    <RouterLink to="/messages" class="tab-item" :class="{ on: nav === 'messages' }">
      <span class="tab-ico" aria-hidden="true">💬</span>
      <span>消息</span>
      <i v-if="messages.unread > 0" class="tab-msg-badge">{{ messages.unread > 99 ? '99+' : messages.unread }}</i>
    </RouterLink>
    <RouterLink to="/me" class="tab-item" :class="{ on: nav === 'me' }">
      <span class="tab-ico" aria-hidden="true">👤</span>
      <span>我的</span>
    </RouterLink>
  </nav>
</template>

<style scoped>
.tab-item { position: relative; }
.tab-msg-badge {
  position: absolute;
  top: 4px;
  left: 50%;
  margin-left: 8px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--brand);
  color: #fff;
  font-size: 10px;
  font-style: normal;
  font-weight: 700;
  line-height: 16px;
  text-align: center;
  box-sizing: border-box;
}
</style>
