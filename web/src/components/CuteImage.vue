<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';

const props = withDefaults(
  defineProps<{
    src: string;
    alt?: string;
    loading?: 'lazy' | 'eager';
    size?: 'sm' | 'md' | 'lg';
  }>(),
  { alt: '', loading: 'lazy', size: 'md' },
);

const loaded = ref(false);
const imgEl = ref<HTMLImageElement | null>(null);

watch(
  () => props.src,
  () => {
    loaded.value = false;
  },
);

onMounted(() => {
  // 命中缓存时 load 事件可能早于监听或不再触发，补一次判断
  if (imgEl.value?.complete && imgEl.value.naturalWidth > 0) loaded.value = true;
});

function onLoad(): void {
  loaded.value = true;
}
</script>

<template>
  <span class="cute-img" :class="[`cute-img--${props.size}`, { 'is-loaded': loaded }]">
    <Transition name="cute-ph">
      <span v-if="!loaded" class="cute-img-ph" aria-hidden="true">
        <i class="cute-ph-coin">¥</i>
        <i class="cute-ph-spark sp1">✦</i>
        <i class="cute-ph-spark sp2">✦</i>
      </span>
    </Transition>
    <img ref="imgEl" :src="props.src" :alt="props.alt" :loading="props.loading" decoding="async" @load="onLoad" @error="onLoad" />
  </span>
</template>

<style scoped>
.cute-img {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  vertical-align: top;
}
.cute-img > img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: inherit;
  opacity: 0;
  pointer-events: none;
  transform: scale(1.04);
  transition: opacity 0.28s ease, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1);
}
.cute-img.is-loaded > img {
  opacity: 1;
  pointer-events: auto;
  transform: none;
}

/* 加载占位：奶油色流动底 + 蹦跳的小金币和闪烁星星 */
.cute-img-ph {
  position: absolute;
  inset: 0;
  z-index: 1;
  display: grid;
  place-items: center;
  overflow: hidden;
  background: #fff6ec;
  pointer-events: none;
}
/* 用 transform 做流光，避免 background-position 逐帧重绘拖慢图片加载时的点击响应 */
.cute-img-ph::before {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  background: linear-gradient(115deg, #fff1f4 0%, #ffe7d6 28%, #fff8ec 50%, #e8f8f1 74%, #fff1f4 100%);
  background-size: 240% 100%;
  will-change: transform;
  animation: cute-ph-sheen 2.3s linear infinite;
}
@keyframes cute-ph-sheen {
  from {
    transform: translate3d(0, 0, 0);
  }
  to {
    transform: translate3d(-58%, 0, 0);
  }
}
.cute-ph-coin {
  position: relative;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  font-style: normal;
  font-weight: 800;
  font-size: 15px;
  line-height: 1;
  color: #fff;
  text-shadow: 0 1px 2px rgba(120, 70, 0, 0.3);
  background: radial-gradient(circle at 35% 28%, #ffe89a, #ffc53d 55%, #e8951a);
  box-shadow: inset 0 0 0 2px rgba(255, 255, 255, 0.5), inset 0 -3px 5px rgba(160, 90, 0, 0.2),
    0 3px 8px rgba(245, 166, 35, 0.35);
  animation: cute-ph-bounce 1.25s cubic-bezier(0.36, 0, 0.3, 1) infinite;
  will-change: transform;
}
@keyframes cute-ph-bounce {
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
.cute-ph-spark {
  position: absolute;
  z-index: 1;
  font-style: normal;
  font-size: 11px;
  line-height: 1;
  color: #ff8fa3;
  opacity: 0;
  animation: cute-ph-twinkle 1.5s ease-in-out infinite;
}
.cute-ph-spark.sp1 {
  top: 16%;
  right: 16%;
}
.cute-ph-spark.sp2 {
  bottom: 14%;
  left: 16%;
  font-size: 9px;
  color: #58c99a;
  animation-delay: 0.55s;
}
@keyframes cute-ph-twinkle {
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

/* 尺寸档位：账本小缩略图 / 广场与卡片 / 大预览 */
.cute-img--sm .cute-ph-coin {
  width: 17px;
  height: 17px;
  font-size: 9px;
  box-shadow: inset 0 0 0 1.5px rgba(255, 255, 255, 0.5), 0 2px 4px rgba(245, 166, 35, 0.3);
  animation-duration: 1.1s;
}
.cute-img--sm .cute-ph-spark {
  display: none;
}
.cute-img--lg .cute-ph-coin {
  width: 36px;
  height: 36px;
  font-size: 18px;
}
.cute-img--lg .cute-ph-spark {
  font-size: 13px;
}

/* 图片加载完成后占位层淡出 */
.cute-ph-leave-active {
  transition: opacity 0.26s ease;
}
.cute-ph-leave-to {
  opacity: 0;
}
</style>
