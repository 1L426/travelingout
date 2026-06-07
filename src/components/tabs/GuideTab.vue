<script setup lang="ts">
import { useCityStore } from '@/stores/cityStore'
import SectionHeader from '@/components/layout/SectionHeader.vue'
import TravelGuidePanel from '@/components/travel/TravelGuidePanel.vue'

const store = useCityStore()
</script>

<template>
  <section class="ed-container py-16 md:py-24">
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-12">

      <!-- 左侧编辑式介绍 -->
      <aside class="lg:col-span-4 lg:sticky lg:top-32 self-start">
        <SectionHeader
          numeral="01"
          eyebrow="AI 编辑"
          title="为你定制"
          subtitle="告诉我们你的出发地与时间，我们为你写一份属于你的城市攻略。"
        />

        <div class="mt-12 space-y-8">
          <div>
            <h4 class="ed-eyebrow mb-3">目的地</h4>
            <div class="font-display text-[44px] text-ink leading-none">{{ store.city }}</div>
            <div class="mt-2 text-caption text-ink-3 uppercase tracking-[0.2em]">{{ store.currentProvince || '中国' }}</div>
          </div>

          <hr class="ed-rule" />

          <div>
            <h4 class="ed-eyebrow mb-3">已为你预填</h4>
            <ul class="text-body-sm text-ink-2 space-y-1.5">
              <li>· {{ store.spots.length }} 个景点</li>
              <li>· {{ store.foods.length }} 道美食</li>
              <li>· 城市档案 #{{ store.city }}</li>
            </ul>
          </div>

          <hr class="ed-rule" />

          <p class="text-body-sm text-ink-3 leading-relaxed max-w-sm">
            提示：右侧填写出行细节后点击生成。AI 将基于你的预算与天数，为你写出包含日程、预算分解、美食地图与住宿建议的完整攻略。
          </p>
        </div>
      </aside>

      <!-- 右侧攻略面板 -->
      <div class="lg:col-span-8">
        <div class="border border-rule bg-surface-elevated">
          <div class="px-8 py-10 md:px-12 md:py-14">
            <TravelGuidePanel :city-name="store.city" :city-spots="store.spots" />
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
