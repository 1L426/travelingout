<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useTravelStore } from '@/stores/travelStore'
import { posterTemplateImages } from '@/data/homeAssets'
import { DownloadIcon, PaletteIcon, SettingsIcon } from '@/components/icons'

const travelStore = useTravelStore()

defineProps<{
  embedded?: boolean
}>()

const activeTemplateIndex = ref(0)
const extraPrompt = ref('')
const errorMessage = ref('')
let templateTimer: number | undefined

const destination = computed(() => travelStore.currentInput?.destination || '旅行')
const hasGuide = computed(() => travelStore.currentResult !== null)
const canGenerate = computed(() => hasGuide.value && travelStore.isImageConfigured)
const templateCount = computed(() => posterTemplateImages.length)
const selectedTemplate = computed(() => posterTemplateImages[activeTemplateIndex.value] || posterTemplateImages[0] || '')

onMounted(() => {
  restartTemplateTimer()
})

onBeforeUnmount(() => {
  stopTemplateTimer()
})

function emitOpenSettings() {
  document.dispatchEvent(new CustomEvent('open-ai-settings'))
}

function setTemplateIndex(index: number) {
  if (templateCount.value === 0) return
  activeTemplateIndex.value = ((index % templateCount.value) + templateCount.value) % templateCount.value
}

function nextTemplate() {
  setTemplateIndex(activeTemplateIndex.value + 1)
}

function chooseTemplate(index: number) {
  setTemplateIndex(index)
  restartTemplateTimer()
}

function stopTemplateTimer() {
  if (templateTimer === undefined) return
  window.clearInterval(templateTimer)
  templateTimer = undefined
}

function restartTemplateTimer() {
  stopTemplateTimer()
  if (templateCount.value <= 1) return
  templateTimer = window.setInterval(nextTemplate, 2000)
}

async function generatePoster() {
  errorMessage.value = ''
  try {
    await travelStore.generatePoster({
      templateHint: `参考 public 模板 ${selectedTemplate.value} 的中文爆款旅游海报结构：红色大标题、DAY 分区、城市照片拼贴、手绘路线和收藏提示。`,
      extraPrompt: extraPrompt.value,
    })
  } catch (e: unknown) {
    errorMessage.value = e instanceof Error ? e.message : '海报生成失败'
  }
}

function downloadPoster() {
  const poster = travelStore.currentPoster
  if (!poster?.imageUrl) return
  const link = document.createElement('a')
  link.href = poster.imageUrl
  link.download = `${destination.value}_爆款旅游攻略海报.png`
  link.click()
}
</script>

<template>
  <section :class="embedded ? 'border-t border-rule pt-10 mt-12' : ''">
    <div class="flex items-start justify-between gap-6 mb-8">
      <div>
        <div class="ed-eyebrow mb-3" style="--before-width: 0;">爆款海报生成</div>
        <h3 class="font-display text-[36px] text-ink leading-none">把攻略变成可分享海报</h3>
      </div>
      <button
        type="button"
        @click="emitOpenSettings"
        class="ed-btn ed-btn-outline text-caption py-2 px-4 flex-shrink-0"
      >
        <SettingsIcon :size="14" />
        图片配置
      </button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <div class="lg:col-span-5">
        <div class="flex items-center gap-3 mb-4">
          <PaletteIcon :size="18" class="text-clay" />
          <h4 class="font-display text-[28px] text-ink leading-none">模板参考</h4>
        </div>
        <div class="template-preview group relative border border-rule bg-surface-2 p-4">
          <button
            type="button"
            @click="chooseTemplate(activeTemplateIndex - 1)"
            class="template-nav absolute left-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center border text-[28px] leading-none"
            aria-label="上一个模板"
          >
            ‹
          </button>

          <div class="mx-auto aspect-[2/3] max-h-[620px] w-full max-w-[390px] overflow-hidden bg-white">
            <Transition name="template-slide" mode="out-in">
              <img
                :key="selectedTemplate"
                :src="selectedTemplate"
                alt="海报模板参考"
                class="h-full w-full object-contain pointer-events-none"
              />
            </Transition>
          </div>

          <button
            type="button"
            @click="chooseTemplate(activeTemplateIndex + 1)"
            class="template-nav absolute right-3 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center border text-[28px] leading-none"
            aria-label="下一个模板"
          >
            ›
          </button>
        </div>

        <div class="mt-4 flex items-center justify-between gap-4">
          <span class="ed-eyebrow" style="--before-width: 0;">模板 {{ activeTemplateIndex + 1 }} / {{ templateCount }}</span>
          <div class="flex items-center gap-2">
            <button
              v-for="(_, index) in posterTemplateImages"
              :key="index"
              type="button"
              @click="chooseTemplate(index)"
              class="h-2.5 w-2.5 border transition-colors"
              :class="activeTemplateIndex === index ? 'border-ink bg-ink' : 'border-ink/30 bg-transparent hover:border-ink'"
              :aria-label="`切换到模板 ${index + 1}`"
            ></button>
          </div>
        </div>
        <textarea
          v-model="extraPrompt"
          class="mt-5 w-full bg-transparent border border-rule px-4 py-3 text-body-sm text-ink focus:outline-none focus:border-ink resize-none"
          rows="3"
          placeholder="可选：补充风格要求，例如更像小红书、亲子游、Citywalk、年轻化..."
        />
        <button
          @click="generatePoster"
          :disabled="!canGenerate || travelStore.isGeneratingPoster"
          class="ed-btn ed-btn-primary w-full mt-4 py-4 disabled:opacity-40"
        >
          <template v-if="!travelStore.isGeneratingPoster">
            生成爆款海报
          </template>
          <template v-else>
            <span class="w-3.5 h-3.5 border-2 border-surface border-t-transparent rounded-full animate-spin"></span>
            图片生成中
          </template>
        </button>
        <p v-if="errorMessage" class="mt-3 text-body-sm text-clay">{{ errorMessage }}</p>
      </div>

      <div class="lg:col-span-7">
        <div class="bg-surface-2 min-h-[520px] flex items-center justify-center p-4">
          <div v-if="travelStore.currentPoster" class="w-full max-w-[420px]">
            <img
              :src="travelStore.currentPoster.imageUrl"
              :alt="`${destination}爆款旅游攻略海报`"
              class="w-full shadow-2xl"
            />
            <button @click="downloadPoster" class="ed-btn ed-btn-outline w-full mt-5">
              <DownloadIcon :size="16" />
              下载海报 PNG
            </button>
          </div>
          <div v-else class="text-center max-w-sm px-8">
            <div class="ed-display text-[72px] text-ink-4 leading-none">POSTER</div>
            <p class="ed-quote mt-5">
              生成后，这里会显示基于当前攻略内容和模板风格生成的竖版海报。
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.template-slide-enter-active,
.template-slide-leave-active {
  transition: opacity 220ms ease, transform 220ms ease;
}

.template-slide-enter-from {
  opacity: 0;
  transform: translateX(18px);
}

.template-slide-leave-to {
  opacity: 0;
  transform: translateX(-18px);
}

.template-nav {
  border-color: rgba(210, 198, 181, 0.45);
  background: rgba(255, 252, 245, 0.52);
  color: rgba(29, 50, 56, 0.34);
  opacity: 0.72;
  pointer-events: auto;
  transition: opacity 180ms ease, background-color 180ms ease, color 180ms ease, border-color 180ms ease;
}

.template-preview:hover .template-nav,
.template-preview:focus-within .template-nav {
  opacity: 1;
}

.template-nav:hover,
.template-nav:focus-visible {
  border-color: rgba(29, 50, 56, 0.28);
  background: rgba(255, 252, 245, 0.78);
  color: rgba(29, 50, 56, 0.62);
}
</style>
