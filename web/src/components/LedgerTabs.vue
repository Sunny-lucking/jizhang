<script setup lang="ts">
import { useRoute } from 'vue-router';

const route = useRoute();
</script>

<template>
  <nav class="ledger-tabs" aria-label="账本分段">
    <RouterLink to="/ledger" :class="{ on: route.name === 'ledger' }">明细</RouterLink>
    <RouterLink to="/stats" :class="{ on: route.name === 'stats' }">统计</RouterLink>
    <RouterLink to="/budgets" :class="{ on: route.name === 'budgets' }">预算</RouterLink>
  </nav>
</template>
