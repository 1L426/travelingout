<script setup lang="ts">
import BaseIcon from './BaseIcon.vue'

defineProps<{
  size?: number | string
  color?: string
}>()
</script>

<template>
  <BaseIcon :size="size" :color="color">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </BaseIcon>
</template>
