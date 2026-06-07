<script setup lang="ts">
import { ref, computed } from 'vue'
import { useCityStore } from '@/stores/cityStore'
import { cityDatabase } from '@/data/cityDatabase'
import { SettingsIcon, DiceIcon } from '@/components/icons'

defineProps<{
  activeTab: string
  openSettings: () => void
  tabs: { key: string; label: string }[]
  onSelectTab: (key: string) => void
}>()

const store = useCityStore()
const searchInput = ref('')
const showSearchPanel = ref(false)

const matched = computed(() => {
  const q = searchInput.value.trim()
  if (!q) return []
  return Object.keys(cityDatabase).filter(c => c.includes(q)).slice(0, 8)
})

function pickCity(name: string) {
  store.setCity(name)
  searchInput.value = ''
  showSearchPanel.value = false
}

function onSearchFocus() {
  showSearchPanel.value = true
}
function onSearchBlur() {
  setTimeout(() => { showSearchPanel.value = false }, 200)
}

function rollCity() {
  store.randomizeCity()
}
</script>

<template>
  <header class="sticky top-0 z-40 bg-surface/85 backdrop-blur-md border-b border-rule">
    <div class="ed-container">
      <div class="flex items-center justify-between h-[68px] gap-6">

        <!-- Brand -->
        <a href="#" class="flex items-center gap-3 group flex-shrink-0">
          <span class="font-display text-[28px] text-ink leading-none tracking-tight">TravelingOut</span>
          <span class="hidden md:inline-block text-[10px] font-semibold tracking-[0.22em] uppercase text-ink-3 border border-rule-strong px-1.5 py-0.5">
            BETA
          </span>
        </a>

        <!-- Tabs (PC) -->
        <nav class="hidden lg:flex items-center h-full">
          <button
            v-for="t in tabs"
            :key="t.key"
            @click="onSelectTab(t.key)"
            class="ed-tab"
            :class="{ 'ed-tab--active': activeTab === t.key }"
          >{{ t.label }}</button>
        </nav>

        <!-- Right tools -->
        <div class="flex items-center gap-3 flex-shrink-0">
          <!-- 搜索 -->
          <div class="relative hidden md:block">
            <input
              v-model="searchInput"
              type="text"
              placeholder="搜索城市..."
              @focus="onSearchFocus"
              @blur="onSearchBlur"
              class="w-[180px] lg:w-[240px] py-2 pl-9 pr-3 bg-transparent border border-rule rounded-full text-[13px] font-sans text-ink placeholder:text-ink-4 focus:outline-none focus:border-ink transition-colors"
            />
            <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <circle cx="11" cy="11" r="8" stroke-width="2"/>
              <line x1="21" y1="21" x2="16.65" y2="16.65" stroke-width="2"/>
            </svg>

            <!-- 搜索建议 -->
            <div
              v-if="showSearchPanel && matched.length"
              class="absolute top-full left-0 right-0 mt-2 bg-surface-elevated border border-rule shadow-lg z-50"
            >
              <button
                v-for="c in matched"
                :key="c"
                @mousedown.prevent="pickCity(c)"
                class="w-full text-left px-4 py-2.5 text-[13px] text-ink hover:bg-surface-2 transition-colors flex items-center justify-between"
              >
                <span>{{ c }}</span>
                <span class="text-[10px] text-ink-3 uppercase tracking-wider">前往</span>
              </button>
            </div>
          </div>

          <!-- 随机 -->
          <button
            @click="rollCity"
            class="w-9 h-9 flex items-center justify-center text-ink-2 hover:text-ink transition-colors"
            title="随机城市"
          >
            <DiceIcon :size="18" />
          </button>

          <!-- 设置 -->
          <button
            @click="openSettings()"
            class="w-9 h-9 flex items-center justify-center text-ink-2 hover:text-ink transition-colors"
            title="AI 设置"
          >
            <SettingsIcon :size="18" />
          </button>

          <!-- 用户占位 -->
          <div class="hidden lg:flex w-9 h-9 rounded-full bg-ink text-surface items-center justify-center font-display text-sm">
            T
          </div>
        </div>
      </div>

      <!-- 移动端 Tab 横向滚动 -->
      <nav class="lg:hidden flex items-center gap-1 h-12 -mb-px no-scrollbar overflow-x-auto border-t border-rule">
        <button
          v-for="t in tabs"
          :key="t.key"
          @click="onSelectTab(t.key)"
          class="ed-tab flex-shrink-0"
          :class="{ 'ed-tab--active': activeTab === t.key }"
        >{{ t.label }}</button>
      </nav>
    </div>
  </header>
</template>
