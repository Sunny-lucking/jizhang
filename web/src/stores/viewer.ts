import { reactive } from 'vue';

/** 图片全屏查看器状态（全局单例，由 App 里的 ImageViewer 渲染） */
export const viewerState = reactive({
  open: false,
  urls: [] as string[],
  index: 0,
});

export function openImageViewer(urlOrUrls: string | string[], index = 0): void {
  const urls = (Array.isArray(urlOrUrls) ? urlOrUrls : [urlOrUrls]).filter(Boolean);
  if (!urls.length) return;
  viewerState.urls = urls;
  viewerState.index = Math.max(0, Math.min(urls.length - 1, index));
  viewerState.open = true;
}

export function closeImageViewer(): void {
  viewerState.open = false;
}

export function stepImageViewer(delta: number): void {
  const n = viewerState.urls.length;
  if (n <= 1) return;
  viewerState.index = (viewerState.index + delta + n) % n;
}
