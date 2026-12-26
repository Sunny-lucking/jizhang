<script setup lang="ts">
import { computed, ref } from 'vue';
import { useAuthStore } from '@peigexing/auth-kit/vue';
import { api } from '@/api/client';
import { useMetaStore } from '@/stores/meta';
import { toast } from '@/stores/toast';
import { askConfirm } from '@/stores/confirm';
import type { Category, Kind } from '@/types';

const meta = useMetaStore();
const auth = useAuthStore();

/** 约 40 个常用图标，供分类选择 */
const ICONS = [
  '🍜', '🍚', '🍔', '🍰', '☕', '🧋', '🍎', '🛒',
  '🚌', '🚇', '🚕', '⛽', '🏠', '💡', '📱', '🌐',
  '👕', '💄', '🎬', '🎮', '📚', '🏥', '💊', '📦',
  '🎁', '🐶', '🧾', '💰', '💵', '🧸', '💼', '📈',
  '🍀', '🧧', '💳', '🏦', '✈️', '🏨', '🎓', '📌',
];

const kind = ref<Kind>('expense');

const formOpen = ref(false);
const editingId = ref<number | null>(null);
const name = ref('');
const icon = ref('📌');
const archived = ref(false);
const saving = ref(false);
const deleting = ref(false);
const reordering = ref(false);
const formErr = ref('');

const activeList = computed(() =>
  meta.categories
    .filter((c) => c.kind === kind.value && !c.archived)
    .sort((a, b) => a.sort - b.sort || a.id - b.id),
);
const archivedList = computed(() =>
  meta.categories
    .filter((c) => c.kind === kind.value && c.archived)
    .sort((a, b) => a.sort - b.sort || a.id - b.id),
);

const editing = computed<Category | null>(() => {
  if (editingId.value == null) return null;
  return meta.categories.find((c) => c.id === editingId.value) || null;
});

function openAdd() {
  if (!auth.user) {
    auth.openLogin();
    return;
  }
  editingId.value = null;
  name.value = '';
  icon.value = '📌';
  archived.value = false;
  formErr.value = '';
  formOpen.value = true;
}

function openEdit(c: Category) {
  editingId.value = c.id;
  name.value = c.name;
  icon.value = c.icon || '📌';
  archived.value = c.archived;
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
  if ([...n].length < 1 || [...n].length > 12) {
    formErr.value = '分类名需为 1–12 个字';
    return;
  }
  saving.value = true;
  formErr.value = '';
  try {
    if (editingId.value != null) {
      await api.updateCategory(editingId.value, { name: n, icon: icon.value, archived: archived.value });
      toast('分类已保存', 'success');
    } else {
      await api.createCategory({ kind: kind.value, name: n, icon: icon.value });
      toast('分类已添加', 'success');
    }
    await meta.refresh();
    meta.bump();
    formOpen.value = false;
  } catch (err) {
    formErr.value = err instanceof Error ? err.message : '保存失败';
  } finally {
    saving.value = false;
  }
}

async function remove() {
  if (editingId.value == null || deleting.value) return;
  const c = editing.value;
  if (!c) return;
  const ok = await askConfirm({
    title: `删除分类「${c.name}」？`,
    text: '只有没有流水的分类才能删除；有流水的分类请改为「归档」，历史记录仍会保留。',
    confirmText: '删除',
    danger: true,
  });
  if (!ok) return;
  deleting.value = true;
  formErr.value = '';
  try {
    await api.deleteCategory(c.id);
    toast('分类已删除', 'success');
    await meta.refresh();
    meta.bump();
    formOpen.value = false;
  } catch (err) {
    formErr.value = err instanceof Error ? err.message : '删除失败';
  } finally {
    deleting.value = false;
  }
}

/** 上移 / 下移：重排当前类型全部未归档分类的 sort，再提交完整 id 顺序 */
async function move(c: Category, dir: -1 | 1) {
  if (reordering.value) return;
  const list = [...activeList.value];
  const i = list.findIndex((x) => x.id === c.id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  const ids = [...list.map((x) => x.id), ...archivedList.value.map((x) => x.id)];
  reordering.value = true;
  try {
    await api.reorderCategories(kind.value, ids);
    await meta.refresh();
    meta.bump();
  } catch (err) {
    toast(err instanceof Error ? err.message : '排序失败', 'error');
  } finally {
    reordering.value = false;
  }
}
</script>

<template>
  <div class="page">
    <RouterLink to="/me" class="back-link">‹ 我的</RouterLink>
    <div class="page-head">
      <div>
        <h1 class="page-title">分类管理</h1>
        <div class="page-sub">分类名最多 12 个字；有流水的分类只能归档</div>
      </div>
      <button type="button" class="btn btn-primary btn-sm" @click="openAdd">＋ 新增分类</button>
    </div>

    <div class="seg seg-block" role="tablist" aria-label="收支类型">
      <button type="button" role="tab" :aria-selected="kind === 'expense'" :class="{ on: kind === 'expense' }" @click="kind = 'expense'">
        支出分类
      </button>
      <button type="button" role="tab" :aria-selected="kind === 'income'" :class="{ on: kind === 'income' }" @click="kind = 'income'">
        收入分类
      </button>
    </div>

    <!-- 游客不请求接口，只展示登录引导；点新增分类时再提醒登录 -->
    <div v-if="!auth.user" class="card empty guest-card" style="margin-top: 12px">
      <div class="empty-emoji" aria-hidden="true">🏷️</div>
      <h3>登录后管理分类</h3>
      <p>登录后可以自定义收支分类、调整顺序，让每一笔账更好归类。</p>
      <button type="button" class="btn btn-primary" @click="auth.openLogin()">登录 / 注册</button>
    </div>

    <div v-else-if="!meta.loaded" class="card" style="margin-top: 12px; padding: 18px">
      <div class="skeleton" style="height: 220px"></div>
    </div>

    <template v-else>
      <div v-if="activeList.length" class="card cat-list" style="margin-top: 12px">
        <div v-for="(c, idx) in activeList" :key="c.id" class="cat-row">
          <button type="button" class="cat-main" @click="openEdit(c)">
            <span class="cat-icon" aria-hidden="true">{{ c.icon || '📌' }}</span>
            <span class="grow cat-name ell" style="text-align: left">{{ c.name }}</span>
          </button>
          <div class="order-btns">
            <button
              type="button"
              class="order-btn"
              :disabled="idx === 0 || reordering"
              :aria-label="`上移 ${c.name}`"
              title="上移"
              @click="move(c, -1)"
            >
              ▲
            </button>
            <button
              type="button"
              class="order-btn"
              :disabled="idx === activeList.length - 1 || reordering"
              :aria-label="`下移 ${c.name}`"
              title="下移"
              @click="move(c, 1)"
            >
              ▼
            </button>
          </div>
        </div>
      </div>

      <div v-else class="card empty" style="margin-top: 12px">
        <div class="empty-emoji" aria-hidden="true">🏷️</div>
        <h3>还没有{{ kind === 'expense' ? '支出' : '收入' }}分类</h3>
        <p>新建一个分类，记账时就能更快归类。</p>
        <button type="button" class="btn btn-primary" @click="openAdd">新增分类</button>
      </div>

      <template v-if="archivedList.length">
        <div class="section-title"><span>已归档（{{ archivedList.length }}）</span></div>
        <div class="card cat-list archived">
          <button v-for="c in archivedList" :key="c.id" type="button" class="cat-main" @click="openEdit(c)">
            <span class="cat-icon" style="filter: grayscale(1) opacity(0.65)" aria-hidden="true">{{ c.icon || '📌' }}</span>
            <span class="grow cat-name ell" style="text-align: left">{{ c.name }}</span>
            <span class="tag tag-muted">已归档</span>
          </button>
        </div>
      </template>

      <p class="hint" style="margin-top: 10px">归档后记账时不再出现，但历史记录和相关预算仍可查看；用上下箭头调整记账面板里的分类顺序。</p>
    </template>

    <!-- 新增 / 编辑分类 -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="formOpen" class="overlay" @click.self="formOpen = false">
          <section class="sheet" role="dialog" aria-modal="true" :aria-label="editingId != null ? '编辑分类' : '新增分类'">
            <div class="handle"></div>
            <div class="sheet-head">
              <span style="width: 32px"></span>
              <div class="sheet-title">{{ editingId != null ? '编辑分类' : `新增${kind === 'expense' ? '支出' : '收入'}分类` }}</div>
              <button type="button" class="sheet-close" aria-label="关闭" @click="formOpen = false">✕</button>
            </div>
            <div class="sheet-body">
              <div class="field">
                <label class="field-label" for="cat-name">分类名称</label>
                <input id="cat-name" v-model="name" class="input" maxlength="12" :placeholder="kind === 'expense' ? '如：早餐、通勤、房租' : '如：工资、奖金'" />
              </div>

              <div class="field" style="margin-top: 14px">
                <span class="field-label">图标</span>
                <div class="icon-grid" role="radiogroup" aria-label="选择图标">
                  <button
                    v-for="(ic, i) in ICONS"
                    :key="`${ic}-${i}`"
                    type="button"
                    class="icon-pick"
                    :class="{ on: icon === ic }"
                    role="radio"
                    :aria-checked="icon === ic"
                    :aria-label="`图标 ${ic}`"
                    @click="icon = ic"
                  >
                    {{ ic }}
                  </button>
                </div>
                <span class="hint">当前选择：{{ icon }}</span>
              </div>

              <div v-if="editingId != null" class="row between" style="margin-top: 16px; padding: 12px 0; border-top: 1px solid var(--line)">
                <div>
                  <div style="font-size: 14px; font-weight: 600">归档分类</div>
                  <div class="muted tiny">归档后记账面板不再显示，历史流水与预算保留</div>
                </div>
                <button
                  type="button"
                  class="switch"
                  :class="{ on: archived }"
                  role="switch"
                  :aria-checked="archived"
                  aria-label="归档分类"
                  @click="archived = !archived"
                ></button>
              </div>

              <div v-if="formErr" class="err-box" role="alert">{{ formErr }}</div>
            </div>
            <div class="sheet-foot">
              <div class="row" style="gap: 10px">
                <button v-if="editingId != null" type="button" class="btn btn-ghost del-btn" :disabled="saving || deleting" @click="remove">
                  {{ deleting ? '删除中…' : '删除分类' }}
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
.cat-list {
  padding: 2px 8px;
}
.cat-list.archived {
  padding: 2px 8px;
}
.cat-row {
  display: flex;
  align-items: center;
  gap: 4px;
  border-bottom: 1px solid var(--line);
}
.cat-row:last-child {
  border-bottom: none;
}
.cat-main {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1 1 auto;
  min-width: 0;
  padding: 9px 6px;
  border-radius: 8px;
}
.cat-main:hover {
  background: var(--bg-2);
}
.cat-row .cat-main {
  border-bottom: none;
}
.cat-list > .cat-main {
  width: 100%;
  border-bottom: 1px solid var(--line);
}
.cat-list > .cat-main:last-child {
  border-bottom: none;
}
.cat-icon {
  width: 40px;
  height: 40px;
  font-size: 20px;
}
.cat-name {
  font-size: 14.5px;
  font-weight: 600;
}
.order-btns {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex: none;
}
.order-btn {
  width: 28px;
  height: 22px;
  border-radius: 7px;
  font-size: 9px;
  color: var(--ink-3);
  display: grid;
  place-items: center;
}
.order-btn:hover:not(:disabled) {
  background: var(--bg-3);
  color: var(--ink);
}
.order-btn:disabled {
  opacity: 0.25;
}
.icon-grid {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 4px;
  max-height: 196px;
  overflow-y: auto;
  padding: 2px;
}
.icon-pick {
  height: 36px;
  border-radius: 10px;
  font-size: 20px;
  display: grid;
  place-items: center;
  border: 1.5px solid transparent;
}
.icon-pick:hover {
  background: var(--bg-3);
}
.icon-pick.on {
  background: var(--brand-soft);
  border-color: var(--brand);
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
