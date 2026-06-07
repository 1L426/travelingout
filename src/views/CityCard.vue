<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useCityStore } from '@/stores/cityStore'
import { useTravelStore } from '@/stores/travelStore'
import SettingsModal from '@/components/common/SettingsModal.vue'
import TravelAIConfig from '@/components/settings/TravelAIConfig.vue'
import TopNav from '@/components/layout/TopNav.vue'
import EditorialHero from '@/components/layout/EditorialHero.vue'
import MagazineFooter from '@/components/layout/MagazineFooter.vue'
import ExploreTab from '@/components/tabs/ExploreTab.vue'
import GuideTab from '@/components/tabs/GuideTab.vue'
import CustomizeTab from '@/components/tabs/CustomizeTab.vue'
import FavoritesTab from '@/components/tabs/FavoritesTab.vue'
import PosterTab from '@/components/tabs/PosterTab.vue'

const cityStore = useCityStore()
const travelStore = useTravelStore()

const showSettings = ref(false)
const activeTab = ref<'explore' | 'guide' | 'poster' | 'customize' | 'favorites'>('explore')

const tabs = [
  { key: 'explore', label: '城市库' },
  { key: 'guide', label: '攻略' },
  { key: 'poster', label: '海报' },
  { key: 'customize', label: '定制' },
  { key: 'favorites', label: '收藏' },
]

function setTab(k: string) {
  activeTab.value = k as typeof activeTab.value
  // 滚动到 Tab 区
  const el = document.getElementById('tab-anchor')
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

function openSettings() {
  showSettings.value = true
}

onMounted(async () => {
  travelStore.fetchDefaultConfig()
  await cityStore.loadProvinceData(cityStore.currentProvince)
  document.addEventListener('open-ai-settings', openSettings)
  document.addEventListener('go-travel-guide', () => setTab('guide'))
})
</script>

<template>
  <div class="min-h-screen bg-surface">
    <!-- 顶部导航 -->
    <TopNav
      :active-tab="activeTab"
      :tabs="tabs"
      :on-select-tab="setTab"
      :open-settings="openSettings"
    />

    <!-- Hero -->
    <EditorialHero @explore="setTab('explore')" @guide="setTab('guide')" />

    <!-- Tab 区锚点 -->
    <div id="tab-anchor" class="border-t border-rule"></div>

    <!-- Tab 内容 -->
    <main>
      <Transition name="tab" mode="out-in">
        <ExploreTab v-if="activeTab === 'explore'" key="explore" @go-guide="setTab('guide')" />
        <GuideTab v-else-if="activeTab === 'guide'" key="guide" />
        <PosterTab v-else-if="activeTab === 'poster'" key="poster" />
        <CustomizeTab v-else-if="activeTab === 'customize'" key="customize" />
        <FavoritesTab v-else-if="activeTab === 'favorites'" key="favorites" @go-explore="setTab('explore')" />
      </Transition>
    </main>

    <MagazineFooter />

    <!-- AI 设置弹窗 -->
    <SettingsModal :visible="showSettings" title="旅游攻略 AI 设置" @close="showSettings = false">
      <TravelAIConfig />
    </SettingsModal>
  </div>
</template>

<style scoped>
.tab-enter-active,
.tab-leave-active {
  transition: opacity 280ms cubic-bezier(0.16, 1, 0.3, 1), transform 320ms cubic-bezier(0.16, 1, 0.3, 1);
}
.tab-enter-from {
  opacity: 0;
  transform: translateY(12px);
}
.tab-leave-to {
  opacity: 0;
  transform: translateY(-6px);
}
</style>
