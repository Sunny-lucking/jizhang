<script setup lang="ts">
import { computed, watch } from 'vue';
import { useRoute } from 'vue-router';
import { AppHeader, LoginSheet, useAuthStore, type HeaderBrand } from '@peigexing/auth-kit/vue';
import HeaderActions from '@/components/HeaderActions.vue';
import MobileTabBar from '@/components/MobileTabBar.vue';
import RecordSheet from '@/components/RecordSheet.vue';
import ToastStack from '@/components/ToastStack.vue';
import ConfirmDialog from '@/components/ConfirmDialog.vue';
import BackToTop from '@/components/BackToTop.vue';
import ImageViewer from '@/components/ImageViewer.vue';
import MascotPicker from '@/components/MascotPicker.vue';
import { useMetaStore, useRecordStore } from '@/stores/meta';

const route = useRoute();
const auth = useAuthStore();
const meta = useMetaStore();
const record = useRecordStore();

// 左上角统一培歌行标识（参考黄金矿工的公共头部）：品牌名培歌行 + 本应用副标题，点击回主站
const brand: HeaderBrand = {
  mark: '账',
  name: '培歌行',
  sub: '小账本 · 大家的记账动态',
  ariaLabel: '培歌行首页',
  to: 'https://123.249.108.2',
};

const nav = computed(() => String(route.meta.nav || 'feed'));
// 首页与账本用 KeepAlive 缓存，来回切换不重新加载；退出登录时账本自身监听登录态切回 0 值空态
const keepAliveViews = ['FeedView', 'LedgerView'];

// 游客点「＋ 记一笔」时先弹登录，登录成功后自动接着打开记一笔面板（pendingAdd 存在 record store）

// 登录态变化：同步账户/分类（首次会写入预设分类与「现金」账户）；退出时清空数据
watch(
  () => auth.user?.id,
  async (id) => {
    if (id) {
      await meta.refresh().catch(() => undefined);
      if (record.takePendingAdd()) record.openNew();
    } else {
      meta.reset();
      record.clearPendingAdd();
      record.close();
    }
  },
  { immediate: true },
);

// 关闭登录弹窗仍未登录：放弃刚才的记一笔意图
watch(
  () => auth.sheetOpen,
  (open) => {
    if (!open && !auth.user) record.clearPendingAdd();
  },
);

function openAdd() {
  if (!auth.user) {
    record.requestNewAfterLogin();
    auth.openLogin();
    return;
  }
  record.openNew();
}
</script>

<template>
  <div class="app-shell">
    <aside class="sidebar">
      <a class="side-brand" :href="brand.to" :aria-label="brand.ariaLabel">
        <span class="logo-mark">账</span>
        <span class="side-brand-text">
          <span class="brand-name">培歌行</span>
          <span class="brand-sub">小账本 · 大家的记账动态</span>
        </span>
      </a>

      <nav class="side-nav" aria-label="主导航">
        <RouterLink to="/" class="side-item" :class="{ on: route.path === '/' }">
          <span class="ico" aria-hidden="true">🏠</span>首页
        </RouterLink>
        <RouterLink to="/ledger" class="side-item" :class="{ on: nav === 'ledger' }">
          <span class="ico" aria-hidden="true">📒</span>账本
        </RouterLink>
        <RouterLink to="/me" class="side-item" :class="{ on: route.path === '/me' }">
          <span class="ico" aria-hidden="true">👤</span>我的
        </RouterLink>
        <div class="side-sep"></div>
        <RouterLink to="/accounts" class="side-item" :class="{ on: route.name === 'accounts' }">
          <span class="ico" aria-hidden="true">💳</span>账户管理
        </RouterLink>
        <RouterLink to="/categories" class="side-item" :class="{ on: route.name === 'categories' }">
          <span class="ico" aria-hidden="true">🏷️</span>分类管理
        </RouterLink>
      </nav>

      <div class="side-foot">
        <button type="button" class="side-add" @click="openAdd">＋ 记一笔</button>
        <div class="side-user"><HeaderActions /></div>
      </div>
    </aside>

    <div class="app-main">
      <AppHeader class="mobile-app-header" :brand="brand" />

      <router-view v-slot="{ Component, route: r }">
        <transition name="page" mode="out-in">
          <keep-alive :include="keepAliveViews">
            <component :is="Component" :key="r.name ? String(r.name) : r.path" />
          </keep-alive>
        </transition>
      </router-view>
    </div>

    <MobileTabBar @add="openAdd" />
    <LoginSheet />
    <RecordSheet />
    <ToastStack />
    <ConfirmDialog />
    <BackToTop />
    <ImageViewer />
    <MascotPicker />
  </div>
</template>
