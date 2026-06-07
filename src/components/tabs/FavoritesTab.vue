<script setup lang="ts">
import { useFavorites, type FavoriteCity } from '@/composables/useFavorites'
import { useCityStore } from '@/stores/cityStore'
import SectionHeader from '@/components/layout/SectionHeader.vue'

const { favorites, count, remove } = useFavorites()
const store = useCityStore()

function formatDate(ts: number): string {
  const d = new Date(ts)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

function goCity(fav: FavoriteCity) {
  store.setCity(fav.city)
}

const emit = defineEmits<{
  (e: 'goExplore'): void
}>()
</script>

<template>
  <section class="ed-container py-16 md:py-24">
    <div class="mb-12">
      <SectionHeader
        numeral="01"
        eyebrow="收藏"
        title="你的城市档案"
        :subtitle="count > 0 ? `${count} 座你心动过的城市` : '一张白纸，等待被填满。'"
      />
    </div>

    <!-- 空状态 -->
    <div v-if="count === 0" class="py-32 text-center">
      <div class="ed-display text-[clamp(64px,12vw,160px)] text-ink-4 leading-[0.88]">
        空 白
      </div>
      <p class="mt-8 ed-quote max-w-md mx-auto">
        去探索一座城，把它的名字与味道留在这里。
      </p>
      <button @click="emit('goExplore')" class="ed-btn ed-btn-outline mt-10">
        前往探索 →
      </button>
    </div>

    <!-- 列表 -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-rule border border-rule">
      <article
        v-for="fav in favorites"
        :key="fav.city"
        class="bg-surface-elevated p-8 group relative cursor-pointer hover:bg-surface-2 transition-colors"
        @click="goCity(fav)"
      >
        <div class="flex items-start justify-between mb-8">
          <span class="ed-eyebrow" style="--before-width: 0;">{{ fav.province || '中国' }}</span>
          <button
            @click.stop="remove(fav.city)"
            class="text-ink-3 hover:text-clay text-caption transition-colors opacity-0 group-hover:opacity-100"
            title="移除"
          >移除</button>
        </div>

        <div class="font-display text-[clamp(40px,5vw,64px)] text-ink leading-none">{{ fav.city }}</div>

        <hr class="ed-rule my-6" />

        <dl class="grid grid-cols-2 gap-4 text-caption">
          <div>
            <dt class="ed-eyebrow mb-1" style="--before-width: 0;">主题</dt>
            <dd class="text-ink-2 font-medium">{{ fav.themeName }}</dd>
          </div>
          <div>
            <dt class="ed-eyebrow mb-1" style="--before-width: 0;">添加于</dt>
            <dd class="text-ink-2 font-medium tabular-nums">{{ formatDate(fav.savedAt) }}</dd>
          </div>
        </dl>

        <div class="mt-6 flex flex-wrap gap-1.5">
          <span
            v-for="(spot, i) in fav.spots.slice(0, 3)"
            :key="i"
            class="text-[11px] text-ink-2 bg-surface-3 px-2 py-1"
          >{{ spot }}</span>
        </div>

        <div class="mt-8 ed-eyebrow text-ink-3 flex items-center justify-between" style="--before-width: 0;">
          <span>查看详情</span>
          <span>→</span>
        </div>
      </article>
    </div>
  </section>
</template>
