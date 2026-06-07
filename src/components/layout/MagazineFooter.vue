<script setup lang="ts">
import { useCityStore } from '@/stores/cityStore'
const store = useCityStore()
</script>

<template>
  <footer class="border-t border-rule mt-32">
    <div class="ed-container py-16">
      <div class="grid grid-cols-1 md:grid-cols-12 gap-8">
        <!-- 品牌叙事 -->
        <div class="md:col-span-5">
          <div class="font-display text-[40px] text-ink leading-none">TravelingOut</div>
          <p class="mt-4 text-body text-ink-2 max-w-md leading-relaxed">
            一份关于中国旅行的编辑式名片与攻略生成器。
            <br />为每一座城市，留下属于你的纪念。
          </p>
          <div class="mt-6 flex items-center gap-2 text-caption text-ink-3">
            <span class="w-2 h-2 rounded-full bg-sage animate-pulse"></span>
            <span>v1.0 · 持续更新中</span>
          </div>
        </div>

        <!-- 数据指标 -->
        <div class="md:col-span-3">
          <h4 class="ed-eyebrow mb-6">数据</h4>
          <dl class="space-y-4 font-display text-ink">
            <div>
              <dt class="text-caption text-ink-3 font-sans tracking-wider uppercase">城市</dt>
              <dd class="text-[32px] leading-none tabular-nums">{{ store.cityCount }}</dd>
            </div>
            <div>
              <dt class="text-caption text-ink-3 font-sans tracking-wider uppercase">省份</dt>
              <dd class="text-[32px] leading-none tabular-nums">{{ store.provinceCount }}</dd>
            </div>
          </dl>
        </div>

        <!-- 链接 -->
        <div class="md:col-span-2">
          <h4 class="ed-eyebrow mb-6">关于</h4>
          <ul class="space-y-3 text-body-sm text-ink-2">
            <li><a href="#" class="hover:text-ink transition-colors">设计哲学</a></li>
            <li><a href="#" class="hover:text-ink transition-colors">数据来源</a></li>
            <li><a href="#" class="hover:text-ink transition-colors">隐私协议</a></li>
            <li><a href="#" class="hover:text-ink transition-colors">联系我们</a></li>
          </ul>
        </div>

        <!-- 灵感 -->
        <div class="md:col-span-2">
          <h4 class="ed-eyebrow mb-6">灵感</h4>
          <ul class="space-y-3 text-body-sm text-ink-2">
            <li><a href="#" class="hover:text-ink transition-colors">慢游手记</a></li>
            <li><a href="#" class="hover:text-ink transition-colors">城市档案</a></li>
            <li><a href="#" class="hover:text-ink transition-colors">行者故事</a></li>
          </ul>
        </div>
      </div>

      <div class="mt-16 pt-8 border-t border-rule flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <p class="text-caption text-ink-3">© 2026 TravelingOut · Made with care.</p>
        <p class="ed-eyebrow text-ink-4">CHINA · TRAVEL EDITORIAL</p>
      </div>
    </div>
  </footer>
</template>
