import { reactive } from 'vue';

export interface ToastAction {
  label: string;
  run: () => void;
}

export interface ToastItem {
  id: number;
  text: string;
  kind: 'info' | 'success' | 'error';
  action?: ToastAction;
}

export const toasts = reactive<ToastItem[]>([]);

let seq = 0;

export function dismissToast(id: number): void {
  const idx = toasts.findIndex((t) => t.id === id);
  if (idx >= 0) toasts.splice(idx, 1);
}

export function toast(text: string, kind: ToastItem['kind'] = 'info', ms = 2600, action?: ToastAction): number {
  const id = ++seq;
  toasts.push({ id, text, kind, action });
  window.setTimeout(() => dismissToast(id), ms);
  return id;
}
