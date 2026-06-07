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
    <line x1="2" y1="12" x2="22" y2="12" />
    <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
  </BaseIcon>
</template>
