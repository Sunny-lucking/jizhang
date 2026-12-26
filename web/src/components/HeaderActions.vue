<script setup lang="ts">
import { useAuthStore } from '@peigexing/auth-kit/vue';
import AppIcon from './AppIcon.vue';
import ExploreMenu from './ExploreMenu.vue';
import UserAvatar from './UserAvatar.vue';

const auth = useAuthStore();
</script>

<template>
  <div class="account-actions">
    <ExploreMenu />

    <button v-if="!auth.user" type="button" class="login-link" @click="auth.openLogin()">登录</button>

    <RouterLink to="/me" class="avatar-btn" :title="auth.user?.email || '我的'">
      <UserAvatar
        v-if="auth.user"
        :name="auth.user.name"
        :color="auth.user.avatarColor"
        :src="auth.user.avatar"
        :size="32"
      />
      <AppIcon v-else name="user" :size="17" />
    </RouterLink>
  </div>
</template>

<style scoped>
.account-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.login-link {
  font-size: 13px;
  color: var(--ink-2);
  padding: 0 4px;
  white-space: nowrap;
}

.login-link:hover {
  color: var(--brand);
}

.avatar-btn {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--bg-3);
  color: var(--ink-2);
  display: grid;
  place-items: center;
  overflow: hidden;
  flex: none;
  transition: background 0.15s ease;
}

.avatar-btn:hover {
  background: #ececf1;
}
</style>
