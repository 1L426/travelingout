<script setup lang="ts">
defineProps<{
  numeral?: string  // "01" "02" 等
  eyebrow?: string  // 小标签
  title: string     // 主标题
  subtitle?: string // 副标题
}>()
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="flex items-baseline gap-4">
      <span v-if="numeral" class="font-display text-[28px] text-ink-3 tracking-[0.15em]">N°{{ numeral }}</span>
      <span v-if="eyebrow" class="ed-eyebrow">{{ eyebrow }}</span>
    </div>
    <h2 class="font-display text-[clamp(36px,5vw,72px)] leading-[0.95] text-ink tracking-tight">{{ title }}</h2>
    <p v-if="subtitle" class="text-lead text-ink-2 max-w-reading">{{ subtitle }}</p>
    <hr class="ed-rule-strong w-16 mt-2" />
  </div>
</template>
