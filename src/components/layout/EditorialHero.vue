<script setup lang="ts">
import { computed, ref } from 'vue'
import { useCityStore } from '@/stores/cityStore'
import { cityDatabase, provinces } from '@/data/cityDatabase'
import { homeSceneryImages, homeFoodImages } from '@/data/homeAssets'
import { GlobeIcon, MapPinIcon, UtensilsIcon } from '@/components/icons'

const emit = defineEmits<{
  (e: 'explore'): void
  (e: 'guide'): void
}>()

const store = useCityStore()
const query = ref('')

const allCities = Object.keys(cityDatabase)
const featuredCities = ['北京', '上海', '成都', '西安', '杭州', '重庆', '大理', '拉萨', '香港', '澳门', '三亚', '哈尔滨']

const matchedCities = computed(() => {
  const keyword = query.value.trim()
  if (!keyword) return featuredCities
  return allCities
    .filter(city => {
      const data = cityDatabase[city]
      return city.includes(keyword) || data.province.includes(keyword)
    })
    .slice(0, 12)
})

const stats = computed(() => [
  { label: '城市攻略', value: allCities.length },
  { label: '省级区域', value: provinces.length },
  { label: '景点线索', value: allCities.length * 6 },
  { label: '美食档案', value: allCities.length * 6 },
])

async function pickCity(city: string, next: 'explore' | 'guide' = 'explore') {
  await store.setCity(city)
  if (next === 'guide') {
    emit('guide')
  } else {
    emit('explore')
  }
}

function sceneryCardClass(index: number) {
  if (index === 0) return 'col-span-12 md:col-span-7 row-span-2'
  if (index === 1) return 'col-span-12 md:col-span-5'
  if (index === 2) return 'col-span-6 md:col-span-5'
  return 'col-span-6 md:col-span-6'
}
</script>

<template>
  <section class="relative overflow-hidden bg-[#f8f3ea]">
    <div class="absolute inset-x-0 top-0 h-px bg-rule"></div>
    <div class="ed-container pt-14 md:pt-20 pb-10 md:pb-16">
      <div class="grid grid-cols-1 xl:grid-cols-12 gap-10 xl:gap-14 items-stretch">
        <div class="xl:col-span-6 flex flex-col justify-between min-h-[560px]">
          <div>
            <div class="flex items-center gap-3 mb-8">
              <GlobeIcon :size="20" class="text-clay" />
              <span class="ed-eyebrow" style="--before-width: 0;">世界旅游攻略库</span>
            </div>

            <h1 class="ed-display text-[clamp(48px,7vw,96px)] leading-[1.02] max-w-[720px]">
              世界旅行
              <br />
              <span class="ed-serif italic">从这里出发</span>
            </h1>

            <p class="ed-quote mt-7 max-w-reading text-[18px] md:text-[20px]">
              首页不再只展示单一城市。现在你可以从全部城市档案中搜索目的地，查看真实风景与美食灵感，再进入攻略生成。
            </p>
          </div>

          <div class="mt-10">
            <div class="bg-surface-elevated border border-rule p-4 md:p-5 max-w-2xl">
              <label class="ed-label">搜索城市 / 省份</label>
              <div class="flex gap-3">
                <input
                  v-model="query"
                  type="text"
                  class="ed-input flex-1 text-[18px]"
                  placeholder="输入 北京、云南、香港..."
                />
                <button @click="emit('explore')" class="ed-btn ed-btn-primary px-5 py-3">全部城市</button>
              </div>

              <div class="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  v-for="city in matchedCities"
                  :key="city"
                  @click="pickCity(city, 'guide')"
                  class="group text-left border border-rule bg-surface px-3 py-3 hover:border-ink transition-colors"
                >
                  <span class="block font-display text-[24px] leading-none text-ink">{{ city }}</span>
                  <span class="mt-1 flex items-center gap-1 text-caption text-ink-3">
                    <MapPinIcon :size="12" />
                    {{ cityDatabase[city].province }}
                  </span>
                </button>
              </div>
            </div>

            <div class="mt-8 grid grid-cols-2 md:grid-cols-4 gap-px bg-rule border border-rule max-w-2xl">
              <div v-for="item in stats" :key="item.label" class="bg-surface-elevated p-4">
                <div class="font-display text-[38px] text-ink leading-none tabular-nums">{{ item.value }}</div>
                <div class="ed-eyebrow mt-3" style="--before-width: 0;">{{ item.label }}</div>
              </div>
            </div>
          </div>
        </div>

        <div class="xl:col-span-6 grid grid-cols-12 gap-3 md:gap-4 min-h-[560px]">
          <article
            v-for="(asset, index) in homeSceneryImages"
            :key="asset.src"
            class="relative overflow-hidden bg-ink text-white"
            :class="sceneryCardClass(index)"
          >
            <img :src="asset.src" :alt="asset.title" class="absolute inset-0 h-full w-full object-cover" />
            <div class="absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent"></div>
            <button @click="pickCity(asset.city, 'guide')" class="absolute inset-0 text-left">
              <span class="absolute top-4 left-4 ed-eyebrow text-white/85" style="--before-width: 0;">{{ asset.label }}</span>
              <span class="absolute bottom-4 left-4 right-4">
                <span class="block font-display text-[34px] md:text-[44px] leading-none">{{ asset.city }}</span>
                <span class="block mt-2 text-caption text-white/75">{{ asset.title }} · {{ asset.source }}</span>
              </span>
            </button>
          </article>
        </div>
      </div>

      <div class="mt-12 border-t border-rule pt-8">
        <div class="flex items-center justify-between gap-4 mb-5">
          <div class="flex items-center gap-3">
            <UtensilsIcon :size="18" class="text-clay" />
            <span class="ed-eyebrow" style="--before-width: 0;">真实美食图鉴</span>
          </div>
          <button @click="emit('explore')" class="ed-btn-ghost text-caption">进入城市总览 →</button>
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          <button
            v-for="asset in homeFoodImages"
            :key="asset.src"
            @click="pickCity(asset.city, 'guide')"
            class="group relative aspect-[5/4] overflow-hidden bg-surface-3 text-left"
          >
            <img :src="asset.src" :alt="asset.title" class="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            <div class="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent"></div>
            <span class="absolute bottom-3 left-3 right-3">
              <span class="block font-display text-white text-[28px] leading-none">{{ asset.title }}</span>
              <span class="block mt-1 text-caption text-white/75">{{ asset.city }} · {{ asset.label }}</span>
            </span>
          </button>
        </div>
      </div>
    </div>
  </section>
</template>
