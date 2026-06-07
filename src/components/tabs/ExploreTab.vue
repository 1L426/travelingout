<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useCityStore, generateBackgroundStyle } from '@/stores/cityStore'
import { cityDatabase, provinces, type CityData } from '@/data/cityDatabase'
import { cityCoordinates } from '@/data/cityCoordinates'
import SectionHeader from '@/components/layout/SectionHeader.vue'
import ChinaCityMap from '@/components/maps/ChinaCityMap.vue'
import { LandmarkIcon, UtensilsIcon } from '@/components/icons'

const emit = defineEmits<{
  (e: 'goGuide'): void
}>()

const store = useCityStore()
const query = ref('')
const activeProvince = ref('全部')

const allCities = Object.entries(cityDatabase)
const searchKeyword = computed(() => query.value.trim())
const representativeCityByProvince = computed(() => {
  const representatives = new Map<string, [string, CityData]>()
  allCities.forEach(([city, data]) => {
    if (!representatives.has(data.province)) {
      representatives.set(data.province, [city, data])
    }
  })
  return representatives
})

const filteredCities = computed(() => {
  const keyword = searchKeyword.value
  return allCities
    .filter(([city, data]) => activeProvince.value === '全部' || data.province === activeProvince.value || city === activeProvince.value)
    .filter(([city, data]) => !keyword || city.includes(keyword) || data.province.includes(keyword))
})

const visibleProvinceNames = computed(() => new Set(filteredCities.value.map(([, data]) => data.province)))

const focusedCity = computed(() => {
  const keyword = searchKeyword.value
  if (keyword && cityDatabase[keyword]) return keyword
  return filteredCities.value.length === 1 ? filteredCities.value[0][0] : ''
})

const focusedProvince = computed(() => {
  if (focusedCity.value) return cityDatabase[focusedCity.value].province
  if (activeProvince.value !== '全部') return activeProvince.value

  const keyword = searchKeyword.value
  if (!keyword) return ''
  const compactKeyword = compactRegionName(keyword)
  return provinces.find(province => province.includes(keyword) || compactRegionName(province) === compactKeyword) || ''
})

const mapCities = computed(() => {
  const keyword = searchKeyword.value
  if (keyword && cityDatabase[keyword]) {
    return [toMapCity(keyword, cityDatabase[keyword])]
  }

  const shouldShowProvinceCities = activeProvince.value !== '全部' || (Boolean(focusedProvince.value) && visibleProvinceNames.value.size === 1)

  if (shouldShowProvinceCities) {
    return filteredCities.value.map(([city, data]) => toMapCity(city, data))
  }

  return [...visibleProvinceNames.value].flatMap(province => {
    const representative = representativeCityByProvince.value.get(province)
    return representative ? [representative] : []
  }).map(([city, data]) => toMapCity(city, data))
})

const cityIndex = computed(() => {
  const idx = Object.keys(cityDatabase).indexOf(store.city)
  return idx >= 0 ? String(idx + 1).padStart(3, '0') : '--'
})

const accentStyle = computed(() => ({
  background: generateBackgroundStyle(store.selectedTheme),
}))

const landmarks = computed(() => store.spots.slice(0, 3))
const trendy = computed(() => store.spots.slice(3, 6))
const foods = computed(() => store.foods)

watch(activeProvince, () => {
  query.value = ''
})

async function selectCity(city: string, openGuide = false) {
  await store.setCity(city)
  if (openGuide) emit('goGuide')
}

function compactRegionName(value: string) {
  return value.replace(/(特别行政区|壮族自治区|回族自治区|维吾尔自治区|自治区|省|市)$/u, '')
}

function toMapCity(city: string, data: CityData) {
  const representative = representativeCityByProvince.value.get(data.province)

  return {
    city,
    province: data.province,
    spots: data.spots,
    center: cityCoordinates[city],
    isRepresentative: representative?.[0] === city,
  }
}
</script>

<template>
  <div>
    <section class="ed-container py-16 md:py-24">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div class="lg:col-span-4">
          <SectionHeader
            numeral="01"
            eyebrow="城市总览"
            title="全部目的地"
            :subtitle="`${Object.keys(cityDatabase).length} 座城市 · ${provinces.length} 个省级区域`"
          />

          <div class="mt-10 space-y-5">
            <div>
              <label class="ed-label">搜索城市</label>
              <input v-model="query" class="ed-input" type="text" placeholder="北京 / 四川 / 香港..." />
            </div>
            <div>
              <label class="ed-label">区域筛选</label>
              <select v-model="activeProvince" class="ed-input">
                <option value="全部">全部</option>
                <option v-for="province in provinces" :key="province" :value="province">{{ province }}</option>
              </select>
            </div>
          </div>
        </div>

        <div class="lg:col-span-8">
          <ChinaCityMap
            :cities="mapCities"
            :selected-city="store.city"
            :focus-province="focusedProvince"
            :focus-city="focusedCity"
            :search-keyword="searchKeyword"
            @select="selectCity"
            @open-guide="city => selectCity(city, true)"
          />
        </div>
      </div>
    </section>

    <section class="ed-container py-16 md:py-24 border-t border-rule">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div class="lg:col-span-4">
          <SectionHeader
            numeral="02"
            eyebrow="当前城市档案"
            :title="store.city"
            :subtitle="store.currentProvince || '中国'"
          />
          <button @click="emit('goGuide')" class="ed-btn ed-btn-primary mt-8">
            生成这座城的攻略
          </button>
        </div>

        <div class="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-px bg-rule border border-rule">
          <div class="md:col-span-2 min-h-[320px] relative overflow-hidden" :style="accentStyle">
            <div class="absolute inset-0 bg-gradient-to-br from-white/15 via-transparent to-ink/30"></div>
            <div class="absolute inset-0 flex flex-col justify-between p-8">
              <span class="font-display text-white/80 tracking-[0.18em]">N°{{ cityIndex }}</span>
              <div>
                <div class="font-display text-white text-[clamp(58px,8vw,96px)] leading-none">{{ store.city }}</div>
                <div class="mt-3 text-caption text-white/75 uppercase tracking-[0.22em]">
                  {{ store.selectedTheme.name }} · Travel Guide
                </div>
              </div>
            </div>
          </div>

          <div class="bg-surface-elevated p-6 flex flex-col justify-between">
            <div>
              <LandmarkIcon :size="20" class="text-skyink mb-4" />
              <h4 class="font-display text-[30px] text-ink leading-none">必游</h4>
            </div>
            <div class="space-y-2">
              <p v-for="spot in [...landmarks, ...trendy]" :key="spot" class="text-body-sm text-ink-2 border-b border-rule pb-2">{{ spot }}</p>
            </div>
          </div>

          <div class="md:col-span-3 bg-surface-elevated p-6">
            <div class="flex items-center justify-between mb-5">
              <div class="flex items-center gap-3">
                <UtensilsIcon :size="18" class="text-clay" />
                <h4 class="font-display text-[30px] text-ink leading-none">地道味</h4>
              </div>
              <span class="ed-eyebrow" style="--before-width: 0;">{{ foods.length }} 道</span>
            </div>
            <div class="grid grid-cols-2 md:grid-cols-6 gap-2">
              <span v-for="food in foods" :key="food" class="bg-surface-2 px-3 py-2 text-body-sm text-ink-2 text-center">
                {{ food }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
