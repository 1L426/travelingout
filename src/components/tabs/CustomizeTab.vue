<script setup lang="ts">
import { ref, nextTick } from 'vue'
import html2canvas from 'html2canvas'
import { useCityStore, getThemePreviewBackground, type ColorTheme } from '@/stores/cityStore'
import { useFavorites } from '@/composables/useFavorites'
import SectionHeader from '@/components/layout/SectionHeader.vue'
import CityPreviewCard from '@/components/cards/CityPreviewCard.vue'
import { LandmarkIcon, UtensilsIcon } from '@/components/icons'

const store = useCityStore()
const { isFavorite, toggle } = useFavorites()
const loading = ref(false)
const previewRef = ref<InstanceType<typeof CityPreviewCard> | null>(null)
const activePanel = ref<'theme' | 'content'>('theme')

function selectTheme(theme: ColorTheme) {
  store.setTheme(theme)
}

function isSelectedTheme(theme: ColorTheme): boolean {
  return store.selectedTheme.name === theme.name
}

async function downloadCard() {
  loading.value = true
  try {
    const el = document.getElementById('customize-capture')
    if (!el) return

    const scrollX = window.scrollX
    const scrollY = window.scrollY
    window.scrollTo(0, 0)
    await new Promise(r => setTimeout(r, 100))

    const card = previewRef.value
    if (card?.canvas) {
      const c = card.canvas as HTMLCanvasElement
      const ctx = c.getContext('2d')
      if (ctx) {
        const rect = c.getBoundingClientRect()
        c.width = rect.width
        c.height = rect.height
        ctx.clearRect(0, 0, rect.width, rect.height)
        card.renderCanvas()
      }
    }

    const resultCanvas = await html2canvas(el, {
      scale: 3,
      useCORS: true,
      backgroundColor: null,
    })
    const link = document.createElement('a')
    link.download = `${store.city}_城市名片.png`
    link.href = resultCanvas.toDataURL('image/png')
    link.click()

    window.scrollTo(scrollX, scrollY)
    await nextTick()
    previewRef.value?.renderCanvas()
  } catch (e) {
    alert('生成失败')
  } finally {
    loading.value = false
  }
}

function onToggleFav() {
  toggle({
    city: store.city,
    province: store.currentProvince,
    spots: [...store.spots],
    foods: [...store.foods],
    themeName: store.selectedTheme.name,
  })
}
</script>

<template>
  <section class="ed-container py-16 md:py-24">
    <!-- 章节头 -->
    <div class="mb-12">
      <SectionHeader
        numeral="01"
        eyebrow="卡片定制"
        title="为你的城市，做一张名片"
        subtitle="选择主题，编辑内容，导出 1140 × 1824 高清 PNG。"
      />
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">

      <!-- 左：大预览 -->
      <div class="lg:col-span-5">
        <div class="lg:sticky lg:top-32">
          <div class="flex items-center justify-between mb-6">
            <span class="ed-eyebrow" style="--before-width: 0;">实时预览</span>
            <span class="font-display text-ink-3 text-[14px] tracking-[0.18em]">380 × 608</span>
          </div>
          <div class="flex justify-center">
            <CityPreviewCard ref="previewRef" :width="380" :height="608" capture-id="customize-capture" />
          </div>
          <div class="mt-6 flex items-center gap-4">
            <button
              @click="downloadCard"
              :disabled="loading"
              class="ed-btn ed-btn-primary flex-1 disabled:opacity-50"
            >
              <template v-if="!loading">
                下载名片
                <svg class="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none">
                  <path d="M8 2v9m0 0l-4-4m4 4l4-4M2 14h12" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/>
                </svg>
              </template>
              <template v-else>
                <span class="w-3.5 h-3.5 border-2 border-surface border-t-transparent rounded-full animate-spin"></span>
                生成中…
              </template>
            </button>
            <button @click="onToggleFav" class="ed-btn ed-btn-outline">
              {{ isFavorite(store.city) ? '✓' : '收藏' }}
            </button>
          </div>
        </div>
      </div>

      <!-- 右：编辑控制 -->
      <div class="lg:col-span-7 space-y-16">

        <!-- 面板切换 -->
        <div class="flex items-center gap-8 border-b border-rule">
          <button
            @click="activePanel = 'theme'"
            class="ed-tab"
            aria-label="打开主题色面板"
            :class="{ 'ed-tab--active': activePanel === 'theme' }"
          >主题色</button>
          <button
            @click="activePanel = 'content'"
            class="ed-tab"
            aria-label="打开内容编辑面板"
            :class="{ 'ed-tab--active': activePanel === 'content' }"
          >内容编辑</button>
        </div>

        <!-- 主题面板 -->
        <div v-if="activePanel === 'theme'" class="ed-anim-fade space-y-12">
          <!-- 单色 -->
          <div>
            <div class="flex items-baseline justify-between mb-6">
              <h4 class="font-display text-[28px] text-ink leading-none">单色</h4>
              <span class="ed-eyebrow" style="--before-width: 0;">{{ store.solidColorThemes.length }} 款</span>
            </div>
            <div class="grid grid-cols-4 md:grid-cols-7 gap-3">
              <button
                v-for="c in store.solidColorThemes"
                :key="c.name"
                @click="selectTheme(c)"
                class="group relative aspect-square transition-all hover:scale-105"
                :aria-label="`选择单色主题 ${c.name}`"
                :title="c.name"
              >
                <div
                  class="absolute inset-0 transition-all"
                  :style="{
                    background: c.hex,
                    boxShadow: isSelectedTheme(c) ? '0 0 0 2px var(--surface), 0 0 0 4px var(--ink)' : 'inset 0 0 0 1px rgba(0,0,0,0.05)'
                  }"
                ></div>
                <span v-if="isSelectedTheme(c)" class="absolute inset-0 flex items-center justify-center text-white font-bold text-lg">✓</span>
              </button>
            </div>
          </div>

          <!-- 渐变 -->
          <div>
            <div class="flex items-baseline justify-between mb-6">
              <h4 class="font-display text-[28px] text-ink leading-none">渐变</h4>
              <span class="ed-eyebrow" style="--before-width: 0;">{{ store.gradientColorThemes.length }} 款</span>
            </div>
            <div class="grid grid-cols-2 md:grid-cols-3 gap-3">
              <button
                v-for="c in store.gradientColorThemes"
                :key="c.name"
                @click="selectTheme(c)"
                class="group relative aspect-[5/3] transition-all hover:scale-[1.02] overflow-hidden"
                :aria-label="`选择渐变主题 ${c.name}`"
                :style="{
                  background: getThemePreviewBackground(c),
                  boxShadow: isSelectedTheme(c) ? '0 0 0 2px var(--surface), 0 0 0 4px var(--ink)' : 'inset 0 0 0 1px rgba(0,0,0,0.05)'
                }"
                :title="c.name"
              >
                <div class="absolute inset-0 bg-gradient-to-b from-transparent to-ink/30"></div>
                <div class="absolute bottom-2 left-3 right-3 flex items-end justify-between">
                  <span class="font-display text-white text-[14px] text-left leading-tight drop-shadow">{{ c.name }}</span>
                  <span v-if="isSelectedTheme(c)" class="text-white text-sm font-bold">✓</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        <!-- 内容编辑 -->
        <div v-if="activePanel === 'content'" class="ed-anim-fade space-y-12">

          <!-- 城市名 -->
          <div>
            <label class="ed-label">城市名</label>
            <input
              aria-label="城市名"
              type="text"
              :value="store.city"
              @input="store.setCity(($event.target as HTMLInputElement).value)"
              class="ed-input font-display text-[36px] py-2"
              placeholder="输入城市名"
            />
            <p class="text-caption text-ink-3 mt-2">从 {{ store.cityCount }} 个城市中输入，匹配后自动加载省份与推荐景点。</p>
          </div>

          <!-- 景点 -->
          <div>
            <div class="flex items-center justify-between mb-4">
              <h4 class="font-display text-[24px] text-ink leading-none flex items-center gap-3">
                <LandmarkIcon :size="20" class="text-skyink" />
                必游景点
              </h4>
              <span class="ed-eyebrow" style="--before-width: 0;">前 3 个为地标 · 后 3 个为网红</span>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div v-for="(_, i) in store.spots" :key="'s' + i">
                <span class="text-[10px] font-bold text-ink-3 uppercase tracking-[0.18em] mb-1.5 block">
                  {{ i < 3 ? `地标 ${String.fromCharCode(65 + i)}` : `网红 ${String.fromCharCode(65 + i - 3)}` }}
                </span>
                <input v-model="store.spots[i]" type="text" class="ed-input" :aria-label="i < 3 ? `地标景点 ${i + 1}` : `网红打卡 ${i - 2}`" :placeholder="i < 3 ? '地标景点' : '网红打卡'" />
              </div>
            </div>
          </div>

          <!-- 美食 -->
          <div>
            <div class="flex items-center justify-between mb-4">
              <h4 class="font-display text-[24px] text-ink leading-none flex items-center gap-3">
                <UtensilsIcon :size="20" class="text-clay" />
                地道美食
              </h4>
              <span class="ed-eyebrow" style="--before-width: 0;">前 3 个为名菜 · 后 3 个为小吃</span>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div v-for="(_, i) in store.foods" :key="'f' + i">
                <span class="text-[10px] font-bold text-ink-3 uppercase tracking-[0.18em] mb-1.5 block">
                  {{ i < 3 ? `名菜 ${String.fromCharCode(65 + i)}` : `小吃 ${String.fromCharCode(65 + i - 3)}` }}
                </span>
                <input v-model="store.foods[i]" type="text" class="ed-input" :aria-label="i < 3 ? `特色名菜 ${i + 1}` : `地道小吃 ${i - 2}`" :placeholder="i < 3 ? '特色名菜' : '地道小吃'" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
