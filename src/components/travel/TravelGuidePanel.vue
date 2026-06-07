<script setup lang="ts">
import { ref, computed } from 'vue'
import type { TravelGuideInput } from '@/types/ai'
import { useTravelStore } from '@/stores/travelStore'
import { getProviderInfo } from '@/services/travel/client'
import TravelInputForm from './TravelInputForm.vue'
import TravelGuideResult from './TravelGuideResult.vue'

defineProps<{
  cityName?: string
  citySpots?: string[]
}>()

const travelStore = useTravelStore()

const showResult = ref(false)
const errorMessage = ref('')
const isTimeoutError = ref(false)

const isWebSearchEnabled = computed(() => {
  if (!travelStore.config?.apiUrl) return false
  const info = getProviderInfo(travelStore.config.apiUrl)
  return info?.supportsWebSearch ?? false
})

async function handleSubmit(input: TravelGuideInput) {
  if (!travelStore.isConfigured) {
    errorMessage.value = '请先配置旅游攻略 AI 服务（推荐智谱 GLM-4）'
    return
  }
  errorMessage.value = ''
  isTimeoutError.value = false
  try {
    await travelStore.generateGuide(input)
    showResult.value = true
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : '生成失败，请重试'
    errorMessage.value = msg
    isTimeoutError.value = msg.includes('超时') || msg.includes('timeout') || msg.includes('504')
  }
}

function disableWebSearch() {
  if (travelStore.config) {
    travelStore.saveConfig({
      ...travelStore.config,
      enableWebSearch: false,
    })
    errorMessage.value = ''
    isTimeoutError.value = false
  }
}

async function handleIterate(feedback: string) {
  errorMessage.value = ''
  try {
    await travelStore.iterateGuide(feedback)
  } catch (e: unknown) {
    errorMessage.value = e instanceof Error ? e.message : '修改失败，请重试'
  }
}

function handleBack() {
  showResult.value = false
}

function emitOpenSettings() {
  // 由父级处理
  document.dispatchEvent(new CustomEvent('open-ai-settings'))
}
</script>

<template>
  <div>
    <!-- 状态行 -->
    <div class="mb-10 flex items-center justify-between text-caption">
      <div class="flex items-center gap-3">
        <span
          class="w-1.5 h-1.5 rounded-full"
          :class="travelStore.isConfigured ? 'bg-sage' : 'bg-clay'"
        ></span>
        <span class="ed-eyebrow" style="--before-width: 0;">
          {{ travelStore.isConfigured ? 'AI 已连接' : '尚未配置' }}
        </span>
      </div>
      <span v-if="cityName" class="ed-eyebrow text-ink-3" style="--before-width: 0;">目的地 · {{ cityName }}</span>
    </div>

    <!-- 未配置提示（编辑式 callout，无左侧色条） -->
    <div v-if="!travelStore.isConfigured" class="mb-10 bg-surface-2 px-6 py-5">
      <div class="ed-eyebrow text-clay mb-2" style="--before-width: 0;">配置提示</div>
      <p class="text-body-sm text-ink-2 leading-relaxed">
        请先配置 AI 服务以生成攻略。推荐使用 <strong class="text-ink">智谱 GLM-4</strong> 以获得联网搜索能力。
      </p>
      <button @click="emitOpenSettings" class="ed-btn-ghost mt-3 text-caption">
        前往设置 →
      </button>
    </div>

    <!-- 错误提示 -->
    <div v-if="errorMessage" class="mb-10 bg-surface-2 px-6 py-5">
      <div class="ed-eyebrow text-clay mb-2" style="--before-width: 0;">出错了</div>
      <p class="text-body-sm text-ink-2 leading-relaxed">{{ errorMessage }}</p>
      <div v-if="isTimeoutError" class="mt-4 flex flex-wrap gap-3">
        <button @click="disableWebSearch" class="ed-btn ed-btn-outline text-caption py-2 px-4">关闭联网搜索</button>
        <button @click="emitOpenSettings" class="ed-btn-ghost text-caption">前往设置 →</button>
      </div>
    </div>

    <!-- 内容 -->
    <TravelInputForm
      v-if="!showResult"
      :disabled="travelStore.isGenerating"
      :city-name="cityName"
      :city-spots="citySpots"
      @submit="handleSubmit"
    />

    <TravelGuideResult
      v-else-if="travelStore.currentResult"
      :result="travelStore.currentResult"
      :input="travelStore.currentInput || undefined"
      :is-loading="travelStore.isGenerating"
      :is-web-search-enabled="isWebSearchEnabled"
      @iterate="handleIterate"
      @back="handleBack"
    />
  </div>
</template>
