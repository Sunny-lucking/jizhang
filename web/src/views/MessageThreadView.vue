<script setup lang="ts">
import { computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { MessageThread } from '@peigexing/auth-kit/vue';

const route = useRoute();
const router = useRouter();
const conversationId = computed(() => String(route.params.id));
</script>

<template>
  <MessageThread
    :conversation-id="conversationId"
    app-name="小账本"
    @back="router.back()"
  />
</template>
