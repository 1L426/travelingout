<script setup lang="ts">
import BaseIcon from './BaseIcon.vue'

defineProps<{
  size?: number | string
  color?: string
}>()
</script>

<template>
  <BaseIcon :size="size" :color="color">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
    <line x1="3" y1="9" x2="21" y2="9" />
  </BaseIcon>
</template>
