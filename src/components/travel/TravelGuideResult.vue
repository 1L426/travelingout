<script setup lang="ts">
import { ref, computed } from 'vue'
import type { TravelGuideResult, TravelGuideInput } from '@/types/ai'
import PosterGeneratorPanel from './PosterGeneratorPanel.vue'

const props = defineProps<{
  result: TravelGuideResult
  input?: TravelGuideInput
  isLoading?: boolean
  isWebSearchEnabled?: boolean
}>()

const emit = defineEmits<{
  (e: 'iterate', feedback: string): void
  (e: 'back'): void
}>()

const feedbackInput = ref('')
const showCopySuccess = ref(false)

const totalBudget = computed(() => props.result?.budget?.total || 0)

function submitFeedback() {
  if (feedbackInput.value.trim()) {
    emit('iterate', feedbackInput.value.trim())
    feedbackInput.value = ''
  }
}

function generateExportText(): string {
  const r = props.result
  const input = props.input
  let text = ''
  text += `═══════════════════════════════════════\n`
  text += `        ${input?.destination || ''}旅游攻略\n`
  text += `═══════════════════════════════════════\n\n`
  if (input) {
    text += `【基本信息】\n出发地：${input.departure}\n目的地：${input.destination}\n出游人数：${input.travelers || 1} 人\n`
    if (input.startDate && input.endDate) text += `出行日期：${input.startDate} 至 ${input.endDate}\n`
    text += `旅行天数：${input.days || r.schedule.length} 天\n总预算：¥${input.budget}\n\n`
  }
  text += `【日程规划】\n───────\n`
  for (const day of r.schedule) {
    text += `\n第${day.day}天 ${day.date || ''}\n`
    for (const a of day.activities) {
      text += `  ${a.time} ${a.activity}\n    📍 ${a.location}\n`
      if (a.tips) text += `    💡 ${a.tips}\n`
    }
  }
  text += `\n【费用预算】\n───────\n总计：¥${r.budget.total}\n\n`
  if (r.budget.transportation.length) { text += `交通：\n`; for (const i of r.budget.transportation) text += `  • ${i.item}：¥${i.cost}\n` }
  if (r.budget.accommodation.length) { text += `住宿：\n`; for (const i of r.budget.accommodation) text += `  • ${i.item}：¥${i.cost}\n` }
  if (r.budget.food.length) { text += `餐饮：\n`; for (const i of r.budget.food) text += `  • ${i.item}：¥${i.cost}\n` }
  if (r.budget.tickets.length) { text += `门票：\n`; for (const i of r.budget.tickets) text += `  • ${i.item}：¥${i.cost}\n` }
  if (r.budget.savingTips?.length) { text += `\n省钱建议：\n`; for (const t of r.budget.savingTips) text += `  💡 ${t}\n` }
  if (r.food.length) { text += `\n【美食】\n───────\n`; for (const f of r.food) { text += `\n${f.name}（${f.type}）\n  📍 ${f.address}\n  💰 ${f.priceRange}\n  🍽️ ${f.signature.join('、')}\n` } }
  if (r.accommodation.length) { text += `\n【住宿】\n───────\n`; for (const h of r.accommodation) { text += `\n${h.name}（${h.type}）\n  📍 ${h.location}\n  💰 ${h.priceRange}\n  ✨ ${h.features.join('、')}\n`; if (h.bookingTip) text += `  💡 ${h.bookingTip}\n` } }
  if (r.tips?.length) { text += `\n【贴士】\n───────\n`; for (const t of r.tips) text += `  • ${t}\n` }
  text += `\n生成时间：${new Date().toLocaleString('zh-CN')}\n`
  return text
}

function exportAsText() {
  const text = generateExportText()
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${props.input?.destination || '旅游'}攻略_${new Date().toISOString().split('T')[0]}.txt`
  link.click()
  URL.revokeObjectURL(url)
}

async function copyToClipboard() {
  const text = generateExportText()
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
  showCopySuccess.value = true
  setTimeout(() => { showCopySuccess.value = false }, 1800)
}

function scrollTo(id: string) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}
</script>

<template>
  <article class="ed-anim-fade">
    <!-- 顶部操作 -->
    <div class="flex items-center justify-between mb-10 pb-6 border-b border-rule">
      <button @click="emit('back')" class="ed-btn-ghost text-caption">← 返回修改</button>
      <div class="flex items-center gap-3">
        <span class="font-display text-[24px] text-ink tabular-nums">¥{{ totalBudget }}</span>
        <button @click="copyToClipboard" class="ed-btn-ghost text-caption">
          {{ showCopySuccess ? '✓ 已复制' : '复制' }}
        </button>
        <button @click="exportAsText" class="ed-btn ed-btn-outline text-caption py-2 px-4">导出</button>
      </div>
    </div>

    <!-- 锚点导航 -->
    <nav class="sticky top-32 z-10 mb-10 -mx-2 px-2 bg-surface-elevated/80 backdrop-blur-sm py-3 border-b border-rule">
      <div class="flex flex-wrap items-center gap-x-6 gap-y-2 text-caption">
        <span class="ed-eyebrow text-ink-3 mr-2" style="--before-width: 0;">章节</span>
        <button @click="scrollTo('sec-schedule')" class="text-ink-2 hover:text-ink transition-colors">日程</button>
        <button @click="scrollTo('sec-budget')" class="text-ink-2 hover:text-ink transition-colors">预算</button>
        <button @click="scrollTo('sec-food')" class="text-ink-2 hover:text-ink transition-colors">美食</button>
        <button @click="scrollTo('sec-stay')" class="text-ink-2 hover:text-ink transition-colors">住宿</button>
        <button v-if="result.tips?.length" @click="scrollTo('sec-tips')" class="text-ink-2 hover:text-ink transition-colors">贴士</button>
        <button @click="scrollTo('sec-poster')" class="text-ink-2 hover:text-ink transition-colors">海报</button>
      </div>
    </nav>

    <!-- 日程 -->
    <section id="sec-schedule" class="mb-16 scroll-mt-32">
      <div class="flex items-baseline justify-between mb-8">
        <h3 class="font-display text-[36px] text-ink leading-none">日程</h3>
        <span class="ed-eyebrow">{{ result.schedule.length }} 天</span>
      </div>
      <ol class="space-y-12">
        <li v-for="day in result.schedule" :key="day.day" class="grid grid-cols-12 gap-6 border-t border-rule pt-8">
          <div class="col-span-12 md:col-span-3">
            <div class="font-display text-[64px] text-ink leading-none tabular-nums">D{{ day.day }}</div>
            <div v-if="day.date" class="mt-3 text-caption text-ink-3 tabular-nums uppercase tracking-wider">{{ day.date }}</div>
          </div>
          <div class="col-span-12 md:col-span-9 space-y-5">
            <div v-for="(a, ai) in day.activities" :key="ai" class="grid grid-cols-12 gap-4">
              <div class="col-span-3 md:col-span-2">
                <span class="font-display text-ink text-body tabular-nums">{{ a.time }}</span>
              </div>
              <div class="col-span-9 md:col-span-10">
                <div class="ed-serif text-lead text-ink leading-tight">{{ a.activity }}</div>
                <div class="text-caption text-ink-3 mt-1">📍 {{ a.location }}</div>
                <div v-if="a.tips" class="mt-2 text-body-sm text-ink-2 italic leading-relaxed">— {{ a.tips }}</div>
              </div>
            </div>
          </div>
        </li>
      </ol>
    </section>

    <!-- 预算 -->
    <section id="sec-budget" class="mb-16 scroll-mt-32 border-t border-rule pt-10">
      <div class="flex items-baseline justify-between mb-8">
        <h3 class="font-display text-[36px] text-ink leading-none">预算</h3>
        <div class="text-right">
          <div class="font-display text-[44px] text-ink leading-none tabular-nums">¥{{ totalBudget }}</div>
          <div v-if="input?.travelers" class="text-caption text-ink-3 mt-1">人均 ¥{{ Math.round(totalBudget / input.travelers) }}</div>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
        <div v-if="result.budget.transportation.length">
          <h4 class="ed-eyebrow mb-4">交通</h4>
          <dl class="space-y-2 text-body-sm">
            <div v-for="(item, i) in result.budget.transportation" :key="i" class="flex justify-between border-b border-rule py-2">
              <dt class="text-ink-2">{{ item.item }}</dt>
              <dd class="text-ink font-medium tabular-nums">¥{{ item.cost }}</dd>
            </div>
          </dl>
        </div>
        <div v-if="result.budget.accommodation.length">
          <h4 class="ed-eyebrow mb-4">住宿</h4>
          <dl class="space-y-2 text-body-sm">
            <div v-for="(item, i) in result.budget.accommodation" :key="i" class="flex justify-between border-b border-rule py-2">
              <dt class="text-ink-2">{{ item.item }}</dt>
              <dd class="text-ink font-medium tabular-nums">¥{{ item.cost }}</dd>
            </div>
          </dl>
        </div>
        <div v-if="result.budget.food.length">
          <h4 class="ed-eyebrow mb-4">餐饮</h4>
          <dl class="space-y-2 text-body-sm">
            <div v-for="(item, i) in result.budget.food" :key="i" class="flex justify-between border-b border-rule py-2">
              <dt class="text-ink-2">{{ item.item }}</dt>
              <dd class="text-ink font-medium tabular-nums">¥{{ item.cost }}</dd>
            </div>
          </dl>
        </div>
        <div v-if="result.budget.tickets.length">
          <h4 class="ed-eyebrow mb-4">门票</h4>
          <dl class="space-y-2 text-body-sm">
            <div v-for="(item, i) in result.budget.tickets" :key="i" class="flex justify-between border-b border-rule py-2">
              <dt class="text-ink-2">{{ item.item }}</dt>
              <dd class="text-ink font-medium tabular-nums">¥{{ item.cost }}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div v-if="result.budget.savingTips?.length" class="mt-10 bg-surface-2 px-6 py-5">
        <div class="ed-eyebrow mb-3" style="--before-width: 0;">省钱建议</div>
        <ul class="space-y-2 text-body-sm text-ink-2 leading-relaxed">
          <li v-for="(t, i) in result.budget.savingTips" :key="i">— {{ t }}</li>
        </ul>
      </div>
    </section>

    <!-- 美食 -->
    <section id="sec-food" class="mb-16 scroll-mt-32 border-t border-rule pt-10">
      <div class="flex items-baseline justify-between mb-8">
        <h3 class="font-display text-[36px] text-ink leading-none">美食</h3>
        <span class="ed-eyebrow">{{ result.food.length }} 处</span>
      </div>
      <div v-if="result.food.length" class="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
        <article v-for="(f, i) in result.food" :key="i" class="border-t border-rule pt-5">
          <div class="flex items-baseline justify-between mb-2">
            <h4 class="ed-serif text-lead text-ink">{{ f.name }}</h4>
            <span class="text-caption text-ink-3 tabular-nums">{{ f.priceRange }}</span>
          </div>
          <p class="text-caption text-ink-3 mb-3">{{ f.type }} · {{ f.address }}</p>
          <div class="flex flex-wrap gap-2">
            <span v-for="(d, di) in f.signature" :key="di" class="text-[11px] text-ink-2 bg-surface-2 px-2 py-1">{{ d }}</span>
          </div>
        </article>
      </div>
      <p v-else class="text-body-sm text-ink-3">暂无美食推荐</p>
    </section>

    <!-- 住宿 -->
    <section id="sec-stay" class="mb-16 scroll-mt-32 border-t border-rule pt-10">
      <div class="flex items-baseline justify-between mb-8">
        <h3 class="font-display text-[36px] text-ink leading-none">住宿</h3>
        <span class="ed-eyebrow">{{ result.accommodation.length }} 处</span>
      </div>
      <div v-if="result.accommodation.length" class="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
        <article v-for="(h, i) in result.accommodation" :key="i" class="border-t border-rule pt-5">
          <div class="flex items-baseline justify-between mb-2">
            <h4 class="ed-serif text-lead text-ink">{{ h.name }}</h4>
            <span class="text-caption text-ink-3 tabular-nums">{{ h.priceRange }}</span>
          </div>
          <p class="text-caption text-ink-3 mb-3">{{ h.type }} · {{ h.location }}</p>
          <div class="flex flex-wrap gap-2 mb-2">
            <span v-for="(f, fi) in h.features" :key="fi" class="text-[11px] text-ink-2 bg-surface-2 px-2 py-1">{{ f }}</span>
          </div>
          <p v-if="h.bookingTip" class="mt-3 text-body-sm text-ink-2 italic">— {{ h.bookingTip }}</p>
        </article>
      </div>
      <p v-else class="text-body-sm text-ink-3">暂无住宿推荐</p>
    </section>

    <!-- 贴士 -->
    <section v-if="result.tips?.length || result.holidayWarnings?.length" id="sec-tips" class="mb-16 scroll-mt-32 border-t border-rule pt-10">
      <h3 class="font-display text-[36px] text-ink leading-none mb-8">贴士</h3>

      <div v-if="result.tips?.length" class="mb-8">
        <h4 class="ed-eyebrow mb-4">旅行</h4>
        <ul class="space-y-2 text-body-sm text-ink-2 leading-relaxed max-w-reading">
          <li v-for="(t, i) in result.tips" :key="i">— {{ t }}</li>
        </ul>
      </div>

      <div v-if="result.holidayWarnings?.length">
        <h4 class="ed-eyebrow text-clay mb-4">提醒</h4>
        <ul class="space-y-2 text-body-sm text-ink-2 leading-relaxed max-w-reading">
          <li v-for="(w, i) in result.holidayWarnings" :key="i">— {{ w }}</li>
        </ul>
      </div>
    </section>

    <!-- 数据来源 -->
    <footer class="border-t border-rule pt-6 mb-12">
      <div class="flex items-center justify-between text-caption text-ink-3 flex-wrap gap-2">
        <span class="ed-eyebrow" style="--before-width: 0;">
          {{ isWebSearchEnabled ? '联网搜索' : '模型知识' }}
        </span>
        <span v-if="result.dataTimestamp" class="tabular-nums">数据时间 · {{ result.dataTimestamp }}</span>
      </div>
      <div v-if="result.sources?.length" class="mt-2 text-caption text-ink-3">
        来源：{{ result.sources.slice(0, 3).join(' · ') }}
      </div>
    </footer>

    <section id="sec-poster" class="scroll-mt-32">
      <PosterGeneratorPanel embedded />
    </section>

    <!-- 迭代修改 -->
    <section class="border-t border-rule pt-8">
      <h4 class="ed-eyebrow mb-4">不满意？告诉我们如何修改</h4>
      <div class="flex gap-3">
        <input
          v-model="feedbackInput"
          type="text"
          class="ed-input flex-1"
          placeholder="例：预算再低一些，行程慢一点..."
          :disabled="isLoading"
          @keyup.enter="submitFeedback"
        />
        <button
          @click="submitFeedback"
          :disabled="isLoading || !feedbackInput.trim()"
          class="ed-btn ed-btn-primary text-caption py-2 px-5 disabled:opacity-40"
        >
          <span v-if="!isLoading">修改</span>
          <span v-else class="w-3.5 h-3.5 border-2 border-surface border-t-transparent rounded-full animate-spin"></span>
        </button>
      </div>
    </section>
  </article>
</template>
