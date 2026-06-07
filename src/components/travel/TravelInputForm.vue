<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted } from 'vue'
import type { TravelGuideInput, TransportationType, SearchEngineType } from '@/types/ai'
import { getSearchEngines, type SearchEngine } from '@/services/search/client'

const emit = defineEmits<{
  (e: 'submit', input: TravelGuideInput): void
}>()

const props = defineProps<{
  disabled?: boolean
  cityName?: string
  citySpots?: string[]
}>()

const today = new Date()
const todayStr = today.toISOString().split('T')[0]
const defaultEndDate = new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]

const form = reactive<TravelGuideInput>({
  departure: '',
  destination: props.cityName || '',
  attractions: props.citySpots ? [...props.citySpots] : [],
  budget: 3000,
  transportation: 'high_speed_rail',
  days: 3,
  preferences: '',
  travelers: 2,
  startDate: todayStr,
  endDate: defaultEndDate,
  searchEngine: 'auto'
})

const newAttraction = ref('')
const searchEngines = ref<SearchEngine[]>([])
const defaultEngine = ref<SearchEngineType>('auto')

onMounted(async () => {
  try {
    const result = await getSearchEngines()
    searchEngines.value = result.engines
    defaultEngine.value = result.defaultEngine
    form.searchEngine = result.defaultEngine
  } catch {
    searchEngines.value = []
    defaultEngine.value = 'auto'
    form.searchEngine = 'auto'
  }
})

const transportOptions: { value: TransportationType; label: string }[] = [
  { value: 'train', label: '火车' },
  { value: 'high_speed_rail', label: '高铁' },
  { value: 'flight', label: '飞机' },
  { value: 'self_driving', label: '自驾' },
  { value: 'mixed', label: '混合' }
]

const budgetPresets = [
  { value: 1500, label: '经济' },
  { value: 3000, label: '舒适' },
  { value: 5000, label: '品质' },
  { value: 10000, label: '豪华' },
]

const calculatedDays = computed(() => {
  if (form.startDate && form.endDate) {
    const start = new Date(form.startDate)
    const end = new Date(form.endDate)
    const diff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
    return diff > 0 ? diff : 1
  }
  return form.days || 3
})

const holidayInfo = computed(() => {
  if (!form.startDate || !form.endDate) return null
  const start = new Date(form.startDate)
  const end = new Date(form.endDate)
  const warnings: string[] = []
  let hasWeekend = false
  const current = new Date(start)
  while (current <= end) {
    const day = current.getDay()
    if (day === 0 || day === 6) { hasWeekend = true; break }
    current.setDate(current.getDate() + 1)
  }
  if (hasWeekend) warnings.push('行程包含周末，景点可能较拥挤')
  const holidays = [
    { start: '01-01', end: '01-03', name: '元旦' },
    { start: '01-21', end: '01-27', name: '春节' },
    { start: '02-10', end: '02-17', name: '春节' },
    { start: '04-04', end: '04-06', name: '清明节' },
    { start: '05-01', end: '05-05', name: '劳动节' },
    { start: '06-08', end: '06-10', name: '端午节' },
    { start: '09-15', end: '09-17', name: '中秋节' },
    { start: '10-01', end: '10-07', name: '国庆节' }
  ]
  const startMD = form.startDate.slice(5)
  const endMD = form.endDate.slice(5)
  for (const h of holidays) {
    if ((startMD >= h.start && startMD <= h.end) || (endMD >= h.start && endMD <= h.end)) {
      warnings.push(`行程可能与${h.name}假期重叠，建议提前预订`)
      break
    }
  }
  return warnings.length > 0 ? warnings : null
})

watch([() => form.startDate, () => form.endDate], () => { form.days = calculatedDays.value })

const isValid = computed(() =>
  form.departure.trim() &&
  form.destination.trim() &&
  form.attractions.length > 0 &&
  form.budget > 0 &&
  form.travelers && form.travelers > 0
)

const perPerson = computed(() => Math.round(form.budget / (form.travelers || 1)))

function addAttraction() {
  if (newAttraction.value.trim() && !form.attractions.includes(newAttraction.value.trim())) {
    form.attractions.push(newAttraction.value.trim())
    newAttraction.value = ''
  }
}

function removeAttraction(index: number) {
  form.attractions.splice(index, 1)
}

function handleSubmit() {
  if (isValid.value) emit('submit', { ...form, attractions: [...form.attractions] })
}

watch(() => props.cityName, (val) => {
  if (val) form.destination = val
}, { immediate: true })

watch(() => props.citySpots, (val) => {
  if (val && val.length > 0) form.attractions = [...val]
}, { immediate: true })
</script>

<template>
  <form @submit.prevent="handleSubmit" class="space-y-16 travel-guide-form">

    <!-- 章节 — 行程基础 -->
    <section>
      <div class="flex items-baseline justify-between mb-8">
        <h3 class="font-display text-[34px] text-ink leading-none">行程基础</h3>
        <span class="ed-eyebrow">01 / 03</span>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
        <div>
          <label class="ed-label">出发</label>
          <input v-model="form.departure" type="text" class="ed-input text-[20px]" placeholder="北京" aria-label="出发城市" :disabled="disabled" />
        </div>
        <div>
          <label class="ed-label">目的地</label>
          <input v-model="form.destination" type="text" class="ed-input text-[20px]" placeholder="成都" aria-label="目的地城市" :disabled="disabled" />
        </div>

        <div>
          <label class="ed-label">出游人数</label>
          <div class="flex items-center gap-4 mt-2">
            <button
              type="button"
              @click="form.travelers = Math.max(1, (form.travelers || 1) - 1)"
              :disabled="disabled || (form.travelers || 1) <= 1"
              class="w-12 h-12 border border-ink-3 text-ink-2 hover:border-ink hover:text-ink disabled:opacity-30 transition-colors font-display text-2xl"
            >−</button>
            <span class="font-display text-[40px] text-ink leading-none tabular-nums w-14 text-center">{{ form.travelers }}</span>
            <button
              type="button"
              @click="form.travelers = (form.travelers || 1) + 1"
              :disabled="disabled"
              class="w-12 h-12 border border-ink-3 text-ink-2 hover:border-ink hover:text-ink disabled:opacity-30 transition-colors font-display text-2xl"
            >+</button>
            <span class="text-[16px] text-ink-3 ml-1">人</span>
          </div>
        </div>

        <div>
          <label class="ed-label">旅行天数</label>
          <div class="flex items-baseline gap-3 mt-2">
            <span class="font-display text-[40px] text-ink leading-none tabular-nums">{{ calculatedDays }}</span>
            <span class="text-[16px] text-ink-3 uppercase">天 · {{ calculatedDays - 1 }} 晚</span>
          </div>
        </div>

        <div class="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
          <div>
            <label class="ed-label">出发日期</label>
            <input v-model="form.startDate" type="date" :min="todayStr" class="ed-input text-[20px]" aria-label="出发日期" :disabled="disabled" />
          </div>
          <div>
            <label class="ed-label">返程日期</label>
            <input v-model="form.endDate" type="date" :min="form.startDate || todayStr" class="ed-input text-[20px]" aria-label="返程日期" :disabled="disabled" />
          </div>
        </div>

        <div v-if="holidayInfo" class="md:col-span-2 px-5 py-4 bg-surface-2">
          <div class="ed-eyebrow text-clay" style="--before-width: 0;">出行提醒</div>
          <ul class="mt-2 text-body-sm text-ink-2 space-y-1">
            <li v-for="(w, i) in holidayInfo" :key="i">— {{ w }}</li>
          </ul>
        </div>
      </div>
    </section>

    <hr class="ed-rule" />

    <!-- 章节 — 行程偏好 -->
    <section>
      <div class="flex items-baseline justify-between mb-8">
        <h3 class="font-display text-[34px] text-ink leading-none">行程偏好</h3>
        <span class="ed-eyebrow">02 / 03</span>
      </div>

      <div class="space-y-8">
        <div>
          <div class="flex items-baseline justify-between mb-3">
            <label class="ed-label">想去的景点</label>
            <span class="text-caption text-ink-3">{{ form.attractions.length }} 项</span>
          </div>
          <div class="flex gap-3">
            <input
              v-model="newAttraction"
              type="text"
              class="ed-input flex-1 text-[20px]"
              placeholder="输入景点名称，回车添加"
              aria-label="新增景点"
              :disabled="disabled"
              @keyup.enter.prevent="addAttraction"
            />
            <button
              type="button"
              @click="addAttraction"
              :disabled="disabled || !newAttraction.trim()"
              class="ed-btn ed-btn-outline px-6 py-3 text-[14px] disabled:opacity-30"
            >添加</button>
          </div>

          <div v-if="form.attractions.length" class="mt-5 flex flex-wrap gap-2">
            <span
              v-for="(a, i) in form.attractions"
              :key="i"
              class="inline-flex items-center gap-2 px-4 py-2 bg-surface-2 text-[16px] text-ink-2"
            >
              {{ a }}
              <button
                type="button"
                @click="removeAttraction(i)"
                :disabled="disabled"
                class="text-ink-3 hover:text-clay text-base leading-none"
              >×</button>
            </span>
          </div>
          <p v-else class="mt-4 text-caption text-ink-3">添加至少一个景点 — 让 AI 围绕它们规划路线。</p>
        </div>

        <div>
          <label class="ed-label">交通方式</label>
          <div class="grid grid-cols-5 gap-3 mt-2">
            <button
              v-for="o in transportOptions"
              :key="o.value"
              type="button"
              @click="form.transportation = o.value"
              :disabled="disabled"
            class="py-3.5 text-[15px] font-medium transition-colors border"
              :class="form.transportation === o.value
                ? 'border-ink bg-ink text-surface'
                : 'border-rule text-ink-2 hover:border-ink hover:text-ink'"
            >{{ o.label }}</button>
          </div>
        </div>

        <div>
          <label class="ed-label">特殊偏好</label>
          <textarea
            v-model="form.preferences"
            rows="2"
            class="w-full bg-transparent border border-rule px-4 py-4 text-[18px] leading-7 text-ink focus:outline-none focus:border-ink resize-none font-sans"
            placeholder="例：喜欢美食、不想太累、亲子游..."
            aria-label="特殊偏好"
            :disabled="disabled"
          />
        </div>
      </div>
    </section>

    <hr class="ed-rule" />

    <!-- 章节 — 预算 -->
    <section>
      <div class="flex items-baseline justify-between mb-8">
        <h3 class="font-display text-[34px] text-ink leading-none">预算</h3>
        <span class="ed-eyebrow">03 / 03</span>
      </div>

      <div>
        <label class="ed-label">总预算 (人民币)</label>
        <div class="flex items-baseline gap-3 mt-2">
          <span class="font-display text-[40px] text-ink-3">¥</span>
          <input
            v-model.number="form.budget"
            type="number"
            min="500"
            step="500"
            class="ed-input font-display text-[44px] py-2 flex-1"
            aria-label="总预算"
            :disabled="disabled"
          />
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button
            v-for="p in budgetPresets"
            :key="p.value"
            type="button"
            @click="form.budget = p.value"
            :disabled="disabled"
            class="px-4 py-2 text-[15px] font-medium border transition-colors"
            :class="form.budget === p.value
              ? 'border-ink bg-ink text-surface'
              : 'border-rule text-ink-2 hover:border-ink'"
          >{{ p.label }} ¥{{ p.value }}</button>
        </div>
        <p class="mt-3 text-[16px] text-ink-3">人均 ¥{{ perPerson }} · 约合 {{ Math.round(form.budget / calculatedDays) }} / 天</p>
      </div>
    </section>

    <hr class="ed-rule" />

    <!-- 提交 -->
    <div class="flex flex-col gap-3">
      <button
        type="submit"
        :disabled="disabled"
        class="ed-btn ed-btn-primary w-full py-5 text-[16px] disabled:opacity-40"
      >
        <template v-if="!disabled">
          为我生成攻略
          <svg class="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none">
            <path d="M2 8h12M9 3l5 5-5 5" stroke="currentColor" stroke-width="1.5" stroke-linecap="square"/>
          </svg>
        </template>
        <template v-else>
          <span class="w-3.5 h-3.5 border-2 border-surface border-t-transparent rounded-full animate-spin"></span>
          AI 正在规划中…
        </template>
      </button>
      <p v-if="!isValid && !disabled" class="text-caption text-ink-3 text-center">请填写所有必填项</p>
    </div>
  </form>
</template>
