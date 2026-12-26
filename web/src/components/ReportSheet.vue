<script setup lang="ts">
import { ref, watch } from 'vue';
import { api } from '@/api/client';
import { toast } from '@/stores/toast';
import type { FeedItem, ReportReason } from '@/types';

const props = defineProps<{ item: FeedItem | null }>();
const emit = defineEmits<{ (e: 'close'): void; (e: 'done'): void }>();

const REASONS: { code: ReportReason; label: string; desc: string }[] = [
  { code: 'spam', label: '垃圾广告', desc: '广告、引流、无关内容' },
  { code: 'abuse', label: '人身攻击', desc: '辱骂、骚扰、歧视' },
  { code: 'privacy', label: '泄露隐私', desc: '曝光他人信息或敏感内容' },
  { code: 'other', label: '其他', desc: '其他不合适的内容' },
];

const reason = ref<ReportReason>('spam');
const detail = ref('');
const submitting = ref(false);

watch(
  () => props.item,
  (it) => {
    if (it) {
      reason.value = 'spam';
      detail.value = '';
      submitting.value = false;
    }
  },
);

async function submit() {
  if (!props.item || submitting.value) return;
  submitting.value = true;
  try {
    await api.report(props.item.id, { reason: reason.value, detail: detail.value.trim() });
    toast('已收到举报，我们会尽快处理', 'success');
    emit('done');
    emit('close');
  } catch (err) {
    toast(err instanceof Error ? err.message : '提交失败', 'error');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="fade">
      <div v-if="item" class="overlay" @click.self="emit('close')">
        <section class="sheet" role="dialog" aria-modal="true" aria-label="举报这条动态">
          <div class="handle"></div>
          <div class="sheet-head">
            <button type="button" class="sheet-close" aria-label="关闭" @click="emit('close')">✕</button>
            <div class="sheet-title">举报这条动态</div>
            <span style="width: 32px"></span>
          </div>
          <div class="sheet-body">
            <div class="muted small" style="margin-bottom: 10px">
              来自 {{ item.author.name }} · {{ item.category.name }}
            </div>
            <div class="reason-list" role="radiogroup" aria-label="举报原因">
              <label v-for="r in REASONS" :key="r.code" class="reason-item" :class="{ on: reason === r.code }">
                <input v-model="reason" type="radio" name="report-reason" :value="r.code" />
                <span class="grow">
                  <span class="reason-title">{{ r.label }}</span>
                  <span class="reason-desc">{{ r.desc }}</span>
                </span>
              </label>
            </div>
            <div v-if="reason === 'other'" class="field" style="margin-top: 12px">
              <label class="field-label" for="report-detail">补充说明（选填，最多 100 字）</label>
              <textarea
                id="report-detail"
                v-model="detail"
                class="textarea"
                rows="3"
                maxlength="100"
                placeholder="简要说明问题，方便我们处理"
              ></textarea>
            </div>
            <p class="muted tiny" style="margin-top: 12px">
              举报会由管理员人工查看；同一内容重复举报会以最后一次为准。下架后，这条动态不会再出现在广场。
            </p>
          </div>
          <div class="sheet-foot">
            <button type="button" class="btn btn-primary btn-block btn-lg" :disabled="submitting" @click="submit">
              {{ submitting ? '提交中…' : '提交举报' }}
            </button>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.reason-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.reason-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border: 1.5px solid var(--line-2);
  border-radius: 12px;
  cursor: pointer;
  transition: border-color 0.12s ease, background 0.12s ease;
}
.reason-item.on {
  border-color: var(--brand);
  background: var(--brand-soft);
}
.reason-item input {
  accent-color: var(--brand);
  width: 16px;
  height: 16px;
  margin: 0;
  flex: none;
}
.reason-title {
  display: block;
  font-size: 14px;
  font-weight: 600;
}
.reason-desc {
  display: block;
  font-size: 12px;
  color: var(--ink-3);
}
</style>
