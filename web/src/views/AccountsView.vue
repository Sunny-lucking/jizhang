<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAuthStore } from '@peigexing/auth-kit/vue';
import { api } from '@/api/client';
import { useMetaStore } from '@/stores/meta';
import { toast } from '@/stores/toast';
import { askConfirm } from '@/stores/confirm';
import { centsToYuanInput, formatYuan } from '@/lib/money';
import type { Account, AccountType } from '@/types';

const meta = useMetaStore();
const auth = useAuthStore();

const TYPES: { value: AccountType; label: string; icon: string }[] = [
  { value: 'cash', label: '现金', icon: '💵' },
  { value: 'bank', label: '银行卡', icon: '🏦' },
  { value: 'ewallet', label: '电子钱包', icon: '📱' },
  { value: 'credit', label: '信用卡', icon: '💳' },
  { value: 'other', label: '其他', icon: '🪙' },
];

function typeMeta(t: string) {
  return TYPES.find((x) => x.value === t) || TYPES[4];
}

const showArchived = ref(false);
const formOpen = ref(false);
const editingId = ref<number | null>(null);
const name = ref('');
const type = ref<AccountType>('cash');
const initialStr = ref('');
const archived = ref(false);
const saving = ref(false);
const deleting = ref(false);
const formErr = ref('');

const editing = computed<Account | null>(() => (editingId.value != null ? meta.accountById(editingId.value) || null : null));

const activeAccounts = computed(() => meta.activeAccounts);
const archivedAccounts = computed(() => meta.archivedAccounts);

/** 初始余额可为负：空串按 0 处理 */
function signedYuanToCents(input: string): number | null {
  const s = input.trim();
  if (!s) return 0;
  if (!/^-?\d{1,7}(\.\d{1,2})?$/.test(s)) return null;
  const neg = s.startsWith('-');
  const abs = neg ? s.slice(1) : s;
  const [i, f = ''] = abs.split('.');
  const cents = Number(i) * 100 + Number((f + '00').slice(0, 2));
  if (cents > 999999999) return null;
  return neg ? -cents : cents;
}

function openAdd() {
  if (!auth.user) {
    auth.openLogin();
    return;
  }
  editingId.value = null;
  name.value = '';
  type.value = 'cash';
  initialStr.value = '';
  archived.value = false;
  formErr.value = '';
  formOpen.value = true;
}

function openEdit(a: Account) {
  editingId.value = a.id;
  name.value = a.name;
  type.value = a.type;
  initialStr.value = centsToYuanInput(a.initialBalanceCents);
  archived.value = a.archived;
  formErr.value = '';
  formOpen.value = true;
}

async function save() {
  if (saving.value) return;
  if (!auth.user) {
    formOpen.value = false;
    auth.openLogin();
    return;
  }
  const n = name.value.trim();
  if ([...n].length < 1 || [...n].length > 20) {
    formErr.value = '账户名需为 1–20 个字';
    return;
  }
  const cents = signedYuanToCents(initialStr.value);
  if (cents == null) {
    formErr.value = '初始余额格式不正确（最多两位小数，可为负数）';
    return;
  }
  saving.value = true;
  formErr.value = '';
  try {
    if (editingId.value != null) {
      await api.updateAccount(editingId.value, { name: n, type: type.value, initialBalanceCents: cents, archived: archived.value });
      toast('账户已保存', 'success');
    } else {
      await api.createAccount({ name: n, type: type.value, initialBalanceCents: cents });
      toast('账户已添加', 'success');
    }
    await meta.refresh();
    if (editing.value) meta.bump();
    formOpen.value = false;
  } catch (err) {
    formErr.value = err instanceof Error ? err.message : '保存失败';
  } finally {
    saving.value = false;
  }
}

async function remove() {
  if (editingId.value == null || deleting.value) return;
  const a = editing.value;
  if (!a) return;
  const ok = await askConfirm({
    title: `删除账户「${a.name}」？`,
    text: '只有没有流水的账户才能删除；有流水的账户可以改为「归档」保留历史。',
    confirmText: '删除',
    danger: true,
  });
  if (!ok) return;
  deleting.value = true;
  try {
    await api.deleteAccount(a.id);
    toast('账户已删除', 'success');
    await meta.refresh();
    meta.bump();
    formOpen.value = false;
  } catch (err) {
    formErr.value = err instanceof Error ? err.message : '删除失败';
  } finally {
    deleting.value = false;
  }
}
</script>

<template>
  <div class="page">
    <RouterLink to="/me" class="back-link">‹ 我的</RouterLink>
    <div class="page-head">
      <div>
        <h1 class="page-title">账户管理</h1>
        <div class="page-sub">余额 = 初始余额 + 收入 − 支出，实时计算</div>
      </div>
      <button type="button" class="btn btn-primary btn-sm" @click="openAdd">＋ 新增账户</button>
    </div>

    <!-- 游客不请求接口，只展示登录引导；点新增账户时再提醒登录 -->
    <div v-if="!auth.user" class="card empty guest-card">
      <div class="empty-emoji" aria-hidden="true">💳</div>
      <h3>登录后管理账户</h3>
      <p>登录后可以添加现金、银行卡等账户，并查看每个账户的实时余额。</p>
      <button type="button" class="btn btn-primary" @click="auth.openLogin()">登录 / 注册</button>
    </div>

    <div v-else-if="!meta.loaded" class="card" style="padding: 18px"><div class="skeleton" style="height: 60px"></div></div>

    <template v-else>
      <div class="card asset-row">
        <span class="muted tiny">总资产（未归档账户）</span>
        <strong class="num" :class="{ 'danger-text': meta.totalAssetsCents < 0 }">{{ meta.totalAssetsCents < 0 ? '-' : '' }}¥{{ formatYuan(meta.totalAssetsCents) }}</strong>
      </div>

      <div v-if="!activeAccounts.length && !archivedAccounts.length" class="card empty" style="margin-top: 12px">
        <div class="empty-emoji" aria-hidden="true">💳</div>
        <h3>还没有账户</h3>
        <p>添加一个现金或银行卡账户，记账时就能知道钱从哪来、到哪去。</p>
        <button type="button" class="btn btn-primary" @click="openAdd">新增账户</button>
      </div>

      <div v-if="activeAccounts.length" class="card acc-list" style="margin-top: 12px">
        <button v-for="a in activeAccounts" :key="a.id" type="button" class="acc-row" @click="openEdit(a)">
          <span class="acc-ico" aria-hidden="true">{{ typeMeta(a.type).icon }}</span>
          <span class="grow" style="min-width: 0; text-align: left">
            <span class="acc-name ell" style="display: block">{{ a.name }}</span>
            <span class="muted tiny">{{ typeMeta(a.type).label }}</span>
          </span>
          <span class="acc-bal num" :class="{ 'danger-text': a.balanceCents < 0 }">{{ a.balanceCents < 0 ? '-' : '' }}¥{{ formatYuan(a.balanceCents) }}</span>
        </button>
      </div>

      <template v-if="archivedAccounts.length">
        <button type="button" class="archived-toggle" :aria-expanded="showArchived" @click="showArchived = !showArchived">
          已归档（{{ archivedAccounts.length }}） <span aria-hidden="true">{{ showArchived ? '▴' : '▾' }}</span>
        </button>
        <div v-show="showArchived" class="card acc-list archived">
          <button v-for="a in archivedAccounts" :key="a.id" type="button" class="acc-row" @click="openEdit(a)">
            <span class="acc-ico" style="filter: grayscale(1) opacity(0.65)" aria-hidden="true">{{ typeMeta(a.type).icon }}</span>
            <span class="grow" style="min-width: 0; text-align: left">
              <span class="acc-name ell" style="display: block">{{ a.name }}</span>
              <span class="muted tiny">{{ typeMeta(a.type).label }} · 已归档</span>
            </span>
            <span class="acc-bal num muted">{{ a.balanceCents < 0 ? '-' : '' }}¥{{ formatYuan(a.balanceCents) }}</span>
          </button>
        </div>
      </template>

      <p class="hint" style="margin-top: 10px">有流水的账户只能归档不能删除；归档后历史记录照常显示，但记账时不能再选它。</p>
    </template>

    <!-- 新增 / 编辑账户 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="formOpen" class="overlay" @click.self="formOpen = false">
          <section class="sheet" role="dialog" aria-modal="true" :aria-label="editingId != null ? '编辑账户' : '新增账户'">
            <div class="handle"></div>
            <div class="sheet-head">
              <span style="width: 32px"></span>
              <div class="sheet-title">{{ editingId != null ? '编辑账户' : '新增账户' }}</div>
              <button type="button" class="sheet-close" aria-label="关闭" @click="formOpen = false">✕</button>
            </div>
            <div class="sheet-body">
              <div class="field">
                <label class="field-label" for="acc-name">账户名称</label>
                <input id="acc-name" v-model="name" class="input" maxlength="20" placeholder="如：招商银行、支付宝、现金" />
              </div>
              <div class="field" style="margin-top: 14px">
                <span class="field-label">类型</span>
                <div class="chips">
                  <button
                    v-for="t in TYPES"
                    :key="t.value"
                    type="button"
                    class="pill"
                    :class="{ on: type === t.value }"
                    @click="type = t.value"
                  >
                    {{ t.icon }} {{ t.label }}
                  </button>
                </div>
              </div>
              <div class="field" style="margin-top: 14px">
                <label class="field-label" for="acc-init">初始余额（元，可为负数，如信用卡欠款）</label>
                <input id="acc-init" v-model="initialStr" class="input" inputmode="decimal" placeholder="0.00" />
                <span class="hint">当前余额会在记账过程中自动变化；修改初始余额相当于校正起始金额。</span>
              </div>

              <div v-if="editingId != null" class="row between" style="margin-top: 16px; padding: 12px 0; border-top: 1px solid var(--line)">
                <div>
                  <div style="font-size: 14px; font-weight: 600">归档账户</div>
                  <div class="muted tiny">归档后不出现在记账的账户列表里，历史流水与余额保留</div>
                </div>
                <button type="button" class="switch" :class="{ on: archived }" role="switch" :aria-checked="archived" aria-label="归档账户" @click="archived = !archived"></button>
              </div>

              <div v-if="formErr" class="err-box" role="alert">{{ formErr }}</div>
            </div>
            <div class="sheet-foot">
              <div class="row" style="gap: 10px">
                <button v-if="editingId != null" type="button" class="btn btn-ghost del-btn" :disabled="saving || deleting" @click="remove">
                  {{ deleting ? '删除中…' : '删除账户' }}
                </button>
                <button type="button" class="btn btn-primary btn-lg grow" :disabled="saving || deleting" @click="save">
                  {{ saving ? '保存中…' : '保存' }}
                </button>
              </div>
            </div>
          </section>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style scoped>
.back-link {
  display: inline-block;
  font-size: 13px;
  color: var(--ink-3);
  margin-bottom: 8px;
  padding: 2px 0;
}
.asset-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  padding: 12px 16px;
}
.asset-row strong {
  font-size: 18px;
}
.acc-list {
  padding: 2px 8px;
}
.acc-row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 11px 6px;
  border-bottom: 1px solid var(--line);
  border-radius: 8px;
}
.acc-row:last-child {
  border-bottom: none;
}
.acc-row:hover {
  background: var(--bg-2);
}
.acc-ico {
  width: 38px;
  height: 38px;
  border-radius: 12px;
  background: var(--bg-3);
  display: grid;
  place-items: center;
  font-size: 19px;
  flex: none;
}
.acc-name {
  font-size: 14.5px;
  font-weight: 600;
}
.acc-bal {
  font-size: 15px;
  font-weight: 700;
  white-space: nowrap;
  flex: none;
}
.archived-toggle {
  display: block;
  width: 100%;
  text-align: center;
  font-size: 12.5px;
  color: var(--ink-3);
  padding: 14px 0 8px;
}
.archived-toggle:hover {
  color: var(--ink);
}
.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.err-box {
  margin-top: 12px;
  padding: 8px 10px;
  border-radius: 10px;
  background: var(--danger-soft);
  color: var(--danger);
  font-size: 13px;
}
.del-btn {
  color: var(--danger);
  padding: 0 12px;
  flex: none;
}
</style>
