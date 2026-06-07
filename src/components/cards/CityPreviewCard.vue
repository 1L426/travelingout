<script setup lang="ts">
import { ref, onMounted, watch, nextTick, computed } from 'vue'
import { useCityStore, generateBackgroundStyle, get3DMapColors } from '@/stores/cityStore'
import { MapPinIcon, LandmarkIcon, UtensilsIcon } from '@/components/icons'

interface Props {
  width?: number  // 卡片宽度 (px)
  height?: number  // 卡片高度 (px)
  /** 暴露给父组件的 id（便于截图） */
  captureId?: string
}

const props = withDefaults(defineProps<Props>(), {
  width: 380,
  height: 608,
  captureId: undefined,
})

const store = useCityStore()
const canvas = ref<HTMLCanvasElement | null>(null)
const marker = ref<{ x: number; y: number } | null>(null)

const headerHeight = computed(() => Math.round(props.height * 0.5))

const scaleFactor = computed(() => props.width / 380)
const cardRadius = computed(() => Math.max(16, Math.round(28 * scaleFactor.value)))
const watermarkSize = computed(() => Math.round(150 * scaleFactor.value))
const cityTitleSize = computed(() => Math.round(36 * scaleFactor.value))

function calcBounds(coordinates: any): { minLng: number; maxLng: number; minLat: number; maxLat: number } {
  let minLng = 180, maxLng = -180, minLat = 90, maxLat = -90
  const process = (c: any) => {
    if (typeof c[0] === 'number') {
      minLng = Math.min(minLng, c[0]); maxLng = Math.max(maxLng, c[0])
      minLat = Math.min(minLat, c[1]); maxLat = Math.max(maxLat, c[1])
    } else c.forEach(process)
  }
  process(coordinates)
  return { minLng, maxLng, minLat, maxLat }
}

function render3DProvinceOnCanvas(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const feature = store.currentProvinceData
  if (!feature) { marker.value = null; return }
  const coords = feature.geometry.coordinates
  const bounds = calcBounds(coords)
  const depth = 20
  const angleX = 0.75
  const angleY = 0.25
  const polygons: number[][][] = []
  if (feature.geometry.type === 'Polygon') {
    polygons.push(coords[0])
  } else if (feature.geometry.type === 'MultiPolygon') {
    coords.forEach((poly: any) => polygons.push(poly[0]))
  }
  const project = (lng: number, lat: number, z = 0) => {
    const padding = 35
    const scaleX = (w - padding * 2) / (bounds.maxLng - bounds.minLng)
    const scaleY = (h - padding * 2) / (bounds.maxLat - bounds.minLat)
    const scale = Math.min(scaleX, scaleY) * 0.82
    const cx = w / 2
    const cy = h / 2
    const centerLng = (bounds.minLng + bounds.maxLng) / 2
    const centerLat = (bounds.minLat + bounds.maxLat) / 2
    let x = (lng - centerLng) * scale
    let y = -(lat - centerLat) * scale
    const isoX = x - y * angleY
    const isoY = y * angleX - z
    return { x: cx + isoX, y: cy + isoY + 15 }
  }
  const mapColors = get3DMapColors(store.selectedTheme)
  polygons.forEach(ring => {
    for (let i = 0; i < ring.length - 1; i++) {
      const p1 = project(ring[i][0], ring[i][1], 0)
      const p2 = project(ring[i + 1][0], ring[i + 1][1], 0)
      const p3 = project(ring[i + 1][0], ring[i + 1][1], depth)
      const p4 = project(ring[i][0], ring[i][1], depth)
      const cross = (p2.x - p1.x) * (p4.y - p1.y) - (p2.y - p1.y) * (p4.x - p1.x)
      if (cross > 0) {
        ctx.fillStyle = mapColors.side
        ctx.beginPath()
        ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y); ctx.lineTo(p4.x, p4.y); ctx.closePath()
        ctx.fill()
      }
    }
  })
  polygons.forEach(ring => {
    ctx.fillStyle = mapColors.top
    ctx.strokeStyle = mapColors.edge
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ring.forEach((coord: number[], i: number) => {
      const p = project(coord[0], coord[1], depth)
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y)
    })
    ctx.closePath(); ctx.fill(); ctx.stroke()
  })
  if (feature.properties?.center) {
    const center = feature.properties.center
    const pos = project(center[0], center[1], depth + 3)
    marker.value = { x: pos.x, y: pos.y }
  }
}

function renderCanvas() {
  if (!canvas.value) return
  const el = canvas.value
  const ctx = el.getContext('2d')
  if (!ctx) return
  const rect = el.getBoundingClientRect()
  const dpr = window.devicePixelRatio || 1
  el.width = rect.width * dpr
  el.height = rect.height * dpr
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, rect.width, rect.height)
  if (store.currentProvinceData) {
    render3DProvinceOnCanvas(ctx, rect.width, rect.height)
  } else {
    marker.value = null
  }
}

defineExpose({ renderCanvas, canvas })

onMounted(async () => {
  await nextTick()
  renderCanvas()
})

watch(() => store.selectedTheme, () => nextTick(() => renderCanvas()))
watch(() => store.currentProvinceData, () => nextTick(() => renderCanvas()))
watch(() => [props.width, props.height], () => nextTick(() => renderCanvas()))
</script>

<template>
  <div
    :id="captureId"
    class="relative overflow-hidden bg-white"
    :style="{
      width: width + 'px',
      height: height + 'px',
      borderRadius: cardRadius + 'px',
      boxShadow: '0 24px 60px rgba(28, 42, 48, 0.18)',
    }"
  >
    <!-- 3D 地图区域 -->
    <div class="absolute top-0 left-0 right-0 overflow-hidden" :style="{ height: headerHeight + 'px' }">
      <div class="absolute inset-0" :style="{ background: generateBackgroundStyle(store.selectedTheme) }"></div>
      <div
        class="absolute font-black opacity-[0.08] select-none leading-none text-white"
        :style="{
          top: '-' + Math.round(watermarkSize * 0.16) + 'px',
          left: '-' + Math.round(watermarkSize * 0.04) + 'px',
          fontSize: watermarkSize + 'px',
        }"
      >{{ (store.city.charAt(0)) || '城' }}</div>

      <canvas ref="canvas" class="w-full h-full relative z-10" style="display: block;"></canvas>

      <div
        v-if="marker"
        class="absolute z-20"
        :style="{ left: marker.x + 'px', top: marker.y + 'px', transform: 'translate(-50%, -100%)' }"
      >
        <div class="bg-white/95 text-ink font-bold rounded-full shadow-md text-center flex items-center gap-1"
             :style="{
               fontSize: Math.round(12 * scaleFactor) + 'px',
               lineHeight: Math.round(24 * scaleFactor) + 'px',
               height: Math.round(24 * scaleFactor) + 'px',
               padding: '0 ' + Math.round(10 * scaleFactor) + 'px'
             }">
          <MapPinIcon :size="Math.round(14 * scaleFactor)" class="text-clay" />
          {{ store.city }}
        </div>
        <div class="bg-white rounded-full border-clay shadow animate-pulse mx-auto"
             :style="{
               width: Math.round(10 * scaleFactor) + 'px',
               height: Math.round(10 * scaleFactor) + 'px',
               borderWidth: Math.round(3 * scaleFactor) + 'px',
               borderStyle: 'solid',
               marginTop: Math.round(4 * scaleFactor) + 'px'
             }"></div>
      </div>

      <div
        class="absolute z-20"
        :style="{ left: Math.round(20 * scaleFactor) + 'px', bottom: Math.round(20 * scaleFactor) + 'px' }"
      >
        <h2 class="font-black text-white drop-shadow-lg" :style="{ fontSize: cityTitleSize + 'px' }">{{ store.city || '城市' }}</h2>
        <p class="text-white/65 font-medium tracking-[0.2em] uppercase mt-1"
           :style="{ fontSize: Math.round(10 * scaleFactor) + 'px' }">
          CHINA · TRAVEL GUIDE
        </p>
      </div>

      <div
        v-if="store.currentProvince"
        class="absolute bg-white/90 rounded-full z-20 shadow-sm"
        :style="{
          left: Math.round(20 * scaleFactor) + 'px',
          top: Math.round(20 * scaleFactor) + 'px',
          height: Math.round(26 * scaleFactor) + 'px',
          lineHeight: Math.round(26 * scaleFactor) + 'px',
          padding: '0 ' + Math.round(12 * scaleFactor) + 'px',
        }"
      >
        <span class="font-bold text-ink-2" :style="{ fontSize: Math.round(11 * scaleFactor) + 'px' }">{{ store.currentProvince }}</span>
      </div>
    </div>

    <!-- 信息区域 -->
    <div
      class="absolute left-0 right-0 bottom-0 bg-white"
      :style="{ top: headerHeight + 'px', padding: Math.round(20 * scaleFactor) + 'px' }"
    >
      <div :style="{ marginBottom: Math.round(16 * scaleFactor) + 'px' }">
        <div class="flex items-center gap-2" :style="{ marginBottom: Math.round(10 * scaleFactor) + 'px' }">
          <LandmarkIcon :size="Math.round(16 * scaleFactor)" class="text-skyink" />
          <span class="font-bold text-ink" :style="{ fontSize: Math.round(14 * scaleFactor) + 'px' }">必游景点</span>
          <span class="text-ink-3 ml-auto" :style="{ fontSize: Math.round(10 * scaleFactor) + 'px' }">地标 · 网红</span>
        </div>
        <div class="grid grid-cols-3" :style="{ gap: Math.round(6 * scaleFactor) + 'px' }">
          <div
            v-for="(spot, i) in store.spots" :key="i"
            class="text-center truncate"
            :class="i < 3 ? 'bg-surface-2 text-ink-2' : 'bg-clay/12 text-ink-2'"
            :style="{
              padding: Math.round(6 * scaleFactor) + 'px ' + Math.round(4 * scaleFactor) + 'px',
              fontSize: Math.round(10 * scaleFactor) + 'px',
              borderRadius: Math.round(6 * scaleFactor) + 'px'
            }"
          >{{ spot || '...' }}</div>
        </div>
      </div>

      <div class="w-full h-px bg-rule" :style="{ margin: Math.round(10 * scaleFactor) + 'px 0' }"></div>

      <div>
        <div class="flex items-center gap-2" :style="{ marginBottom: Math.round(10 * scaleFactor) + 'px' }">
          <UtensilsIcon :size="Math.round(16 * scaleFactor)" class="text-clay" />
          <span class="font-bold text-ink" :style="{ fontSize: Math.round(14 * scaleFactor) + 'px' }">地道美食</span>
          <span class="text-ink-3 ml-auto" :style="{ fontSize: Math.round(10 * scaleFactor) + 'px' }">名菜 · 小吃</span>
        </div>
        <div class="grid grid-cols-3" :style="{ gap: Math.round(6 * scaleFactor) + 'px' }">
          <div
            v-for="(food, i) in store.foods" :key="i"
            class="text-center truncate"
            :class="i < 3 ? 'bg-surface-2 text-ink-2' : 'bg-sage/12 text-ink-2'"
            :style="{
              padding: Math.round(6 * scaleFactor) + 'px ' + Math.round(4 * scaleFactor) + 'px',
              fontSize: Math.round(10 * scaleFactor) + 'px',
              borderRadius: Math.round(6 * scaleFactor) + 'px'
            }"
          >{{ food || '...' }}</div>
        </div>
      </div>
    </div>
  </div>
</template>
