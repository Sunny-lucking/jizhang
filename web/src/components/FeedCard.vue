<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { useChatDialogStore } from '@peigexing/auth-kit/vue';
import { api } from '@/api/client';
import { toast } from '@/stores/toast';
import { openImageViewer } from '@/stores/viewer';
import { uiState } from '@/stores/ui';
import { formatMoney } from '@/lib/money';
import { relativeTime, shortDate, todayYmd } from '@/lib/date';
import { thumbUrl } from '@/lib/image';
import UserAvatar from '@/components/UserAvatar.vue';
import CuteImage from '@/components/CuteImage.vue';
import type { FeedItem, ReactionCode } from '@/types';

const props = defineProps<{ item: FeedItem }>();
const emit = defineEmits<{
  (e: 'updated', patch: Partial<FeedItem>): void;
  (e: 'need-login'): void;
  (e: 'report', item: FeedItem): void;
}>();

const REACTIONS: { code: ReactionCode; emoji: string; label: string }[] = [
  { code: 'save', emoji: '👏', label: '太会省了' },
  { code: 'same', emoji: '🙋', label: '同款消费' },
  { code: 'wow', emoji: '😮', label: '这也可以' },
  { code: 'ouch', emoji: '🥲', label: '心疼钱包' },
];

const timeText = computed(() => relativeTime(props.item.feedTime || props.item.publicAt || props.item.createdAt || null));
// 自己的记录显示是否公开的标识（私密 / 公开 / 已下架）
const visibility = computed<{ text: string; cls: string } | null>(() => {
  if (!props.item.isMine) return null;
  if (!props.item.isPublic) return { text: '私密', cls: 'private' };
  if (props.item.adminHidden) return { text: '已下架', cls: 'hidden' };
  return { text: '公开', cls: 'public' };
});
const today = todayYmd();
const occurredIsToday = computed(() => props.item.occurredOn === today);
const hideAmount = computed(() => props.item.hideAmount || props.item.amountCents === null);
// 最多 9 张图；旧数据只有 imageUrl 时也兼容成单图列表
const images = computed<string[]>(() => {
  const list = props.item.images?.length ? props.item.images : props.item.imageUrl ? [props.item.imageUrl] : [];
  return list.slice(0, 9);
});
const chat = useChatDialogStore();
const likeBusy = ref(false);
const reactBusy = ref<ReactionCode | null>(null);
const menuOpen = ref(false);
const likePop = ref(false);
const reactPop = ref<ReactionCode | null>(null);
let likeTimer: number | undefined;
let reactTimer: number | undefined;

onBeforeUnmount(() => {
  window.clearTimeout(likeTimer);
  window.clearTimeout(reactTimer);
});

function playLikePop(): void {
  likePop.value = false;
  likeTimer = window.setTimeout(() => {
    likePop.value = true;
    likeTimer = window.setTimeout(() => (likePop.value = false), 480);
  }, 10);
}

function playReactPop(code: ReactionCode): void {
  reactPop.value = null;
  reactTimer = window.setTimeout(() => {
    reactPop.value = code;
    reactTimer = window.setTimeout(() => (reactPop.value = null), 380);
  }, 10);
}

function reactionOf(code: ReactionCode) {
  return props.item.reactions.find((r) => r.code === code) || { code, count: 0, mine: false };
}

async function toggleLike() {
  if (props.item.isMine) {
    toast('不能给自己点赞哦');
    return;
  }
  if (likeBusy.value) return;
  likeBusy.value = true;
  try {
    const on = !props.item.likedByMe;
    const r = await api.like(props.item.id, on);
    emit('updated', { likeCount: r.likeCount, likedByMe: r.likedByMe });
    if (r.likedByMe) playLikePop();
  } catch (err) {
    toast(err instanceof Error ? err.message : '操作失败', 'error');
  } finally {
    likeBusy.value = false;
  }
}

async function toggleReaction(code: ReactionCode) {
  if (props.item.isMine) {
    toast('不能给自己回应哦');
    return;
  }
  if (reactBusy.value) return;
  reactBusy.value = code;
  try {
    const mine = reactionOf(code).mine;
    const r = await api.react(props.item.id, mine ? null : code);
    emit('updated', { reactions: r.reactions });
    if (r.reactions.find((x) => x.code === code)?.mine) playReactPop(code);
  } catch (err) {
    toast(err instanceof Error ? err.message : '操作失败', 'error');
  } finally {
    reactBusy.value = null;
  }
}

function onMore() {
  menuOpen.value = !menuOpen.value;
}

function onCancelPublic() {
  menuOpen.value = false;
  if (props.item.isMine) emit('report', props.item); // 复用同一事件透传，由父级按 isMine 区分处理
}

const publishing = ref(false);
// 私密记录：直接公开到广场（成功后卡片上的标识变为「公开」）
async function onPublish() {
  menuOpen.value = false;
  if (!props.item.isMine || props.item.isPublic || publishing.value) return;
  publishing.value = true;
  try {
    const r = await api.updateTx(props.item.id, { isPublic: true, hideAmount: false });
    emit('updated', {
      isPublic: true,
      hideAmount: false,
      publicAt: r.transaction.publicAt,
      feedTime: r.transaction.publicAt || props.item.feedTime,
    });
    toast('已公开到广场', 'success');
  } catch (err) {
    toast(err instanceof Error ? err.message : '公开失败', 'error');
  } finally {
    publishing.value = false;
  }
}
</script>

<template>
  <article class="card feed-card" :class="{ mine: item.isMine, 'just-added': uiState.recentTxId === item.id }">
    <div class="row" style="gap: 10px">
      <button
        v-if="!item.isMine"
        type="button"
        class="avatar-btn"
        title="和 TA 聊聊"
        :aria-label="`和 ${item.author.name} 聊天`"
        @click="chat.openChat(item.author)"
      >
        <UserAvatar :name="item.author.name" :color="item.author.avatarColor" :src="item.author.avatar" :size="38" />
      </button>
      <UserAvatar v-else :name="item.author.name" :color="item.author.avatarColor" :src="item.author.avatar" :size="38" />
      <div class="grow" style="min-width: 0">
        <div class="row" style="gap: 6px">
          <span class="author ell">{{ item.author.name }}</span>
          <span class="tag" v-if="item.isMine">我</span>
          <span v-if="visibility" class="vis-tag" :class="visibility.cls">{{ visibility.text }}</span>
          <span class="muted tiny">记了一笔</span>
        </div>
        <div class="muted tiny">{{ timeText }}</div>
      </div>
      <div class="menu-wrap">
        <button type="button" class="btn-icon" aria-label="更多操作" :aria-expanded="menuOpen" @click.stop="onMore">···</button>
        <div v-if="menuOpen" class="mini-menu" @click.stop>
          <button v-if="item.isMine && item.isPublic" type="button" class="mini-item" @click="onCancelPublic">取消公开</button>
          <button v-else-if="item.isMine" type="button" class="mini-item" @click="onPublish">公开到广场</button>
          <button v-else type="button" class="mini-item" @click="menuOpen = false; emit('report', item)">举报</button>
        </div>
      </div>
    </div>

    <div class="row-top" style="gap: 10px; margin-top: 10px">
      <span class="cat-icon" aria-hidden="true">{{ item.category.icon || '📦' }}</span>
      <div class="grow">
        <div class="row between" style="gap: 10px">
          <span class="cat-name">{{ item.category.name || '其他' }}</span>
          <span v-if="hideAmount" class="tag">金额已隐藏</span>
          <span v-else class="amount" :class="{ income: item.kind === 'income' }">
            {{ formatMoney(item.kind === 'income' ? (item.amountCents || 0) : -(item.amountCents || 0)) }}
          </span>
        </div>
        <p v-if="item.note" class="feed-note">{{ item.note }}</p>
        <div v-if="images.length" class="feed-imgs" :class="{ 'feed-imgs--single': images.length === 1 }">
          <button
            v-for="(u, i) in images"
            :key="u"
            type="button"
            class="feed-img-link"
            :title="`查看大图（${i + 1}/${images.length}）`"
            @click="openImageViewer(images, i)"
          >
            <CuteImage :src="thumbUrl(u, 320)" class="feed-img" alt="记账图片" loading="lazy" size="md" />
          </button>
        </div>
        <div v-if="!occurredIsToday" class="muted tiny" style="margin-top: 2px">记账日期 {{ shortDate(item.occurredOn) }}</div>
      </div>
    </div>

    <div v-if="item.isPublic" class="feed-actions">
      <button
        type="button"
        class="pill like-pill"
        :class="{ on: item.likedByMe }"
        :disabled="likeBusy || item.isMine"
        :aria-pressed="item.likedByMe"
        :title="item.isMine ? '不能给自己点赞' : '点赞'"
        @click="toggleLike"
      >
        <span class="heart" :class="{ pop: likePop }" aria-hidden="true">{{ item.likedByMe ? '♥' : '♡' }}</span>
        <span class="num like-count" :class="{ bump: likePop }">{{ item.likeCount }}</span>
      </button>
      <button
        v-for="r in REACTIONS"
        :key="r.code"
        type="button"
        class="pill reaction-pill"
        :class="{ on: reactionOf(r.code).mine, pop: reactPop === r.code }"
        :disabled="reactBusy === r.code || item.isMine"
        :aria-pressed="reactionOf(r.code).mine"
        :title="item.isMine ? '不能给自己回应' : r.label"
        @click="toggleReaction(r.code)"
      >
        <span aria-hidden="true">{{ r.emoji }}</span>
        <span>
          {{ r.label }}
          <span class="num" v-if="reactionOf(r.code).count">{{ reactionOf(r.code).count }}</span>
        </span>
      </button>
    </div>
  </article>
</template>

<style scoped>
.feed-card {
  padding: 14px 16px 12px;
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease;
  transform-style: preserve-3d;
}
@media (hover: hover) and (min-width: 960px) and (prefers-reduced-motion: no-preference) {
  .feed-card:hover {
    transform: perspective(1000px) rotateX(1.4deg) rotateY(-1.4deg) translateY(-3px);
    box-shadow: var(--shadow-2);
  }
}
.feed-card.mine {
  border-color: var(--brand-soft-2);
}
.author {
  font-weight: 700;
  font-size: 14.5px;
}
/* 自己的记录：是否公开的标识（公开 / 私密 / 已下架） */
.vis-tag {
  flex: none;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  line-height: 1.55;
  white-space: nowrap;
}
.vis-tag.public {
  color: #0e9f6e;
  background: #e9f7f1;
}
.vis-tag.private {
  color: #6b6b76;
  background: #f0f0f3;
}
.vis-tag.hidden {
  color: #dc2626;
  background: #fdecec;
}
/* 头像可点：弹出聊天对话框 */
.avatar-btn {
  flex: none;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: none;
  line-height: 0;
  cursor: pointer;
  transition: transform 0.15s ease;
}
.avatar-btn:hover {
  transform: scale(1.06);
}
.avatar-btn:active {
  transform: scale(0.94);
}
.menu-wrap {
  position: relative;
  flex: none;
}
.mini-menu {
  position: absolute;
  right: 0;
  top: 38px;
  z-index: 10;
  min-width: 116px;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 12px;
  box-shadow: var(--shadow-2);
  padding: 4px;
}
.mini-item {
  display: block;
  width: 100%;
  text-align: left;
  padding: 8px 10px;
  border-radius: 8px;
  font-size: 13px;
  color: var(--ink);
}
.mini-item:hover {
  background: var(--bg-3);
}
.cat-name {
  font-size: 13px;
  color: var(--ink-2);
  font-weight: 600;
}
.amount {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: 0.2px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  color: var(--expense);
}
.amount.income {
  color: var(--income);
}
.feed-imgs {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  margin-top: 8px;
  max-width: 288px;
}
.feed-imgs--single {
  grid-template-columns: 88px;
  max-width: 88px;
}
.feed-img-link {
  display: block;
  width: 100%;
  aspect-ratio: 1;
  padding: 0;
  border: none;
  background: none;
  border-radius: 12px;
  cursor: zoom-in;
  transition: transform 0.12s ease;
}
.feed-img-link:active {
  transform: scale(0.95);
}
.feed-img {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: 12px;
  border: 1px solid var(--line);
  background: var(--bg-3);
  object-fit: cover;
}
.feed-note {
  margin-top: 4px;
  font-size: 14px;
  color: var(--ink-2);
  line-height: 1.55;
  white-space: pre-wrap;
  word-break: break-word;
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.feed-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--line);
}
.feed-actions .pill {
  position: relative;
  height: 36px;
  font-size: 12.5px;
  padding: 0 12px;
}
.feed-actions .pill::after {
  content: '';
  position: absolute;
  inset: -4px 0;
}
.like-pill {
  gap: 4px;
}
.heart {
  display: inline-block;
  line-height: 1;
  transform-origin: center;
}
.heart.pop {
  animation: heart-pop 0.46s cubic-bezier(0.22, 1.6, 0.36, 1);
}
@keyframes heart-pop {
  0% {
    transform: scale(1);
  }
  35% {
    transform: scale(1.55) rotate(-8deg);
  }
  60% {
    transform: scale(0.88) rotate(4deg);
  }
  80% {
    transform: scale(1.16);
  }
  100% {
    transform: scale(1);
  }
}
.like-count.bump {
  animation: count-bump 0.36s ease;
}
@keyframes count-bump {
  40% {
    transform: translateY(-3px) scale(1.16);
  }
}
.reaction-pill.pop {
  animation: pill-pop 0.34s cubic-bezier(0.22, 1.5, 0.36, 1);
}
@keyframes pill-pop {
  0% {
    transform: scale(1);
  }
  40% {
    transform: scale(0.9);
  }
  75% {
    transform: scale(1.08);
  }
  100% {
    transform: scale(1);
  }
}
.like-pill.on {
  border-color: var(--brand);
  background: var(--brand-soft);
  color: var(--brand-dark);
  font-weight: 700;
}
.reaction-pill:disabled,
.like-pill:disabled {
  opacity: 0.72;
}
.reaction-pill.on {
  border-color: var(--brand);
  background: var(--brand-soft);
  color: var(--brand-dark);
  font-weight: 600;
}
</style>
