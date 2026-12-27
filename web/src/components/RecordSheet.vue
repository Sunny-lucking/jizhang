<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { useAuthStore } from '@peigexing/auth-kit/vue';
import { api } from '@/api/client';
import { useMetaStore, useRecordStore } from '@/stores/meta';
import { toast } from '@/stores/toast';
import { askConfirm } from '@/stores/confirm';
import { markRecentTx } from '@/stores/ui';
import { openImageViewer } from '@/stores/viewer';
import CuteImage from '@/components/CuteImage.vue';
import { centsToYuanInput, formatYuan, sanitizeYuanInput, yuanInputToCents } from '@/lib/money';
import { todayYmd } from '@/lib/date';
import { compressImage, thumbUrl } from '@/lib/image';
import type { Category, Kind, TxPayload } from '@/types';

const record = useRecordStore();
const meta = useMetaStore();
const auth = useAuthStore();

const range = ref<HTMLDivElement | null>(null);
const amountEl = ref<HTMLInputElement | null>(null);
const fileEl = ref<HTMLInputElement | null>(null);

const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const kind = ref<Kind>('expense');
const amountStr = ref('');
const categoryId = ref<number | null>(null);
const accountId = ref<number | null>(null);
const occurredOn = ref(todayYmd());
const note = ref('');
const imageUrl = ref<string | null>(null);
const uploading = ref(false);
const savedOk = ref(false);
const amountError = ref('');
const isPublic = ref(false);
const hideAmount = ref(false);
const submitting = ref(false);
const deleting = ref(false);

const today = todayYmd();
const editing = computed(() => record.editing);
const isEdit = computed(() => Boolean(editing.value));

function lastKey(name: string, k: string) {
  return `jz_last_${name}_${k}`;
}
function readLast(name: string, k: string): number | null {
  const v = Number(localStorage.getItem(lastKey(name, k)) || 0);
  return Number.isInteger(v) && v > 0 ? v : null;
}
function writeLast(name: string, k: string, id: number) {
  try {
    localStorage.setItem(lastKey(name, k), String(id));
  } catch {
    /* ignore quota errors */
  }
}

const categories = computed<Category[]>(() => {
  const list = meta.categoriesOf(kind.value);
  if (editing.value && editing.value.kind === kind.value && !list.some((c) => c.id === editing.value!.categoryId)) {
    return [...list, { ...editing.value.category, kind: kind.value, sort: 999, archived: true }];
  }
  return list;
});

const accounts = computed(() => {
  const list = meta.activeAccounts;
  if (editing.value && !list.some((a) => a.id === editing.value!.accountId)) {
    const fallback = meta.accountById(editing.value.accountId);
    if (fallback) return [...list, fallback];
  }
  return list;
});

const amountPreview = computed(() => {
  const c = yuanInputToCents(amountStr.value);
  return c != null ? formatYuan(c) : null;
});

function pickDefaultCategory(k: Kind) {
  const list = meta.categoriesOf(k);
  if (!list.length) {
    categoryId.value = null;
    return;
  }
  const last = readLast('category', k);
  categoryId.value = list.some((c) => c.id === last) ? last : list[0].id;
}

function pickDefaultAccount() {
  const list = meta.activeAccounts;
  if (!list.length) {
    accountId.value = null;
    return;
  }
  const last = readLast('account', 'default');
  accountId.value = list.some((a) => a.id === last) ? last : list[0].id;
}

function resetForOpen() {
  deleting.value = false;
  submitting.value = false;
  uploading.value = false;
  savedOk.value = false;
  amountError.value = '';
  const tx = record.editing;
  if (tx) {
    kind.value = tx.kind;
    amountStr.value = centsToYuanInput(tx.amountCents);
    categoryId.value = tx.categoryId;
    accountId.value = tx.accountId;
    occurredOn.value = tx.occurredOn;
    note.value = tx.note;
    imageUrl.value = tx.imageUrl || null;
    isPublic.value = tx.isPublic;
    hideAmount.value = tx.isPublic && tx.hideAmount;
  } else {
    kind.value = 'expense';
    amountStr.value = '';
    occurredOn.value = today;
    note.value = '';
    imageUrl.value = null;
    isPublic.value = false;
    hideAmount.value = false;
    pickDefaultCategory('expense');
    pickDefaultAccount();
  }
}

watch(
  () => [record.open, record.editing] as const,
  ([open]) => {
    if (!open) return;
    resetForOpen();
    nextTick(() => {
      if (!isEdit.value) amountEl.value?.focus();
    });
  },
  { immediate: true },
);

watch(kind, (k) => {
  if (!record.open) return;
  if (isEdit.value && editing.value?.kind === k) return;
  pickDefaultCategory(k);
});

function onAmountInput(e: Event) {
  const el = e.target as HTMLInputElement;
  const next = sanitizeYuanInput(el.value);
  amountStr.value = next;
  amountError.value = '';
  el.value = next;
  nextTick(() => {
    if (range.value && document.activeElement === el) range.value.scrollLeft = range.value.scrollWidth;
  });
}

async function onPickImage(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || uploading.value) return;
  if (!IMAGE_TYPES.includes(file.type)) {
    toast('仅支持 JPG、PNG、WebP、GIF 图片', 'error');
    return;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    toast('图片不能超过 20MB', 'error');
    return;
  }
  uploading.value = true;
  try {
    const prepared = await compressImage(file);
    const r = await api.uploadImage(prepared);
    imageUrl.value = r.url;
  } catch (err) {
    toast(err instanceof Error ? err.message : '图片上传失败', 'error');
  } finally {
    uploading.value = false;
  }
}

function removeImage() {
  if (uploading.value) return;
  imageUrl.value = null;
}

function close() {
  if (submitting.value) return;
  record.close();
}

async function save() {
  if (submitting.value) return;
  if (uploading.value) {
    toast('图片上传中，请稍候', 'error');
    return;
  }
  const cents = yuanInputToCents(amountStr.value);
  if (cents == null || cents < 1) {
    amountError.value = '请输入大于 0 的金额';
    amountEl.value?.focus();
    return;
  }
  if (!categoryId.value) {
    toast('请选择分类', 'error');
    return;
  }
  if (!accountId.value) {
    toast('请选择账户', 'error');
    return;
  }
  if (!occurredOn.value || occurredOn.value > today) {
    toast('日期不能晚于今天', 'error');
    return;
  }
  const payload: TxPayload = {
    kind: kind.value,
    amountCents: cents,
    categoryId: categoryId.value,
    accountId: accountId.value,
    occurredOn: occurredOn.value,
    note: note.value.trim(),
    imageUrl: imageUrl.value,
    isPublic: isPublic.value,
    hideAmount: isPublic.value ? hideAmount.value : false,
  };
  submitting.value = true;
  try {
    let savedId: number;
    if (editing.value) {
      const r = await api.updateTx(editing.value.id, payload);
      savedId = r.transaction.id;
      toast('已保存修改', 'success');
    } else {
      const r = await api.createTx(payload);
      savedId = r.transaction.id;
      toast(payload.isPublic ? '已保存，已公开到广场' : '已保存', 'success');
    }
    writeLast('category', payload.kind, payload.categoryId);
    writeLast('account', 'default', payload.accountId);
    markRecentTx(savedId);
    meta.bump(isEdit ? 'edit' : 'save');
    void meta.refresh();
    // 按钮与金币提示停留片刻（1.5s），让「✓ 已记下 / 已保存」看得清再收起弹层
    savedOk.value = true;
    await new Promise((resolve) => window.setTimeout(resolve, 1500));
    record.close();
  } catch (err) {
    toast(err instanceof Error ? err.message : '保存失败', 'error');
  } finally {
    submitting.value = false;
    savedOk.value = false;
  }
}

async function remove() {
  if (!editing.value || deleting.value) return;
  const tx = editing.value;
  const ok = await askConfirm({
    title: '删除这笔记录？',
    text: tx.isPublic
      ? '删除后，它也会立即从广场消失，相关的点赞与回应一并清除。'
      : '删除后无法恢复。',
    confirmText: '删除',
    danger: true,
  });
  if (!ok) return;
  deleting.value = true;
  try {
    await api.deleteTx(tx.id);
    const restorePublic = tx.isPublic && !tx.adminHidden;
    toast('已删除', 'success', 6500, {
      label: '撤销',
      run: () => {
        void (async () => {
          try {
            const r = await api.createTx({
              kind: tx.kind,
              amountCents: tx.amountCents,
              categoryId: tx.categoryId,
              accountId: tx.accountId,
              occurredOn: tx.occurredOn,
              note: tx.note,
              imageUrl: tx.imageUrl,
              isPublic: restorePublic,
              hideAmount: restorePublic && tx.hideAmount,
            });
            markRecentTx(r.transaction.id);
            toast('已恢复这笔记录', 'success');
            meta.bump();
            void meta.refresh();
          } catch (err) {
            toast(err instanceof Error ? err.message : '恢复失败', 'error');
          }
        })();
      },
    });
    record.close();
    meta.bump();
    void meta.refresh();
  } catch (err) {
    toast(err instanceof Error ? err.message : '删除失败', 'error');
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="record.open" class="overlay" @click.self="close">
        <section class="sheet tall record-sheet" role="dialog" aria-modal="true" aria-label="记一笔">
          <div class="handle"></div>
          <div class="sheet-head">
            <span style="width: 32px"></span>
            <div class="sheet-title">{{ isEdit ? '编辑记录' : '记一笔' }}</div>
            <button type="button" class="sheet-close" aria-label="关闭" @click="close">✕</button>
          </div>

          <div v-if="savedOk" class="save-coin-scene" aria-hidden="true">
            <span class="coin-halo"></span>
            <span class="coin-ring"></span>
            <span class="save-coin">
              <span class="coin-face coin-front">¥</span>
              <span class="coin-face coin-back">✓</span>
            </span>
            <i class="coin-spark s1"></i>
            <i class="coin-spark s2"></i>
            <i class="coin-spark s3"></i>
            <i class="coin-spark s4"></i>
            <i class="coin-spark s5"></i>
            <i class="coin-spark s6"></i>
            <span class="coin-caption">{{ isEdit ? '已保存' : '已记下' }}</span>
          </div>

          <div class="sheet-body">
            <!-- 收支类型 -->
            <div class="seg seg-block" role="tablist" aria-label="收支类型">
              <button type="button" :class="{ on: kind === 'expense' }" @click="kind = 'expense'">支出</button>
              <button type="button" :class="{ on: kind === 'income' }" @click="kind = 'income'">收入</button>
            </div>

            <!-- 金额 -->
            <div class="amount-box" :class="{ income: kind === 'income', invalid: amountError }">
              <span class="yen">¥</span>
              <input
                ref="amountEl"
                class="amount-input"
                :value="amountStr"
                inputmode="decimal"
                autocomplete="off"
                placeholder="0.00"
                aria-label="金额（元）"
                @input="onAmountInput"
              />
            </div>
            <div class="amount-hint" :class="amountPreview && !amountError ? kind : ''" aria-live="polite">
              <template v-if="amountError"><span class="amount-error" role="alert">{{ amountError }}</span></template>
              <template v-else-if="amountPreview">= {{ kind === 'income' ? '+' : '-' }}¥{{ amountPreview }}</template>
              <template v-else>输入金额，最多两位小数</template>
            </div>

            <!-- 分类 -->
            <div class="form-sec">
              <div class="form-label">分类</div>
              <div class="cat-grid" role="radiogroup" aria-label="选择分类">
                <button
                  v-for="c in categories"
                  :key="c.id"
                  type="button"
                  class="cat-item"
                  :class="{ on: categoryId === c.id }"
                  role="radio"
                  :aria-checked="categoryId === c.id"
                  @click="categoryId = c.id"
                >
                  <span class="cat-emoji">{{ c.icon || '📌' }}</span>
                  <span class="cat-name">{{ c.name }}</span>
                </button>
              </div>
              <div v-if="!categories.length" class="hint">还没有可用分类，先去「我的 → 分类管理」新建一个。</div>
            </div>

            <!-- 账户 -->
            <div class="form-sec">
              <div class="form-label">账户</div>
              <div class="chip-scroll">
                <button
                  v-for="a in accounts"
                  :key="a.id"
                  type="button"
                  class="pill"
                  :class="{ on: accountId === a.id }"
                  :title="a.archived ? '已归档账户（原记录保留）' : ''"
                  @click="accountId = a.id"
                >
                  {{ a.name }}
                </button>
                <RouterLink v-if="!accounts.length" to="/accounts" class="btn-link" @click="record.close()">
                  去添加账户
                </RouterLink>
              </div>
            </div>

            <!-- 日期与备注 -->
            <div class="form-sec">
              <div class="form-label">日期</div>
              <input v-model="occurredOn" type="date" class="input" :max="today" aria-label="记账日期" />
            </div>

            <div class="form-sec">
              <div class="form-label">备注 <span class="muted tiny" style="font-weight: 400">{{ [...note].length }}/100</span></div>
              <textarea
                v-model="note"
                class="textarea"
                rows="2"
                maxlength="100"
                placeholder="可留空，如：公司楼下的牛肉面"
              ></textarea>
            </div>

            <!-- 图片 -->
            <div class="form-sec">
              <div class="form-label">图片 <span class="muted tiny" style="font-weight: 400">可选 · 最大 20MB</span></div>
              <input
                ref="fileEl"
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                class="img-file"
                aria-label="选择图片"
                @change="onPickImage"
              />
              <div v-if="imageUrl" class="img-preview-wrap">
                <button type="button" class="img-preview-btn" title="查看大图" @click="imageUrl && openImageViewer(imageUrl)">
                  <CuteImage :src="thumbUrl(imageUrl, 320)" class="img-preview" alt="记账图片预览" loading="eager" size="lg" />
                </button>
                <div class="img-actions">
                  <button type="button" class="pill" :disabled="uploading" @click="fileEl?.click()">
                    {{ uploading ? '上传中…' : '更换' }}
                  </button>
                  <button type="button" class="pill danger-pill" :disabled="uploading" @click="removeImage">移除</button>
                </div>
              </div>
              <button v-else type="button" class="img-pick" :disabled="uploading" @click="fileEl?.click()">
                <span v-if="uploading" class="spinner sm"></span>
                <span v-else aria-hidden="true">🖼️</span>
                <span>{{ uploading ? '上传中…' : '添加图片' }}</span>
              </button>
            </div>

            <!-- 公开设置 -->
            <div class="public-card">
              <div class="public-row">
                <div class="grow">
                  <div class="public-title">公开到广场</div>
                  <div class="public-desc">公开后，所有人可在首页看到你的分类、备注和金额；随时可以取消公开。</div>
                </div>
                <button
                  type="button"
                  class="switch"
                  :class="{ on: isPublic }"
                  role="switch"
                  :aria-checked="isPublic"
                  aria-label="公开到广场"
                  @click="isPublic = !isPublic"
                ></button>
              </div>
              <div v-if="isPublic" class="public-row sub">
                <div class="grow">
                  <div class="public-title">隐藏金额</div>
                  <div class="public-desc">别人只会看到分类、备注和「金额已隐藏」，看不到具体数额。</div>
                </div>
                <button
                  type="button"
                  class="switch"
                  :class="{ on: hideAmount }"
                  role="switch"
                  :aria-checked="hideAmount"
                  aria-label="隐藏金额"
                  @click="hideAmount = !hideAmount"
                ></button>
              </div>
            </div>
          </div>

          <div class="sheet-foot">
            <div class="row" style="gap: 10px">
              <button v-if="isEdit" type="button" class="btn btn-ghost del-btn" :disabled="submitting || deleting" @click="remove">
                {{ deleting ? '删除中…' : '删除这笔' }}
              </button>
              <button
                type="button"
                class="btn btn-primary btn-lg grow"
                :class="{ saved: savedOk }"
                :disabled="submitting || deleting || uploading || savedOk"
                @click="save"
              >
                <template v-if="savedOk"><span class="saved-ico" aria-hidden="true">✓</span> {{ isEdit ? '已保存' : '已记下' }}</template>
                <template v-else>
                  <span v-if="submitting" class="spinner sm" style="border-top-color: #fff"></span>
                  {{ submitting ? '保存中…' : isEdit ? '保存修改' : '保存' }}
                </template>
              </button>
            </div>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.record-sheet {
  position: relative;
}
.record-sheet .sheet-body {
  padding-top: 2px;
}
/* 保存成功：3D 金币翻转（¥ 金币旋转落地为 ✓） */
.save-coin-scene {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  pointer-events: none;
  perspective: 820px;
  background: radial-gradient(circle at 50% 48%, rgba(255, 255, 255, 0.94) 0%, rgba(255, 255, 255, 0.74) 22%, rgba(255, 255, 255, 0) 54%);
  animation: coin-scene-in 0.14s ease both;
}
@keyframes coin-scene-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
.save-coin {
  position: relative;
  width: 84px;
  height: 84px;
  transform-style: preserve-3d;
  animation: coin-flip 0.82s cubic-bezier(0.22, 0.8, 0.3, 1) both;
}
@keyframes coin-flip {
  0% {
    opacity: 0;
    transform: translateY(28px) scale(0.42) rotateY(-180deg);
  }
  28% {
    opacity: 1;
  }
  62% {
    transform: translateY(-8px) scale(1.08) rotateY(240deg);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1) rotateY(540deg);
  }
}
.coin-caption {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(50% + 58px);
  text-align: center;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--expense);
  animation: coin-caption-in 0.34s cubic-bezier(0.22, 1.2, 0.36, 1) 0.46s both;
}
@keyframes coin-caption-in {
  from {
    opacity: 0;
    transform: translateY(6px) scale(0.94);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
.coin-face {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  border-radius: 50%;
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
  font-weight: 800;
  font-size: 34px;
  color: #fff;
  text-shadow: 0 2px 4px rgba(120, 70, 0, 0.28);
}
.coin-front {
  background: radial-gradient(circle at 35% 28%, #ffe89a, #ffc53d 55%, #e8951a);
  box-shadow: inset 0 0 0 4px rgba(255, 255, 255, 0.45), inset 0 -8px 14px rgba(160, 90, 0, 0.22),
    0 10px 22px rgba(245, 166, 35, 0.4);
}
.coin-back {
  transform: rotateY(180deg);
  font-size: 38px;
  background: radial-gradient(circle at 35% 28%, #5fe0ad, #0e9f6e 58%, #0a7c55);
  box-shadow: inset 0 0 0 4px rgba(255, 255, 255, 0.45), inset 0 -8px 14px rgba(0, 70, 40, 0.22),
    0 10px 22px rgba(14, 159, 110, 0.36);
  animation: coin-settle 0.9s ease-in-out 0.82s both;
}
@keyframes coin-settle {
  0%,
  100% {
    transform: rotateY(180deg) scale(1);
  }
  45% {
    transform: rotateY(180deg) scale(1.1);
    box-shadow: inset 0 0 0 4px rgba(255, 255, 255, 0.6), inset 0 -8px 14px rgba(0, 70, 40, 0.22),
      0 10px 30px rgba(14, 159, 110, 0.55);
  }
}
.coin-halo {
  position: absolute;
  width: 122px;
  height: 122px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(14, 159, 110, 0.26), rgba(255, 197, 61, 0.14) 55%, transparent 70%);
  animation: coin-halo 0.86s ease-out both;
}
@keyframes coin-halo {
  from {
    opacity: 0;
    transform: scale(0.4);
  }
  40% {
    opacity: 1;
  }
  to {
    opacity: 0;
    transform: scale(1.5);
  }
}
.coin-ring {
  position: absolute;
  width: 160px;
  height: 160px;
  border-radius: 50%;
  border: 2px solid rgba(14, 159, 110, 0.35);
  animation: coin-ring 0.8s ease-out 0.12s both;
}
@keyframes coin-ring {
  from {
    opacity: 0.85;
    transform: scale(0.3);
  }
  to {
    opacity: 0;
    transform: scale(1.15);
  }
}
.coin-spark {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 6px;
  height: 6px;
  margin: -3px 0 0 -3px;
  border-radius: 50%;
  background: #ffc53d;
  opacity: 0;
  animation: coin-spark 0.72s ease-out 0.08s both;
}
.coin-spark.s1 {
  --a: -150deg;
}
.coin-spark.s2 {
  --a: -90deg;
  background: #0e9f6e;
}
.coin-spark.s3 {
  --a: -30deg;
}
.coin-spark.s4 {
  --a: 30deg;
  background: #0e9f6e;
}
.coin-spark.s5 {
  --a: 90deg;
}
.coin-spark.s6 {
  --a: 150deg;
  background: #0e9f6e;
}
@keyframes coin-spark {
  0% {
    opacity: 0;
    transform: rotate(var(--a)) translateY(-10px) scale(0.4);
  }
  35% {
    opacity: 1;
  }
  100% {
    opacity: 0;
    transform: rotate(var(--a)) translateY(-68px) scale(1);
  }
}
.amount-box {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 6px;
  padding: 18px 0 4px;
}
.amount-box .yen {
  font-size: 24px;
  font-weight: 600;
  color: var(--ink-3);
}
.amount-input {
  width: min(260px, 72vw);
  border: none;
  outline: none;
  background: transparent;
  font-size: 44px;
  font-weight: 600;
  letter-spacing: 0.5px;
  text-align: center;
  font-variant-numeric: tabular-nums;
  color: var(--expense);
  line-height: 1.2;
  border-bottom: 1.5px solid var(--line-2);
  padding: 0 4px 6px;
}
.amount-box.income .amount-input {
  color: var(--income);
}
.amount-input:focus {
  border-bottom-color: var(--expense);
}
.amount-box.invalid .amount-input {
  border-bottom-color: var(--danger);
}
.amount-box.invalid .amount-input:focus {
  border-bottom-color: var(--danger);
}
.amount-box.income .amount-input:focus {
  border-bottom-color: var(--income);
}
.amount-input::placeholder {
  color: #d5d5dd;
}
.amount-hint {
  text-align: center;
  font-size: 12px;
  color: var(--ink-3);
  min-height: 20px;
  margin-bottom: 8px;
  font-variant-numeric: tabular-nums;
}
.amount-hint.expense {
  color: var(--expense);
  font-weight: 600;
}
.amount-hint.income {
  color: var(--income);
  font-weight: 600;
}
.amount-error {
  color: var(--danger);
  font-weight: 600;
  animation: err-shake 0.28s ease;
  display: inline-block;
}
@keyframes err-shake {
  0%,
  100% {
    transform: translateX(0);
  }
  25% {
    transform: translateX(-4px);
  }
  55% {
    transform: translateX(4px);
  }
  80% {
    transform: translateX(-2px);
  }
}
.img-file {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.img-pick {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  height: 68px;
  border-radius: 14px;
  border: 1.5px dashed var(--line-2);
  background: var(--bg-2);
  color: var(--ink-2);
  font-size: 13px;
  font-weight: 600;
  transition: border-color 0.12s ease, background 0.12s ease, color 0.12s ease;
}
.img-pick:hover:not(:disabled) {
  border-color: var(--brand);
  color: var(--brand-dark);
  background: var(--brand-soft);
}
.img-pick:disabled {
  opacity: 0.7;
  cursor: default;
}
.img-preview-wrap {
  display: flex;
  align-items: flex-end;
  gap: 10px;
}
.img-preview-btn {
  padding: 0;
  border: none;
  background: none;
  cursor: zoom-in;
  flex: none;
  border-radius: 12px;
  transition: transform 0.14s ease;
}
.img-preview-btn:active {
  transform: scale(0.96);
}
.img-preview {
  width: 108px;
  height: 108px;
  border-radius: 12px;
  object-fit: cover;
  border: 1px solid var(--line);
  background: var(--bg-3);
  display: block;
}
.img-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.danger-pill {
  color: var(--danger);
}
.form-sec {
  margin-top: 14px;
}
.form-label {
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink-2);
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 6px;
}
.cat-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}
@media (min-width: 641px) {
  .cat-grid {
    grid-template-columns: repeat(6, 1fr);
  }
}
.cat-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 8px 2px 6px;
  border-radius: 12px;
  border: 1.5px solid transparent;
  transition: background 0.12s ease, border-color 0.12s ease, transform 0.1s ease;
}
.cat-item:active {
  transform: scale(0.93);
}
.cat-item.on .cat-emoji {
  animation: cat-pop 0.3s cubic-bezier(0.22, 1.5, 0.36, 1);
}
@keyframes cat-pop {
  0% {
    transform: scale(1);
  }
  45% {
    transform: scale(1.22) rotate(-4deg);
  }
  100% {
    transform: scale(1);
  }
}
.cat-item:hover {
  background: var(--bg-3);
}
.cat-item.on {
  background: var(--brand-soft);
  border-color: var(--brand);
}
.cat-emoji {
  font-size: 23px;
  line-height: 1.15;
}
.cat-name {
  font-size: 11.5px;
  color: var(--ink-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
.cat-item.on .cat-name {
  color: var(--brand-dark);
  font-weight: 600;
}
.chip-scroll {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 2px;
  scrollbar-width: none;
}
.chip-scroll::-webkit-scrollbar {
  display: none;
}
.public-card {
  margin-top: 16px;
  border: 1px dashed var(--line-2);
  border-radius: 14px;
  padding: 4px 14px;
  background: var(--bg-2);
}
.public-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
}
.public-row.sub {
  border-top: 1px dashed var(--line-2);
}
.public-title {
  font-size: 14px;
  font-weight: 600;
}
.public-desc {
  font-size: 12px;
  color: var(--ink-3);
  line-height: 1.55;
  margin-top: 2px;
}
.del-btn {
  color: var(--danger);
  padding: 0 12px;
  flex: none;
}
.btn-primary.saved {
  background: var(--expense);
  border-color: var(--expense);
  box-shadow: 0 6px 16px rgba(14, 159, 110, 0.28);
  animation: saved-bounce 0.42s cubic-bezier(0.22, 1.5, 0.36, 1);
}
.btn-primary.saved:disabled {
  opacity: 1;
}
.saved-ico {
  display: inline-block;
  font-weight: 800;
}
@keyframes saved-bounce {
  0% {
    transform: scale(0.94);
  }
  55% {
    transform: scale(1.04);
  }
  100% {
    transform: scale(1);
  }
}
</style>
