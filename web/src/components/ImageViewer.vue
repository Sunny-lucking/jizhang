<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { closeImageViewer, stepImageViewer, viewerState } from '@/stores/viewer';
import { thumbUrl } from '@/lib/image';

// 大图也走 1280 档缩略图（清晰度足够，体积通常只有原图的几十分之一）；非本服务地址原样加载
const current = computed(() => thumbUrl(viewerState.urls[viewerState.index] || '', 1280));
const total = computed(() => viewerState.urls.length);
const imgLoaded = ref(false);
watch(current, () => {
  imgLoaded.value = false;
});
let touchStart: { x: number; y: number; t: number } | null = null;

function onKey(e: KeyboardEvent): void {
  if (!viewerState.open) return;
  if (e.key === 'Escape') closeImageViewer();
  else if (e.key === 'ArrowLeft') stepImageViewer(-1);
  else if (e.key === 'ArrowRight') stepImageViewer(1);
}

function onTouchStart(e: TouchEvent): void {
  const t = e.touches[0];
  if (t) touchStart = { x: t.clientX, y: t.clientY, t: Date.now() };
}
function onTouchEnd(e: TouchEvent): void {
  if (!touchStart) return;
  const t = e.changedTouches[0];
  if (!t) {
    touchStart = null;
    return;
  }
  const dx = t.clientX - touchStart.x;
  const dy = t.clientY - touchStart.y;
  const dt = Date.now() - touchStart.t;
  touchStart = null;
  if (dt > 600) return;
  if (dy > 80 && Math.abs(dy) > Math.abs(dx)) {
    closeImageViewer();
  } else if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy)) {
    stepImageViewer(dx > 0 ? -1 : 1);
  }
}

/** 锁住底层页面滚动（ios/安卓/桌面都生效）：固定 body 并记录/恢复滚动位置 */
let scrollLock: { scrollY: number; bodyStyle: string; htmlOverflow: string } | null = null;

function lockPageScroll(): void {
  if (scrollLock) return;
  const body = document.body;
  const html = document.documentElement;
  const scrollY = window.scrollY || html.scrollTop || 0;
  const scrollbarW = window.innerWidth - html.clientWidth;
  scrollLock = { scrollY, bodyStyle: body.style.cssText, htmlOverflow: html.style.overflow };
  html.style.overflow = 'hidden';
  body.style.position = 'fixed';
  body.style.top = `-${scrollY}px`;
  body.style.left = '0';
  body.style.right = '0';
  body.style.width = '100%';
  body.style.overflow = 'hidden';
  if (scrollbarW > 0) body.style.paddingRight = `${scrollbarW}px`;
}

function unlockPageScroll(): void {
  if (!scrollLock) return;
  const { scrollY, bodyStyle, htmlOverflow } = scrollLock;
  scrollLock = null;
  document.body.style.cssText = bodyStyle;
  document.documentElement.style.overflow = htmlOverflow;
  window.scrollTo(0, scrollY);
}

watch(
  () => viewerState.open,
  (open) => {
    if (open) {
      lockPageScroll();
      imgLoaded.value = false;
    } else {
      unlockPageScroll();
    }
  },
  { immediate: true },
);

onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKey);
  unlockPageScroll();
});
</script>

<template>
  <Teleport to="body">
    <Transition name="viewer">
      <div
        v-if="viewerState.open"
        class="viewer"
        role="dialog"
        aria-modal="true"
        aria-label="查看图片"
        @click.self="closeImageViewer"
        @touchstart.passive="onTouchStart"
        @touchend.passive="onTouchEnd"
        @touchmove.prevent
        @wheel.prevent
      >
        <button type="button" class="viewer-close" aria-label="关闭" @click="closeImageViewer">✕</button>
        <Transition name="viewer-ph">
          <div v-if="!imgLoaded" class="viewer-ph" aria-hidden="true">
            <i class="viewer-ph-coin">¥</i>
            <i class="viewer-ph-spark sp1">✦</i>
            <i class="viewer-ph-spark sp2">✦</i>
            <span class="viewer-ph-tip">图片加载中…</span>
          </div>
        </Transition>
        <Transition name="viewer-img" mode="out-in">
          <img
            :key="current"
            :src="current"
            class="viewer-img"
            alt="记账图片大图"
            @load="imgLoaded = true"
            @error="imgLoaded = true"
          />
        </Transition>
        <template v-if="total > 1">
          <button type="button" class="viewer-nav prev" aria-label="上一张" @click.stop="stepImageViewer(-1)">‹</button>
          <button type="button" class="viewer-nav next" aria-label="下一张" @click.stop="stepImageViewer(1)">›</button>
          <div class="viewer-count num">{{ viewerState.index + 1 }} / {{ total }}</div>
        </template>
        <div class="viewer-tip">点击空白处或下滑关闭</div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.viewer {
  position: fixed;
  inset: 0;
  z-index: 400;
  background: rgba(8, 8, 12, 0.92);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  overscroll-behavior: contain;
  touch-action: none;
}
.viewer-img {
  max-width: min(94vw, 1200px);
  max-height: 84vh;
  width: auto;
  height: auto;
  object-fit: contain;
  border-radius: 10px;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.5);
  background: #111;
  user-select: none;
}
/* 大图加载占位：与缩略图同款奶油底 + 蹦跳金币 */
.viewer-ph {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  width: min(62vw, 260px);
  height: min(46vw, 190px);
  border-radius: 18px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  background: linear-gradient(115deg, #fff1f4 0%, #ffe7d6 28%, #fff8ec 50%, #e8f8f1 74%, #fff1f4 100%);
  background-size: 240% 100%;
  animation: viewer-ph-sheen 2.3s linear infinite;
  box-shadow: 0 18px 50px rgba(0, 0, 0, 0.35);
}
@keyframes viewer-ph-sheen {
  from {
    background-position: 0% 50%;
  }
  to {
    background-position: -240% 50%;
  }
}
.viewer-ph-coin {
  display: grid;
  place-items: center;
  width: 62px;
  height: 62px;
  border-radius: 50%;
  font-style: normal;
  font-weight: 800;
  font-size: 31px;
  line-height: 1;
  color: #fff;
  text-shadow: 0 2px 4px rgba(120, 70, 0, 0.3);
  background: radial-gradient(circle at 35% 28%, #ffe89a, #ffc53d 55%, #e8951a);
  box-shadow: inset 0 0 0 3px rgba(255, 255, 255, 0.5), inset 0 -6px 10px rgba(160, 90, 0, 0.2),
    0 8px 18px rgba(245, 166, 35, 0.4);
  animation: viewer-ph-bounce 1.25s cubic-bezier(0.36, 0, 0.3, 1) infinite;
}
@keyframes viewer-ph-bounce {
  0%,
  100% {
    transform: translateY(0) rotate(-8deg) scale(1);
  }
  22% {
    transform: translateY(-22%) rotate(7deg) scale(1.06);
  }
  42% {
    transform: translateY(0) rotate(0deg) scale(0.94);
  }
  56% {
    transform: translateY(-9%) rotate(-4deg) scale(1.02);
  }
  70% {
    transform: translateY(0) rotate(0deg) scale(1);
  }
}
.viewer-ph-spark {
  position: absolute;
  font-style: normal;
  font-size: 18px;
  line-height: 1;
  color: #ff8fa3;
  opacity: 0;
  animation: viewer-ph-twinkle 1.5s ease-in-out infinite;
}
.viewer-ph-spark.sp1 {
  top: 18%;
  right: 18%;
}
.viewer-ph-spark.sp2 {
  bottom: 26%;
  left: 18%;
  font-size: 14px;
  color: #58c99a;
  animation-delay: 0.55s;
}
@keyframes viewer-ph-twinkle {
  0%,
  100% {
    opacity: 0;
    transform: scale(0.5) rotate(0deg);
  }
  50% {
    opacity: 1;
    transform: scale(1.15) rotate(24deg);
  }
}
.viewer-ph-tip {
  font-size: 12px;
  font-weight: 600;
  color: #b08a6a;
  letter-spacing: 0.04em;
}
.viewer-ph-leave-active {
  transition: opacity 0.22s ease;
}
.viewer-ph-leave-to {
  opacity: 0;
}
.viewer-close {
  position: absolute;
  top: max(14px, env(safe-area-inset-top, 0px));
  right: 14px;
  z-index: 2;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  font-size: 18px;
  display: grid;
  place-items: center;
}
.viewer-close:active {
  background: rgba(255, 255, 255, 0.28);
  transform: scale(0.94);
}
.viewer-nav {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
  font-size: 28px;
  display: grid;
  place-items: center;
}
.viewer-nav.prev {
  left: 12px;
}
.viewer-nav.next {
  right: 12px;
}
.viewer-count {
  position: absolute;
  bottom: max(18px, env(safe-area-inset-bottom, 0px));
  left: 50%;
  transform: translateX(-50%);
  color: rgba(255, 255, 255, 0.86);
  font-size: 13px;
  background: rgba(255, 255, 255, 0.12);
  padding: 4px 12px;
  border-radius: 999px;
}
.viewer-tip {
  position: absolute;
  bottom: max(18px, env(safe-area-inset-bottom, 0px));
  left: 50%;
  transform: translateX(-50%);
  color: rgba(255, 255, 255, 0.55);
  font-size: 12px;
  pointer-events: none;
  white-space: nowrap;
}
.viewer-count + .viewer-tip {
  bottom: max(50px, calc(env(safe-area-inset-bottom, 0px) + 44px));
}
.viewer-enter-active,
.viewer-leave-active {
  transition: opacity 0.2s ease;
}
.viewer-enter-from,
.viewer-leave-to {
  opacity: 0;
}
.viewer-enter-active .viewer-img {
  animation: viewer-zoom 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}
@keyframes viewer-zoom {
  from {
    transform: scale(0.9);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}
.viewer-img-enter-active,
.viewer-img-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}
.viewer-img-enter-from {
  opacity: 0;
  transform: translateX(14px) scale(0.98);
}
.viewer-img-leave-to {
  opacity: 0;
  transform: translateX(-14px) scale(0.98);
}
</style>
