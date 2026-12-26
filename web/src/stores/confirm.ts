import { reactive } from 'vue';

export interface ConfirmOptions {
  title: string;
  text?: string;
  confirmText?: string;
  danger?: boolean;
}

export const confirmState = reactive({
  open: false,
  title: '',
  text: '',
  confirmText: '确定',
  danger: false,
  resolve: null as null | ((ok: boolean) => void),
});

/** 全局确认弹窗：await askConfirm({...}) → true / false */
export function askConfirm(opts: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    confirmState.open = true;
    confirmState.title = opts.title;
    confirmState.text = opts.text || '';
    confirmState.confirmText = opts.confirmText || '确定';
    confirmState.danger = Boolean(opts.danger);
    confirmState.resolve = resolve;
  });
}

export function settleConfirm(ok: boolean): void {
  const r = confirmState.resolve;
  confirmState.open = false;
  confirmState.resolve = null;
  r?.(ok);
}
