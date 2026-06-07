<script setup lang="ts">
import { useTravelStore } from '@/stores/travelStore'
import SectionHeader from '@/components/layout/SectionHeader.vue'
import PosterGeneratorPanel from '@/components/travel/PosterGeneratorPanel.vue'

const travelStore = useTravelStore()

function openGuideTab() {
  document.dispatchEvent(new CustomEvent('go-travel-guide'))
}
</script>

<template>
  <section class="ed-container py-16 md:py-24">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-12">
      <aside class="lg:col-span-4 lg:sticky lg:top-32 self-start">
        <SectionHeader
          numeral="03"
          eyebrow="Poster"
          title="爆款海报"
          subtitle="读取已生成的旅游攻略内容，调用 OpenAI 图片接口生成适合分享的竖版攻略海报。"
        />

        <div class="mt-12 space-y-6">
          <div class="border border-rule bg-surface-elevated p-6">
            <div class="ed-eyebrow mb-3" style="--before-width: 0;">当前状态</div>
            <p class="text-[16px] leading-7 text-ink-2">
              {{ travelStore.currentResult ? '已有攻略内容，可以生成海报。' : '尚未生成攻略，海报会等待攻略内容。' }}
            </p>
            <button
              v-if="!travelStore.currentResult"
              type="button"
              @click="openGuideTab"
              class="ed-btn ed-btn-outline mt-5 py-3 px-5 text-[14px]"
            >
              先去生成攻略
            </button>
          </div>

          <div class="bg-surface-2 p-6">
            <div class="ed-eyebrow mb-3" style="--before-width: 0;">生成逻辑</div>
            <p class="text-[15px] leading-7 text-ink-3">
              海报提示词会自动融合目的地、天数、预算、美食重点和每日路线，并参考 public/模板 中的爆款旅行海报版式。
            </p>
          </div>
        </div>
      </aside>

      <div class="lg:col-span-8">
        <div class="border border-rule bg-surface-elevated px-6 py-8 md:px-10 md:py-12">
          <PosterGeneratorPanel />
        </div>
      </div>
    </div>
  </section>
</template>
