<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { MessagesList } from '@peigexing/auth-kit/vue';

const router = useRouter();
const homeHref = computed(() => router.resolve('/').href);
const threadHref = (id: string) => router.resolve({ name: 'message-thread', params: { id } }).href;
</script>

<template>
  <MessagesList
    title="消息"
    subtitle="和账友们聊聊记账心得、生活日常"
    :thread-href="threadHref"
    :home-href="homeHref"
    home-text="去首页"
    @open="(id: string) => router.push({ name: 'message-thread', params: { id } })"
  />
</template>
