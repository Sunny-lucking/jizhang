<script setup lang="ts">
import { nextTick, onActivated, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from 'vue';
import { useAuthStore } from '@peigexing/auth-kit/vue';
import MascotCharacter from '@/components/MascotCharacter.vue';
import { useMascotStore } from '@/stores/mascot';
import { useMetaStore } from '@/stores/meta';
import { api } from '@/api/client';
import { currentMonth } from '@/lib/date';

const masc = useMascotStore();
const meta = useMetaStore();
const auth = useAuthStore();
const stripRef = ref<HTMLElement | null>(null);
const stageRef = ref<HTMLElement | null>(null);
const docked = ref(false);

let idleTimer: number | undefined;
let rafId = 0;
let saveCount = 0;
let lastActivity = Date.now();
let wasActivated = false;
let dockTop = 81;
let dockRight = 15;
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function bumpActivity() {
  lastActivity = Date.now();
  if (masc.state === 'sleep') masc.play('idle', 0);
}

/** 视线跟随：仅写 CSS 变量，不触发 Vue 重渲染 */
function onPointerMove(e: PointerEvent) {
  bumpActivity();
  if (!masc.gazeEnabled || reduceMotion() || !stageRef.value) return;
  if (rafId) return;
  rafId = window.requestAnimationFrame(() => {
    rafId = 0;
    const el = stageRef.value;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const x = Math.max(-1, Math.min(1, (e.clientX - cx) / 180));
    const y = Math.max(-1, Math.min(1, (e.clientY - cy) / 150));
    el.style.setProperty('--look-x', x.toFixed(3));
    el.style.setProperty('--look-y', y.toFixed(3));
  });
}

function resetGaze() {
  if (rafId) window.cancelAnimationFrame(rafId);
  rafId = 0;
  stageRef.value?.style.removeProperty('--look-x');
  stageRef.value?.style.removeProperty('--look-y');
}

let homeTimer: number | undefined;
let homeReady = false;

/** 记录小金在首页卡片边时相对视口的原始位置，作为滚动后的「归位点」 */
function captureHome(): void {
  const el = stageRef.value;
  if (!el || docked.value) return;
  const r = el.getBoundingClientRect();
  // 用文档坐标：即使入场动画或页面已滚动，也能还原出 scrollY=0 时的视口位置
  dockTop = r.top + window.scrollY;
  dockRight = window.innerWidth - r.right;
  el.style.setProperty('--dock-top', `${dockTop.toFixed(1)}px`);
  el.style.setProperty('--dock-right', `${dockRight.toFixed(1)}px`);
  homeReady = true;
}

function scheduleHomeCapture(): void {
  window.clearTimeout(homeTimer);
  captureHome();
  // 等首页 3D 入场转场结束后再校准一次，避免读到动画中的偏移
  homeTimer = window.setTimeout(captureHome, 400);
}

/** 页面滚动后直接固定小金在视口原位，不做跑回动画 */
function updateDock(): void {
  const el = stageRef.value;
  if (!el || !stripRef.value || !masc.current) return;
  if (!homeReady) captureHome();
  docked.value = window.scrollY > 36;
}

function onScroll() {
  bumpActivity();
  updateDock();
}

function onResize() {
  captureHome();
  updateDock();
}

function bindActivity() {
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', bumpActivity, { passive: true });
  window.addEventListener('keydown', bumpActivity, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('mouseleave', resetGaze);
}

function unbindActivity() {
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerdown', bumpActivity);
  window.removeEventListener('keydown', bumpActivity);
  window.removeEventListener('scroll', onScroll);
  window.removeEventListener('resize', onResize);
  document.removeEventListener('mouseleave', resetGaze);
  resetGaze();
}

onMounted(() => {
  bindActivity();
  scheduleHomeCapture();
  masc.greet();
  // 闲置 20s 打瞌睡
  idleTimer = window.setInterval(() => {
    if (document.hidden || reduceMotion() || masc.state !== 'idle') return;
    if (Date.now() - lastActivity >= 20000) masc.react('sleep');
  }, 1000);
});

onActivated(() => {
  bindActivity();
  if (!homeReady) scheduleHomeCapture();
  updateDock();
  if (wasActivated && masc.state === 'idle') masc.react('walk');
  wasActivated = true;
});

onDeactivated(() => {
  unbindActivity();
  docked.value = false;
});

onBeforeUnmount(() => {
  unbindActivity();
  window.clearInterval(idleTimer);
  window.clearTimeout(homeTimer);
});

// 从「不显示」切换回某个形象时重新记录归位点
watch(
  () => masc.current,
  async () => {
    await nextTick();
    homeReady = false;
    scheduleHomeCapture();
    updateDock();
  },
);

// 登录成功后挥手打招呼（首次进入已由 greet 负责）
watch(
  () => auth.user,
  (user, prev) => {
    if (user && !prev && masc.greeted && masc.state === 'idle') masc.react('wave');
  },
);

// 记账成功 → 按连续笔数轮换开心 / 吃金币 / 升级 / 星星眼 / 跳舞；超预算则补一条难过
watch(
  () => meta.version,
  async () => {
    if (meta.lastReason !== 'save' && meta.lastReason !== 'edit') return;
    saveCount++;
    const chain = ['happy', 'eat', 'upgrade', 'star', 'dance', 'flip', 'walk'] as const;
    const action = chain[(saveCount - 1) % chain.length];
    masc.react(action);
    if (!auth.user) return;
    try {
      const r = await api.budgets(currentMonth());
      if ((r.total?.percent ?? 0) >= 100) {
        window.setTimeout(() => masc.react('sad'), 4600);
      }
    } catch {
      /* 预算检查失败不影响吉祥物反馈 */
    }
  },
);
</script>

<template>
  <div v-if="masc.current" ref="stripRef" class="mascot-strip">
    <div class="mascot-copy">
      <div class="mascot-name">{{ masc.current.name }} <span>· {{ masc.current.role }}</span></div>
      <Transition name="mascot-line" mode="out-in">
        <div :key="masc.lineVisible ? masc.line : masc.current.hello" class="mascot-bubble">
          {{ masc.lineVisible ? masc.line : masc.current.hello }}
        </div>
      </Transition>
      <button type="button" class="mascot-switch" @click="masc.pickerOpen = true">换一个小伙伴 ›</button>
    </div>
    <div ref="stageRef" class="mascot-stage" :class="{ 'is-docked': docked }">
      <MascotCharacter :kind="masc.current.id" :state="masc.state" @poke="masc.poke" />
    </div>
  </div>
</template>

<style scoped>
.mascot-strip {
  position: relative;
  display: flex;
  align-items: center;
  margin-bottom: 58px;
  padding: 14px 14px 16px 16px;
  min-height: 122px;
  border-radius: 22px;
  background: linear-gradient(135deg, #fff8eb 0%, #ffeedf 100%);
  border: 1px solid #f6e2c8;
  box-shadow: 0 8px 24px rgba(190, 140, 70, .08);
  overflow: visible;
}
.mascot-strip::after {
  content: '';
  position: absolute;
  right: -12px;
  top: -26px;
  width: 196px;
  height: 196px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 214, 138, .42), rgba(255, 214, 138, 0) 70%);
  pointer-events: none;
}
.mascot-copy { position: relative; z-index: 2; min-width: 0; max-width: calc(100% - 152px); }
.mascot-name { font-size: 13px; font-weight: 800; color: #c9862b; letter-spacing: .01em; }
.mascot-name span { font-weight: 600; color: #a88e73; }
.mascot-bubble {
  margin-top: 5px;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.45;
  color: #5c4630;
  min-height: 44px;
}
.mascot-switch {
  margin-top: 6px;
  font-family: inherit;
  font-size: 12px;
  font-weight: 700;
  color: #b8762a;
  background: rgba(255, 255, 255, .86);
  border: 1px solid #f3dfc3;
  border-radius: 99px;
  padding: 5px 11px;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition: transform .14s ease, background .14s ease;
}
.mascot-switch:hover { background: #fff; transform: translateY(-1px); }
.mascot-switch:active { transform: translateY(1px) scale(.97); }
/* 形象不受卡片边界约束：放大并半身探出卡片下沿，头顶略越过上沿 */
.mascot-stage {
  position: absolute;
  z-index: 3;
  right: -2px;
  bottom: -42px;
  width: 164px;
  height: 164px;
  display: grid;
  place-items: center;
  filter: drop-shadow(0 10px 12px rgba(196, 138, 58, .16));
}
.mascot-stage::before {
  content: '';
  position: absolute;
  left: 50%;
  bottom: 12px;
  width: 104px;
  height: 18px;
  transform: translateX(-50%);
  border-radius: 50%;
  background: radial-gradient(ellipse, rgba(196, 138, 58, .22), rgba(196, 138, 58, 0) 72%);
  pointer-events: none;
}
.mascot-stage :deep(.mascot-art) { width: 164px; }
/* 页面滚动后直接固定在视口中的原始位置，不再随内容滚走 */
.mascot-stage.is-docked {
  position: fixed;
  top: var(--dock-top, 81px);
  right: var(--dock-right, 15px);
  bottom: auto;
  z-index: 35;
}
.mascot-line-enter-active, .mascot-line-leave-active {
  transition: opacity .2s ease, transform .24s cubic-bezier(.34, 1.35, .5, 1);
}
.mascot-line-enter-from { opacity: 0; transform: translateY(6px) scale(.96); }
.mascot-line-leave-to { opacity: 0; transform: translateY(-5px) scale(.98); }
@media (min-width: 960px) {
  .mascot-strip { min-height: 138px; margin-bottom: 66px; padding: 18px 20px; }
  .mascot-copy { max-width: calc(100% - 214px); }
  .mascot-stage { width: 198px; height: 198px; right: 10px; bottom: -48px; }
  .mascot-stage :deep(.mascot-art) { width: 198px; }
}
</style>
