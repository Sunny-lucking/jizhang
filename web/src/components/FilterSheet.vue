<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useMetaStore } from '@/stores/meta';
import { toast } from '@/stores/toast';
import { todayYmd } from '@/lib/date';
import { yuanInputToCents, centsToYuanInput } from '@/lib/money';
import type { Kind, LedgerFilters } from '@/types';

const props = defineProps<{ open: boolean; value: LedgerFilters }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'apply', v: LedgerFilters): void }>();

const meta = useMetaStore();
const today = todayYmd();

const kind = ref<Kind | 'all'>('all');
const categoryIds = ref<number[]>([]);
const accountId = ref<number | null>(null);
const minStr = ref('');
const maxStr = ref('');
const from = ref('');
const to = ref('');

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    kind.value = props.value.kind;
    categoryIds.value = [...props.value.categoryIds];
    accountId.value = props.value.accountId;
    minStr.value = props.value.minCents != null ? centsToYuanInput(props.value.minCents) : '';
    maxStr.value = props.value.maxCents != null ? centsToYuanInput(props.value.maxCents) : '';
    from.value = props.value.from;
    to.value = props.value.to;
  },
);

const visibleCategories = computed(() => {
  const list = meta.categories
    .filter((c) => !c.archived && (kind.value === 'all' || c.kind === kind.value))
    .sort((a, b) => a.kind.localeCompare(b.kind) || a.sort - b.sort || a.id - b.id);
  return list;
});

function toggleCategory(id: number) {
  categoryIds.value = categoryIds.value.includes(id) ? categoryIds.value.filter((x) => x !== id) : [...categoryIds.value, id];
}

function reset() {
  kind.value = 'all';
  categoryIds.value = [];
  accountId.value = null;
  minStr.value = '';
  maxStr.value = '';
  from.value = '';
  to.value = '';
}

function apply() {
  const minCents = minStr.value.trim() ? yuanInputToCents(minStr.value) : null;
  const maxCents = maxStr.value.trim() ? yuanInputToCents(maxStr.value) : null;
  if (minStr.value.trim() && minCents == null) {
    toast('最小金额格式不正确（最多两位小数）', 'error');
    return;
  }
  if (maxStr.value.trim() && maxCents == null) {
    toast('最大金额格式不正确（最多两位小数）', 'error');
    return;
  }
  if (minCents != null && maxCents != null && minCents > maxCents) {
    toast('最小金额不能大于最大金额', 'error');
    return;
  }
  if (from.value && to.value && from.value > to.value) {
    toast('开始日期不能晚于结束日期', 'error');
    return;
  }
  if ((from.value && from.value > today) || (to.value && to.value > today)) {
    toast('日期范围不能晚于今天', 'error');
    return;
  }
  emit('apply', {
    kind: kind.value,
    categoryIds: [...categoryIds.value],
    accountId: accountId.value,
    minCents,
    maxCents,
    from: from.value,
    to: to.value,
  });
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="open" class="overlay" @click.self="emit('close')">
        <section class="sheet tall" role="dialog" aria-modal="true" aria-label="筛选明细">
          <div class="handle"></div>
          <div class="sheet-head">
            <button type="button" class="sheet-close" aria-label="关闭" @click="emit('close')">✕</button>
            <div class="sheet-title">筛选</div>
            <span style="width: 32px"></span>
          </div>
          <div class="sheet-body">
            <div class="form-label">类型</div>
            <div class="seg seg-block">
              <button type="button" :class="{ on: kind === 'all' }" @click="kind = 'all'">全部</button>
              <button type="button" :class="{ on: kind === 'expense' }" @click="kind = 'expense'">支出</button>
              <button type="button" :class="{ on: kind === 'income' }" @click="kind = 'income'">收入</button>
            </div>

            <div class="form-label" style="margin-top: 16px">分类（可多选）</div>
            <div class="chips">
              <button
                v-for="c in visibleCategories"
                :key="c.id"
                type="button"
                class="pill"
                :class="{ on: categoryIds.includes(c.id) }"
                @click="toggleCategory(c.id)"
              >
                {{ c.icon }} {{ c.name }}
              </button>
            </div>

            <div class="form-label" style="margin-top: 16px">账户</div>
            <div class="chips">
              <button type="button" class="pill" :class="{ on: accountId === null }" @click="accountId = null">全部账户</button>
              <button
                v-for="a in meta.activeAccounts"
                :key="a.id"
                type="button"
                class="pill"
                :class="{ on: accountId === a.id }"
                @click="accountId = a.id"
              >
                {{ a.name }}
              </button>
            </div>

            <div class="form-label" style="margin-top: 16px">金额区间（元）</div>
            <div class="row" style="gap: 10px">
              <input v-model="minStr" class="input" inputmode="decimal" placeholder="最小金额" aria-label="最小金额" />
              <span class="muted">—</span>
              <input v-model="maxStr" class="input" inputmode="decimal" placeholder="最大金额" aria-label="最大金额" />
            </div>

            <div class="form-label" style="margin-top: 16px">日期范围</div>
            <div class="row" style="gap: 10px">
              <input v-model="from" class="input" type="date" :max="today" aria-label="开始日期" />
              <span class="muted">—</span>
              <input v-model="to" class="input" type="date" :max="today" aria-label="结束日期" />
            </div>
            <p class="hint">使用日期范围时，会忽略上方的月份选择；两项都留空则按月份查看。</p>
          </div>
          <div class="sheet-foot">
            <div class="row" style="gap: 10px">
              <button type="button" class="btn btn-ghost" @click="reset">重置</button>
              <button type="button" class="btn btn-primary grow btn-lg" @click="apply">应用筛选</button>
            </div>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>
