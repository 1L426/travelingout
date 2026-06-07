<script setup lang="ts">
import BaseIcon from './BaseIcon.vue'

defineProps<{
  size?: number | string
  color?: string
}>()
</script>

<template>
  <BaseIcon :size="size" :color="color">
    <circle cx="12" cy="12" r="10" />
    <polyline points="12 6 12 12 16 14" />
  </BaseIcon>
</template>
