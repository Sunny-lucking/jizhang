<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@peigexing/auth-kit/vue';
import UserAvatar from '@/components/UserAvatar.vue';
import { useMetaStore } from '@/stores/meta';
import { useMascotStore } from '@/stores/mascot';
import { toast } from '@/stores/toast';
import { askConfirm } from '@/stores/confirm';
import { formatYuan } from '@/lib/money';

const auth = useAuthStore();
const meta = useMetaStore();
const masc = useMascotStore();
const router = useRouter();

const rulesOpen = ref(false);
const loggingOut = ref(false);

const activeCount = computed(() => meta.activeAccounts.length);
const totalAssets = computed(() => meta.totalAssetsCents);

async function logout() {
  if (loggingOut.value) return;
  const ok = await askConfirm({
    title: '退出登录？',
    text: '退出会同步退出培歌行及其他应用的共享会话；账本数据仍保存在你的账号下。',
    confirmText: '退出登录',
    danger: true,
  });
  if (!ok) return;
  loggingOut.value = true;
  try {
    await auth.logout();
    meta.reset();
    toast('已退出登录', 'success');
    void router.replace('/');
  } finally {
    loggingOut.value = false;
  }
}
</script>

<template>
  <div class="page">
    <div class="page-head">
      <div>
        <h1 class="page-title">我的</h1>
        <div class="page-sub">账号、资产与隐私说明</div>
      </div>
    </div>

    <template v-if="auth.user">
      <!-- 用户卡 -->
      <section class="card user-card">
        <UserAvatar :name="auth.user.name" :color="auth.user.avatarColor" :src="auth.user.avatar" :size="52" />
        <div class="grow" style="min-width: 0">
          <div class="user-name ell">{{ auth.user.name }}</div>
          <div class="muted tiny ell">{{ auth.user.email }}</div>
          <div class="muted tiny" style="margin-top: 2px">账号资料由培歌行统一管理</div>
        </div>
        <button type="button" class="btn btn-sm btn-ghost" :disabled="loggingOut" @click="logout">退出登录</button>
      </section>

      <!-- 资产卡 -->
      <section class="card asset-card">
        <div class="grow">
          <div class="muted tiny">总资产（未归档账户余额之和）</div>
          <div class="asset-num num" :class="{ 'danger-text': totalAssets < 0 }">
            {{ totalAssets < 0 ? '-' : '' }}¥{{ formatYuan(totalAssets) }}
          </div>
        </div>
        <RouterLink to="/accounts" class="btn btn-ghost btn-sm">账户管理（{{ activeCount }}）›</RouterLink>
      </section>
    </template>

    <!-- 游客：不强制登录，只展示登录入口；点记一笔或其他操作时再提醒登录 -->
    <section v-else class="card guest-card">
      <div class="guest-avatar" aria-hidden="true">🙂</div>
      <div class="guest-title">还没有登录</div>
      <p class="guest-desc">登录后可以查看总资产、管理账户与分类，还能设置预算、看统计。你记的每一笔只保存在自己的账号下。</p>
      <button type="button" class="btn btn-primary btn-block" @click="auth.openLogin()">登录 / 注册</button>
    </section>

    <!-- 隐私说明（只读） -->
    <div class="section-title"><span>隐私说明</span></div>
    <section class="card privacy-card">
      <div class="privacy-row">
        <span class="privacy-ico" aria-hidden="true">📢</span>
        <div class="grow">
          <div class="privacy-title">公开到广场</div>
          <div class="privacy-desc">没有全局开关：每条记录在记一笔时单独选择，默认不公开；打开「隐藏金额」后，别人只看到分类和备注。</div>
        </div>
      </div>
      <div class="privacy-row">
        <span class="privacy-ico" aria-hidden="true">🚫</span>
        <div class="grow">
          <div class="privacy-title">不做排行榜</div>
          <div class="privacy-desc">这里不设排行榜，也不比较金额。你记了多少、花了多少，只有你自己看得到。</div>
        </div>
      </div>
    </section>

    <!-- 入口 -->
    <section class="card menu-card">
      <button type="button" class="menu-row" @click="masc.pickerOpen = true">
        <span class="menu-ico" aria-hidden="true">🐾</span>
        <span class="grow">我的小伙伴</span>
        <span class="muted tiny" style="margin-right: 6px">{{ masc.current ? masc.current.name : '不显示' }}</span>
        <span class="chev">›</span>
      </button>
      <RouterLink to="/categories" class="menu-row">
        <span class="menu-ico" aria-hidden="true">🏷️</span>
        <span class="grow">分类管理</span>
        <span class="chev">›</span>
      </RouterLink>
      <RouterLink to="/budgets" class="menu-row">
        <span class="menu-ico" aria-hidden="true">🎯</span>
        <span class="grow">预算管理</span>
        <span class="chev">›</span>
      </RouterLink>
      <RouterLink to="/stats" class="menu-row">
        <span class="menu-ico" aria-hidden="true">📊</span>
        <span class="grow">统计</span>
        <span class="chev">›</span>
      </RouterLink>
      <button type="button" class="menu-row" @click="rulesOpen = true">
        <span class="menu-ico" aria-hidden="true">📐</span>
        <span class="grow">统计口径与隐私说明</span>
        <span class="chev">›</span>
      </button>
    </section>

    <p class="ver muted tiny">小账本 v1.0.0 · 统一登录由培歌行提供</p>

    <!-- 口径说明 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="rulesOpen" class="overlay" @click.self="rulesOpen = false">
          <section class="sheet" role="dialog" aria-modal="true" aria-label="统计口径与隐私说明">
            <div class="handle"></div>
            <div class="sheet-head">
              <span style="width: 32px"></span>
              <div class="sheet-title">统计口径与隐私说明</div>
              <button type="button" class="sheet-close" aria-label="关闭" @click="rulesOpen = false">✕</button>
            </div>
            <div class="sheet-body">
              <ul class="rules">
                <li><b>金额</b>：全部以整数「分」存储与计算，页面显示到元的小数点后两位；支出为正数记录，页面显示时带负号。</li>
                <li><b>时长口径</b>：「今天 / 本月 / 本年」统一按北京时间（Asia/Shanghai）划分；记账日期只能选今天及以前。</li>
                <li><b>账户余额</b>：初始余额 + 收入合计 − 支出合计，每次打开实时计算。</li>
                <li><b>预算</b>：按月单独维护、不自动结转，只统计支出；进度 ≥70% 提醒、≥100% 视为超支。</li>
                <li><b>统计</b>：支出 = 支出记录的金额之和；结余 = 收入 − 支出；环比与上一整月 / 上一整年比较，上期为 0 时不显示。</li>
                <li><b>公开动态</b>：默认私密；公开后可选择隐藏金额，隐藏时服务器不返回金额；取消公开立刻从广场消失；管理员可下架被举报的内容。</li>
                <li><b>广场顺序</b>：只按公开时间倒序排列，不设排行榜、不做热度排序，也不展示任何人的汇总金额。</li>
                <li><b>互动</b>：点赞、4 个快捷回应（每人每条只能选一种）与举报；不能给自己点赞或回应；不提供评论与关注。</li>
              </ul>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.user-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
}
.user-name {
  font-size: 17px;
  font-weight: 700;
}
.asset-card {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  padding: 16px;
}
.asset-num {
  font-size: 26px;
  font-weight: 700;
  line-height: 1.3;
  margin-top: 2px;
}
.guest-card {
  padding: 24px 20px 20px;
  text-align: center;
}
.guest-avatar {
  width: 58px;
  height: 58px;
  margin: 0 auto 10px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 28px;
  background: linear-gradient(145deg, #fff1f3, #ffe4e9);
  box-shadow: inset 0 0 0 1px rgba(255, 43, 78, 0.12);
}
.guest-title {
  font-size: 16px;
  font-weight: 700;
}
.guest-desc {
  font-size: 13px;
  color: var(--ink-3);
  line-height: 1.65;
  margin: 6px auto 16px;
  max-width: 300px;
}
.privacy-card {
  padding: 2px 14px;
}
.privacy-row {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 0;
  border-bottom: 1px solid var(--line);
}
.privacy-row:last-child {
  border-bottom: none;
}
.privacy-ico {
  width: 34px;
  height: 34px;
  border-radius: 11px;
  background: var(--bg-3);
  display: grid;
  place-items: center;
  font-size: 17px;
  flex: none;
}
.privacy-title {
  font-size: 14px;
  font-weight: 600;
}
.privacy-desc {
  font-size: 12.5px;
  color: var(--ink-3);
  line-height: 1.6;
  margin-top: 2px;
}
.menu-card {
  margin-top: 12px;
  padding: 2px 8px;
}
.menu-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 12px 6px;
  font-size: 14.5px;
  text-align: left;
  border-bottom: 1px solid var(--line);
  border-radius: 8px;
}
.menu-row:last-child {
  border-bottom: none;
}
.menu-row:hover {
  background: var(--bg-2);
}
.menu-ico {
  width: 26px;
  text-align: center;
  font-size: 17px;
}
.chev {
  color: var(--ink-3);
  font-size: 18px;
}
.ver {
  text-align: center;
  margin-top: 22px;
}
.rules {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.rules li {
  font-size: 13px;
  color: var(--ink-2);
  line-height: 1.7;
  padding-left: 12px;
  position: relative;
}
.rules li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 9px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--brand);
}
.rules b {
  color: var(--ink);
}
</style>
