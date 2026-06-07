<script setup lang="ts">
import BaseIcon from './BaseIcon.vue'

defineProps<{
  size?: number | string
  color?: string
}>()
</script>

<template>
  <BaseIcon :size="size" :color="color">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </BaseIcon>
</template>
