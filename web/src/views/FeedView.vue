<script setup lang="ts">
import { computed, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue';
import { useAuthStore } from '@peigexing/auth-kit/vue';
import { api } from '@/api/client';
import FeedCard from '@/components/FeedCard.vue';
import ReportSheet from '@/components/ReportSheet.vue';
import TopProgress from '@/components/TopProgress.vue';
import MascotWidget from '@/components/MascotWidget.vue';
import { useMetaStore, useRecordStore } from '@/stores/meta';
import { useMascotStore } from '@/stores/mascot';
import { toast } from '@/stores/toast';
import { askConfirm } from '@/stores/confirm';
import { relativeTime } from '@/lib/date';
import type { FeedItem } from '@/types';

defineOptions({ name: 'FeedView' });

const auth = useAuthStore();
const meta = useMetaStore();
const record = useRecordStore();
const masc = useMascotStore();

// 首页列表默认只看自己的公开动态，可切换到「所有人」
const scope = ref<'mine' | 'all'>('mine');
const items = ref<FeedItem[]>([]);
const nextCursor = ref<string | null>(null);
const todayCount = ref(0);
const loading = ref(true);
const refreshing = ref(false);
const loadingMore = ref(false);
const error = ref('');
const hasNew = ref(false);
const pull = ref(0);
const pullRefreshing = ref(false);
const reportItem = ref<FeedItem | null>(null);
const sentinel = ref<HTMLElement | null>(null);
let io: IntersectionObserver | null = null;
let reqSeq = 0;
let pollTimer: number | undefined;
let touchStartY: number | null = null;
let lastCheckAt = 0;
const PULL_THRESHOLD = 62;

const NOTICE_KEY = 'jz_feed_notice_closed';
const noticeClosed = ref(false);
try {
  noticeClosed.value = localStorage.getItem(NOTICE_KEY) === '1';
} catch {
  noticeClosed.value = false;
}

const latestText = computed(() => {
  const first = items.value[0];
  return first ? relativeTime(first.publicAt) : '';
});

async function load(reset = false) {
  const seq = ++reqSeq;
  if (reset) {
    error.value = '';
    if (items.value.length) refreshing.value = true;
    else loading.value = true;
  }
  // 游客看「只看自己」时没有可展示的数据，直接清空等登录
  if (scope.value === 'mine' && !auth.user) {
    items.value = [];
    nextCursor.value = null;
    todayCount.value = 0;
    hasNew.value = false;
    error.value = '';
    loading.value = false;
    refreshing.value = false;
    loadingMore.value = false;
    return;
  }
  try {
    const r = await api.feed(reset ? null : nextCursor.value, 20, scope.value);
    if (seq !== reqSeq) return;
    items.value = reset ? r.items : [...items.value, ...r.items];
    nextCursor.value = r.nextCursor;
    todayCount.value = r.todayCount;
    if (reset) hasNew.value = false;
  } catch (err) {
    if (seq === reqSeq) {
      const msg = err instanceof Error ? err.message : '加载失败';
      if (reset && items.value.length) toast(msg, 'error');
      else error.value = msg;
    }
  } finally {
    if (seq === reqSeq) {
      loading.value = false;
      refreshing.value = false;
      loadingMore.value = false;
    }
  }
}

async function refreshFeed(): Promise<void> {
  await load(true);
}

function setScope(next: 'mine' | 'all'): void {
  if (scope.value === next) return;
  scope.value = next;
  items.value = [];
  nextCursor.value = null;
  todayCount.value = 0;
  error.value = '';
  hasNew.value = false;
  pull.value = 0;
  window.scrollTo({ top: 0, behavior: 'auto' });
  void load(true);
}

async function refreshWithNew(): Promise<void> {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  await refreshFeed();
}

/** 只把首页内容区的下拉手势当作刷新，避免拦截底部 Tab / 弹层 / 按钮的点击 */
function isPullTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return !target.closest(
    '.tabbar, .px-header, .mobile-head, .sidebar, .overlay, .sheet, .fab, .btt, .toasts, .mascot-picker, button, a, input, textarea, select',
  );
}
function onTouchStart(e: TouchEvent): void {
  if (window.scrollY > 0 || pullRefreshing.value || refreshing.value || !isPullTarget(e.target)) return;
  touchStartY = e.touches[0]?.clientY ?? null;
}
function onTouchMove(e: TouchEvent): void {
  if (touchStartY == null) return;
  const y = e.touches[0]?.clientY ?? 0;
  const dy = y - touchStartY;
  if (dy <= 0 || window.scrollY > 0) {
    pull.value = 0;
    return;
  }
  if (dy > 10 && e.cancelable) e.preventDefault();
  pull.value = Math.min(96, dy * 0.48);
}
async function onTouchEnd(): Promise<void> {
  if (touchStartY == null) return;
  touchStartY = null;
  const shouldRefresh = pull.value >= PULL_THRESHOLD;
  if (!shouldRefresh) {
    pull.value = 0;
    return;
  }
  pullRefreshing.value = true;
  pull.value = 52;
  masc.react('peek');
  await refreshFeed();
  pullRefreshing.value = false;
  pull.value = 0;
}

async function loadMore() {
  if (loading.value || loadingMore.value || !nextCursor.value) return;
  loadingMore.value = true;
  await load(false);
}

function closeNotice() {
  noticeClosed.value = true;
  try {
    localStorage.setItem(NOTICE_KEY, '1');
  } catch {
    /* ignore */
  }
}

function updateItem(id: number, patch: Partial<FeedItem>) {
  items.value = items.value.map((it) => (it.id === id ? { ...it, ...patch } : it));
  // 公开状态变化：通知其他页面（账本等）刷新
  if (patch.isPublic !== undefined) meta.bump();
}

function openReport(item: FeedItem) {
  reportItem.value = item;
}

async function onAction(item: FeedItem) {
  if (!item.isMine) {
    openReport(item);
    return;
  }
  // 自己的动态：取消公开
  const ok = await askConfirm({
    title: '取消公开这条动态？',
    text: '取消后它会立即从广场消失，你的账本明细不受影响，随时可以重新公开。',
    confirmText: '取消公开',
  });
  if (!ok) return;
  try {
    await api.updateTx(item.id, { isPublic: false, hideAmount: false });
    if (scope.value === 'all') {
      items.value = items.value.filter((it) => it.id !== item.id);
      todayCount.value = Math.max(0, todayCount.value - 1);
    }
    toast('已取消公开', 'success');
    meta.bump();
  } catch (err) {
    toast(err instanceof Error ? err.message : '操作失败', 'error');
  }
}

watch(
  () => auth.user?.id,
  () => {
    void load(true);
  },
);

watch(
  () => meta.version,
  () => {
    if (!loading.value) void load(true);
  },
);

// 轻量检查是否有更新动态：只提示「有新动态」，不替换当前已缓存列表
async function checkNew(): Promise<void> {
  if (scope.value === 'mine' && !auth.user) return;
  if (document.hidden || loading.value || refreshing.value || pullRefreshing.value || !items.value.length) return;
  if (Date.now() - lastCheckAt < 25000) return;
  lastCheckAt = Date.now();
  try {
    const r = await api.feed(null, 1, scope.value);
    const first = r.items[0];
    if (first && first.id > (items.value[0]?.id ?? 0) && !items.value.some((x) => x.id === first.id)) {
      hasNew.value = true;
      todayCount.value = r.todayCount;
      if (masc.state === 'idle') masc.react('walk');
    }
  } catch {
    /* 轮询失败忽略 */
  }
}

function bindTouch(): void {
  window.addEventListener('touchstart', onTouchStart, { passive: true });
  window.addEventListener('touchmove', onTouchMove, { passive: false });
  window.addEventListener('touchend', onTouchEnd, { passive: true });
  window.addEventListener('touchcancel', onTouchEnd, { passive: true });
}
function unbindTouch(): void {
  window.removeEventListener('touchstart', onTouchStart);
  window.removeEventListener('touchmove', onTouchMove);
  window.removeEventListener('touchend', onTouchEnd);
  window.removeEventListener('touchcancel', onTouchEnd);
}
function startPoll(): void {
  window.clearInterval(pollTimer);
  pollTimer = window.setInterval(() => void checkNew(), 45000);
}
function stopPoll(): void {
  window.clearInterval(pollTimer);
  pollTimer = undefined;
}

onMounted(() => {
  void load(true);
  io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) void loadMore();
    },
    { rootMargin: '320px 0px' },
  );
  if (sentinel.value) io.observe(sentinel.value);
});

// KeepAlive 缓存：只在本页处于激活状态时挂下拉刷新监听与轮询，切走即停
onActivated(() => {
  bindTouch();
  startPoll();
  void checkNew();
});

onDeactivated(() => {
  unbindTouch();
  stopPoll();
  touchStartY = null;
  pull.value = 0;
});

onBeforeUnmount(() => {
  io?.disconnect();
  stopPoll();
  unbindTouch();
});
</script>

<template>
  <div class="page wide">
    <TopProgress :show="refreshing || pullRefreshing" />

    <!-- 下拉刷新指示 -->
    <Transition name="pull-fade">
      <div
        v-if="pull > 0 || pullRefreshing"
        class="pull-indicator"
        :style="{ transform: `translate(-50%, ${Math.max(0, pull - 46)}px)`, opacity: Math.min(1, Math.max(0.15, pull / 52)) }"
        aria-live="polite"
      >
        <span v-if="pullRefreshing" class="spinner sm"></span>
        <span v-else class="pull-arrow" :style="{ transform: `rotate(${pull >= PULL_THRESHOLD ? 180 : 0}deg)` }" aria-hidden="true">↓</span>
        <span>{{ pullRefreshing ? '正在刷新…' : pull >= PULL_THRESHOLD ? '松开刷新' : '下拉刷新' }}</span>
      </div>
    </Transition>

    <!-- 有新动态提示 -->
    <Transition name="new-pill">
      <button v-if="hasNew && !loading" type="button" class="new-pill" @click="refreshWithNew">
        <span aria-hidden="true">↑</span> 有新动态，点击刷新
      </button>
    </Transition>

    <div class="feed-layout">
      <div class="feed-main">
        <div class="feed-head">
          <div>
            <h1 class="page-title">{{ scope === 'mine' ? '我的记账动态' : '大家的记账动态' }}</h1>
            <p class="page-sub">{{ scope === 'mine' ? '我的全部记录（公开和私密都在这里）' : '看看大家最近记了什么 · 只按公开时间排序，没有排名' }}</p>
          </div>
        </div>

        <!-- 范围切换：默认只看自己，可切换到所有人 -->
        <div class="scope-bar">
          <div class="scope-tabs" role="tablist" aria-label="记账列表显示范围">
            <button
              type="button"
              role="tab"
              class="scope-tab"
              :class="{ on: scope === 'mine' }"
              :aria-selected="scope === 'mine'"
              @click="setScope('mine')"
            >
              只看自己
            </button>
            <button
              type="button"
              role="tab"
              class="scope-tab"
              :class="{ on: scope === 'all' }"
              :aria-selected="scope === 'all'"
              @click="setScope('all')"
            >
              所有人
            </button>
          </div>
          <span class="scope-hint muted tiny">{{ scope === 'mine' ? '我的全部记录（公开 + 私密）' : '大家公开到广场的记录' }}</span>
        </div>

        <!-- 首页小伙伴：可切换 8 个卡通形象，记账成功 / 超预算时联动反应 -->
        <MascotWidget />

        <!-- 游客提示条 -->
        <div v-if="!auth.user && !noticeClosed && scope === 'all'" class="notice">
          <span class="notice-ico" aria-hidden="true">👋</span>
          <span class="grow">登录后可以点赞、回应，也能记下自己的每一笔</span>
          <button type="button" class="btn btn-soft btn-sm" @click="auth.openLogin()">登录</button>
          <button type="button" class="btn-icon notice-close" aria-label="关闭提示" @click="closeNotice">✕</button>
        </div>

        <div v-if="todayCount > 0 && !loading" class="today-hint">
          {{ scope === 'mine' ? `今天记了 ${todayCount} 笔` : `今天已有 ${todayCount} 笔公开记录` }} · 按时间倒序
        </div>

        <!-- 首次加载骨架 -->
        <template v-if="loading">
          <div v-for="n in 3" :key="n" class="card" style="padding: 16px">
            <div class="row" style="gap: 10px">
              <div class="skeleton" style="width: 38px; height: 38px; border-radius: 50%"></div>
              <div class="grow">
                <div class="skeleton" style="height: 12px; width: 96px; margin-bottom: 6px"></div>
                <div class="skeleton" style="height: 10px; width: 64px"></div>
              </div>
            </div>
            <div class="skeleton" style="height: 42px; width: 70%; margin-top: 14px"></div>
            <div class="skeleton" style="height: 30px; width: 100%; margin-top: 16px"></div>
          </div>
        </template>

        <!-- 错误 -->
        <div v-else-if="error && !items.length" class="card empty">
          <div class="empty-emoji" aria-hidden="true">😵</div>
          <h3>加载失败</h3>
          <p>{{ error }}</p>
          <button type="button" class="btn btn-primary" @click="load(true)">重试</button>
        </div>

        <!-- 空态：游客看「只看自己」 -->
        <div v-else-if="scope === 'mine' && !auth.user" class="card empty">
          <div class="empty-emoji" aria-hidden="true">🔐</div>
          <h3>登录后查看自己的记账动态</h3>
          <p>登录后，这里会显示你的全部记录（公开和私密）；也可以先看看所有人的动态。</p>
          <div class="empty-actions">
            <button type="button" class="btn btn-primary" @click="auth.openLogin()">登录 / 注册</button>
            <button type="button" class="btn btn-soft" @click="setScope('all')">先看看所有人</button>
          </div>
        </div>

        <!-- 空态：自己的记录为空 -->
        <div v-else-if="scope === 'mine' && !items.length" class="card empty">
          <div class="empty-emoji" aria-hidden="true">📝</div>
          <h3>你还没有记账</h3>
          <p>记下第一笔吧，不管是否公开，你的记录都会出现在这里。</p>
          <div class="empty-actions">
            <button type="button" class="btn btn-primary" @click="record.openNew()">记一笔</button>
            <button type="button" class="btn btn-soft" @click="setScope('all')">看看所有人</button>
          </div>
        </div>

        <!-- 空态：所有人 -->
        <div v-else-if="!items.length" class="card empty">
          <div class="empty-emoji" aria-hidden="true">🌱</div>
          <h3>广场还很安静</h3>
          <p>记一笔时打开「公开到广场」，你的记录就会出现在这里，也能看到别人记了什么。</p>
          <button v-if="auth.user" type="button" class="btn btn-primary" @click="record.openNew()">记一笔</button>
          <button v-else type="button" class="btn btn-primary" @click="auth.openLogin()">登录 / 注册</button>
        </div>

        <template v-else>
          <TransitionGroup name="feed-list" tag="div" class="feed-cards" appear>
            <FeedCard
              v-for="(it, idx) in items"
              :key="it.id"
              :item="it"
              :style="{ '--i': Math.min(idx, 8) }"
              @updated="(patch) => updateItem(it.id, patch)"
              @need-login="auth.openLogin()"
              @report="onAction"
            />
          </TransitionGroup>
          <div class="feed-tail">
            <span v-if="loadingMore" class="loading-row" style="padding: 8px 0"><span class="spinner sm"></span>加载中…</span>
            <button v-else-if="error" type="button" class="btn-link" @click="loadMore">加载失败，点击重试</button>
            <span v-else-if="!nextCursor" class="muted tiny">没有更多了</span>
          </div>
        </template>
        <div ref="sentinel" style="height: 1px" aria-hidden="true"></div>
      </div>

      <aside class="feed-rail">
        <div class="card rail-card">
          <div class="rail-t">{{ scope === 'mine' ? '今日我的记账' : '今日广场' }}</div>
          <div class="rail-num num">{{ todayCount }} <span class="rail-unit">笔</span></div>
          <div class="rail-sub">
            {{
              scope === 'mine'
                ? `今天我记了 ${todayCount} 笔；这个范围显示你的全部记录（公开和私密）。`
                : `今天已有 ${todayCount} 笔公开记录；不显示名次，也不比较金额。`
            }}
          </div>
          <div v-if="latestText" class="rail-sub">{{ scope === 'mine' ? '我最近公开' : '最近一条' }}：{{ latestText }}</div>
        </div>
        <div class="card rail-card">
          <div class="rail-t">记账小贴士</div>
          <div class="rail-sub">先记下来，再想怎么省。随手一笔，比记得完美更重要。</div>
        </div>
      </aside>
    </div>

    <ReportSheet :item="reportItem" @close="reportItem = null" @done="load(true)" />
  </div>
</template>

<style scoped>
.feed-head {
  display: none;
  margin-bottom: 12px;
}
@media (min-width: 960px) {
  .feed-head {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 12px;
  }
}
.feeds,
.feed-main {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.notice {
  display: flex;
  align-items: center;
  gap: 8px;
  background: #fff;
  border: 1px solid var(--brand-soft-2);
  border-radius: 14px;
  padding: 8px 8px 8px 12px;
  font-size: 13px;
  color: var(--ink-2);
  box-shadow: var(--shadow-1);
}
.notice-ico {
  font-size: 16px;
}
.notice-close {
  width: 32px;
  height: 32px;
  font-size: 13px;
  color: var(--ink-3);
  flex: none;
}
.notice-close::after {
  inset: -6px;
}
.today-hint {
  font-size: 12px;
  color: var(--ink-3);
  padding: 2px 4px;
  font-variant-numeric: tabular-nums;
}
.feed-cards {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.feed-tail {
  display: flex;
  justify-content: center;
  padding: 14px 0 4px;
  min-height: 28px;
}
.scope-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 6px 10px;
  min-width: 0;
}
.scope-tabs {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 3px;
  border-radius: 999px;
  background: var(--bg-3);
  border: 1px solid var(--line);
  flex: none;
}
.scope-tab {
  height: 32px;
  padding: 0 16px;
  border: none;
  border-radius: 999px;
  background: transparent;
  color: var(--ink-3);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  transition: background 0.18s ease, color 0.18s ease, box-shadow 0.18s ease;
  -webkit-tap-highlight-color: transparent;
}
.scope-tab:hover:not(.on) {
  color: var(--ink-2);
}
.scope-tab.on {
  background: #fff;
  color: var(--brand-dark);
  box-shadow: var(--shadow-1);
}
.scope-tab:active {
  transform: scale(0.97);
}
/* 说明文字不截断：窄屏时换到下一行完整显示，宽屏再与切换按钮同行靠右 */
.scope-hint {
  flex: 1 1 100%;
  min-width: 0;
  white-space: normal;
  overflow: visible;
  line-height: 1.45;
  padding-left: 2px;
}
@media (min-width: 720px) {
  .scope-hint {
    flex: 1 1 auto;
    text-align: right;
  }
}
.empty-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
}
.pull-indicator {
  position: fixed;
  top: 60px;
  left: 50%;
  z-index: 38;
  display: flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.97);
  border: 1px solid var(--line-2);
  box-shadow: var(--shadow-2);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-2);
  pointer-events: none;
  white-space: nowrap;
}
.pull-arrow {
  display: inline-block;
  color: var(--brand);
  font-weight: 700;
  transition: transform 0.18s ease;
}
.new-pill {
  position: sticky;
  width: fit-content;
  top: calc(var(--header-h) + 8px);
  z-index: 30;
  align-self: center;
  margin: 0 auto 8px;
  display: flex;
  align-items: center;
  gap: 4px;
  height: 34px;
  padding: 0 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.97);
  border: 1px solid var(--brand-soft-2);
  box-shadow: var(--shadow-2);
  color: var(--brand-dark);
  font-size: 12.5px;
  font-weight: 700;
}
.new-pill:active {
  transform: scale(0.96);
}
.new-pill-enter-active,
.new-pill-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.new-pill-enter-from,
.new-pill-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
.pull-fade-enter-active,
.pull-fade-leave-active {
  transition: opacity 0.16s ease;
}
.pull-fade-enter-from,
.pull-fade-leave-to {
  opacity: 0;
}
.feed-list-enter-active {
  transition: opacity 0.26s ease, transform 0.26s cubic-bezier(0.22, 1, 0.36, 1);
  transition-delay: calc(var(--i, 0) * 28ms);
}
.feed-list-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}
.feed-list-enter-from {
  opacity: 0;
  transform: translateY(10px);
}
.feed-list-leave-to {
  opacity: 0;
  transform: scale(0.98);
}
.feed-list-move {
  transition: transform 0.22s ease;
}
@media (min-width: 960px) {
  .pull-indicator {
    top: 16px;
  }
  .new-pill {
    top: 10px;
  }
}
.feed-rail {
  display: none;
}
@media (min-width: 1280px) {
  .feed-rail {
    display: flex;
    flex-direction: column;
    gap: 12px;
    position: sticky;
    top: 24px;
  }
  .rail-card {
    padding: 14px 16px;
  }
  .rail-t {
    font-size: 12px;
    font-weight: 600;
    color: var(--ink-3);
    letter-spacing: 0.3px;
    margin-bottom: 6px;
  }
  .rail-num {
    font-size: 30px;
    font-weight: 700;
    line-height: 1.1;
    color: var(--ink);
  }
  .rail-unit {
    font-size: 14px;
    font-weight: 500;
    color: var(--ink-3);
  }
  .rail-sub {
    font-size: 12.5px;
    color: var(--ink-3);
    line-height: 1.65;
    margin-top: 6px;
  }
}
</style>
