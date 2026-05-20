<script setup lang="ts">
import { RouterView } from 'vue-router'
</script>

<template>
  <RouterView />
</template>

<style scoped>
:deep(html, body) {
  margin: 0;
  padding: 0;
}

:deep(*) {
  box-sizing: border-box;
}
</style>
