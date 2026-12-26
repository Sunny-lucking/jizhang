import { reactive } from 'vue';

/** 全局轻量界面状态：最近新增/保存的记录（用于列表高亮） */
export const uiState = reactive({
  recentTxId: null as number | null,
  recentAt: 0,
});

let clearTimer: number | undefined;

/** 标记某条记录为「刚刚记下」，列表里会短暂高亮后自动清除 */
export function markRecentTx(id: number): void {
  uiState.recentTxId = id;
  uiState.recentAt = Date.now();
  window.clearTimeout(clearTimer);
  clearTimer = window.setTimeout(() => {
    if (uiState.recentTxId === id) uiState.recentTxId = null;
  }, 2600);
}
