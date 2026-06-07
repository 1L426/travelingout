<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

interface CityMapItem {
  city: string
  province: string
  spots: string[]
  center?: Coordinate
  isRepresentative?: boolean
}

type Coordinate = [number, number]

interface GeoBounds {
  minLng: number
  maxLng: number
  minLat: number
  maxLat: number
}

interface ProvinceIndexEntry {
  file: string
  center: Coordinate
  adcode: number
}

type ProvinceIndex = Record<string, ProvinceIndexEntry>

interface GeoFeature {
  type: 'Feature'
  properties: {
    name?: string
  }
  geometry: {
    type: 'Polygon' | 'MultiPolygon'
    coordinates: unknown
  }
}

interface GeoFeatureCollection {
  type: 'FeatureCollection'
  features: GeoFeature[]
}

interface ProvinceFeature {
  province: string
  feature: GeoFeature
  center: Coordinate
  bounds: GeoBounds
}

interface ProvinceMeta {
  center: Coordinate
  bounds: GeoBounds
}

interface ProvincePath {
  province: string
  d: string
  name?: string
}

interface CityPoint extends CityMapItem {
  x: number
  y: number
  labelX: number
  labelY: number
  anchor: 'start' | 'end'
  isSelected: boolean
  isFocused: boolean
  isRepresentative: boolean
  isHighlighted: boolean
  showLabel: boolean
}

interface PanState {
  x: number
  y: number
}

interface DragState {
  pointerId: number
  startX: number
  startY: number
  originX: number
  originY: number
}

const props = defineProps<{
  cities: CityMapItem[]
  selectedCity: string
  focusProvince?: string
  focusCity?: string
  searchKeyword?: string
}>()

const emit = defineEmits<{
  (e: 'select', city: string): void
  (e: 'openGuide', city: string): void
}>()

const VIEWBOX_WIDTH = 980
const VIEWBOX_HEIGHT = 720
const VIEWBOX_PADDING = 12
const DEFAULT_ZOOM = 1.16
const FOCUS_ZOOM = 1.12

const DEFAULT_BOUNDS: GeoBounds = {
  minLng: 73,
  maxLng: 135,
  minLat: 18,
  maxLat: 54,
}

const defaultLabelCities = new Set([
  '北京',
  '上海',
  '广州',
  '深圳',
  '成都',
  '重庆',
  '西安',
  '杭州',
  '武汉',
  '南京',
  '天津',
  '香港',
  '澳门',
  '台北',
  '哈尔滨',
  '乌鲁木齐',
  '拉萨',
])

const provinceFeatures = ref<ProvinceFeature[]>([])
const provinceDetailFeatures = ref<Record<string, GeoFeature[]>>({})
const provinceMeta = ref<Record<string, ProvinceMeta>>({})
const mapBounds = ref<GeoBounds>(DEFAULT_BOUNDS)
const manualZoom = ref(1)
const pan = ref<PanState>({ x: 0, y: 0 })
const dragState = ref<DragState | null>(null)
const mapCanvas = ref<SVGSVGElement | null>(null)
const isLoading = ref(true)
const loadError = ref('')

const isFocusedMap = computed(() => Boolean(props.focusProvince))
const visibleProvinceCount = computed(() => new Set(props.cities.map(item => item.province)).size)
const selectedCityData = computed(() => props.cities.find(item => item.city === props.selectedCity))
const focusedCityData = computed(() => props.cities.find(item => item.city === props.focusCity) ?? selectedCityData.value)

const activeCaption = computed(() => {
  if (props.focusCity && props.focusProvince) return `${props.focusProvince} · ${props.focusCity}`
  if (props.focusProvince) return props.focusProvince
  if (props.searchKeyword) return `筛选：${props.searchKeyword}`
  return `${visibleProvinceCount.value} 个省级区域`
})

const displayBounds = computed(() => {
  const meta = props.focusProvince ? provinceMeta.value[props.focusProvince] : undefined
  return meta ? expandBounds(meta.bounds, 0.1) : mapBounds.value
})

const displayFeatures = computed(() => {
  if (!props.focusProvince) return provinceFeatures.value
  const matched = provinceFeatures.value.filter(item => item.province === props.focusProvince)
  return matched.length ? matched : provinceFeatures.value
})

const provincePaths = computed<ProvincePath[]>(() => {
  return displayFeatures.value.flatMap(item =>
    geometryToPaths(item.feature.geometry, displayBounds.value).map(d => ({
      province: item.province,
      d,
    })),
  )
})

const detailPaths = computed<ProvincePath[]>(() => {
  if (!props.focusProvince) return []

  const features = provinceDetailFeatures.value[props.focusProvince] ?? []

  return features.flatMap(item =>
    geometryToPaths(item.geometry, displayBounds.value).map(d => ({
      province: props.focusProvince ?? '',
      name: item.properties.name,
      d,
    })),
  )
})

const baseZoom = computed(() => isFocusedMap.value ? FOCUS_ZOOM : DEFAULT_ZOOM)
const mapTransform = computed(() => {
  const zoom = baseZoom.value * manualZoom.value
  const centerX = VIEWBOX_WIDTH / 2
  const centerY = VIEWBOX_HEIGHT / 2
  return `translate(${centerX + pan.value.x} ${centerY + pan.value.y}) scale(${zoom}) translate(${-centerX} ${-centerY})`
})

const zoomLabel = computed(() => `${Math.round(baseZoom.value * manualZoom.value * 100)}%`)

const cityPoints = computed<CityPoint[]>(() => {
  const shouldLabelAll = isFocusedMap.value || props.cities.length <= 40

  const points = props.cities.map(item => {
    const coordinate = item.center ?? provinceMeta.value[item.province]?.center ?? centerFromBounds(displayBounds.value)
    const [lng, lat] = coordinate
    const projected = project(lng, lat, displayBounds.value)
    const anchor: CityPoint['anchor'] = projected.x > VIEWBOX_WIDTH - 140 ? 'end' : 'start'
    const isSelected = item.city === props.selectedCity
    const isFocused = item.city === props.focusCity
    const isRepresentative = Boolean(item.isRepresentative)
    const isHighlighted = isSelected || isFocused || isRepresentative

    return {
      ...item,
      x: projected.x,
      y: projected.y,
      labelX: projected.x + (anchor === 'end' ? -10 : 10),
      labelY: projected.y - 22,
      anchor,
      isSelected,
      isFocused,
      isRepresentative,
      isHighlighted,
      showLabel: shouldLabelAll || isSelected || isFocused || defaultLabelCities.has(item.city),
    }
  })

  return points.sort((a, b) =>
    Number(a.showLabel) - Number(b.showLabel)
    || Number(a.isRepresentative) - Number(b.isRepresentative)
    || Number(a.isSelected || a.isFocused) - Number(b.isSelected || b.isFocused),
  )
})

watch(
  () => [props.focusProvince, props.focusCity, props.searchKeyword],
  () => {
    manualZoom.value = 1
    pan.value = { x: 0, y: 0 }
  },
)

watch(
  () => props.focusProvince,
  province => {
    if (province) void loadProvinceDetail(province)
  },
)

onMounted(() => {
  void loadChinaMap()
  if (props.focusProvince) void loadProvinceDetail(props.focusProvince)
})

onBeforeUnmount(() => {
  removePanListeners()
})

async function loadChinaMap() {
  isLoading.value = true
  loadError.value = ''

  try {
    const indexResponse = await fetch('/provinces/index.json')
    if (!indexResponse.ok) throw new Error('province index failed')

    const index = await indexResponse.json() as ProvinceIndex
    const features = await Promise.all(
      Object.entries(index).map(async ([province, entry]) => {
        const response = await fetch(encodeURI(`/${entry.file}`))
        if (!response.ok) throw new Error(`${province} map failed`)

        const feature = await response.json() as GeoFeature
        const coordinates: Coordinate[] = []
        collectCoordinates(feature.geometry.coordinates, coordinates)

        return {
          province,
          feature,
          center: entry.center,
          bounds: calculateBounds(coordinates),
        }
      }),
    )

    provinceFeatures.value = features
    mapBounds.value = expandBounds(mergeBounds(features.map(item => item.bounds)), 0.04)
    provinceMeta.value = Object.fromEntries(
      features.map(item => [item.province, { center: item.center, bounds: item.bounds }]),
    )
  } catch {
    loadError.value = '地图数据加载失败'
  } finally {
    isLoading.value = false
  }
}

async function loadProvinceDetail(province: string) {
  if (provinceDetailFeatures.value[province]) return

  try {
    const response = await fetch(encodeURI(`/provinces/details/${province}.json`))
    if (!response.ok) return

    const collection = await response.json() as GeoFeatureCollection
    provinceDetailFeatures.value = {
      ...provinceDetailFeatures.value,
      [province]: collection.features ?? [],
    }
  } catch {
    // Province detail lines are decorative; keep the map usable if a file is unavailable.
  }
}

function handleWheel(event: WheelEvent) {
  const nextZoom = manualZoom.value + (event.deltaY < 0 ? 0.14 : -0.14)
  manualZoom.value = clamp(nextZoom, 0.7, 3.2)
}

function resetZoom() {
  manualZoom.value = 1
  pan.value = { x: 0, y: 0 }
}

function startPan(event: PointerEvent) {
  if (event.button !== 0) return
  const target = event.target as Element
  if (target.closest('.city-node') || target.closest('.map-control')) return

  event.preventDefault()
  removePanListeners()
  try {
    mapCanvas.value?.setPointerCapture(event.pointerId)
  } catch {
    // Window-level listeners below keep dragging working even without pointer capture.
  }

  dragState.value = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    originX: pan.value.x,
    originY: pan.value.y,
  }

  window.addEventListener('pointermove', movePan)
  window.addEventListener('pointerup', endPan)
  window.addEventListener('pointercancel', endPan)
}

function movePan(event: PointerEvent) {
  if (!dragState.value || dragState.value.pointerId !== event.pointerId) return
  event.preventDefault()

  const rect = mapCanvas.value?.getBoundingClientRect()
  const unitX = rect ? VIEWBOX_WIDTH / rect.width : 1
  const unitY = rect ? VIEWBOX_HEIGHT / rect.height : 1

  pan.value = {
    x: dragState.value.originX + (event.clientX - dragState.value.startX) * unitX,
    y: dragState.value.originY + (event.clientY - dragState.value.startY) * unitY,
  }
}

function endPan(event: PointerEvent) {
  if (!dragState.value || dragState.value.pointerId !== event.pointerId) return
  try {
    mapCanvas.value?.releasePointerCapture(event.pointerId)
  } catch {
    // The pointer may already be released when the mouse leaves the SVG.
  }

  dragState.value = null
  removePanListeners()
}

function removePanListeners() {
  window.removeEventListener('pointermove', movePan)
  window.removeEventListener('pointerup', endPan)
  window.removeEventListener('pointercancel', endPan)
}

function cancelPan() {
  dragState.value = null
  removePanListeners()
}

function geometryToPaths(geometry: GeoFeature['geometry'], bounds: GeoBounds): string[] {
  if (geometry.type === 'Polygon' && Array.isArray(geometry.coordinates)) {
    return [ringsToPath(geometry.coordinates, bounds)]
  }

  if (geometry.type === 'MultiPolygon' && Array.isArray(geometry.coordinates)) {
    return geometry.coordinates
      .map(polygon => ringsToPath(polygon, bounds))
      .filter(Boolean)
  }

  return []
}

function ringsToPath(rings: unknown, bounds: GeoBounds): string {
  if (!Array.isArray(rings)) return ''

  return rings
    .map(ring => ringToPath(ring, bounds))
    .filter(Boolean)
    .join(' ')
}

function ringToPath(ring: unknown, bounds: GeoBounds): string {
  if (!Array.isArray(ring)) return ''

  const commands = ring
    .filter(isCoordinate)
    .map(([lng, lat], index) => {
      const point = project(lng, lat, bounds)
      const command = index === 0 ? 'M' : 'L'
      return `${command}${point.x.toFixed(1)} ${point.y.toFixed(1)}`
    })

  return commands.length > 2 ? `${commands.join(' ')} Z` : ''
}

function collectCoordinates(value: unknown, output: Coordinate[]) {
  if (isCoordinate(value)) {
    output.push(value)
    return
  }

  if (Array.isArray(value)) {
    value.forEach(item => collectCoordinates(item, output))
  }
}

function isCoordinate(value: unknown): value is Coordinate {
  return Array.isArray(value)
    && typeof value[0] === 'number'
    && typeof value[1] === 'number'
}

function calculateBounds(coordinates: Coordinate[]): GeoBounds {
  if (coordinates.length === 0) return DEFAULT_BOUNDS

  return coordinates.reduce<GeoBounds>((bounds, [lng, lat]) => ({
    minLng: Math.min(bounds.minLng, lng),
    maxLng: Math.max(bounds.maxLng, lng),
    minLat: Math.min(bounds.minLat, lat),
    maxLat: Math.max(bounds.maxLat, lat),
  }), {
    minLng: 180,
    maxLng: -180,
    minLat: 90,
    maxLat: -90,
  })
}

function mergeBounds(boundsList: GeoBounds[]): GeoBounds {
  if (boundsList.length === 0) return DEFAULT_BOUNDS

  return boundsList.reduce<GeoBounds>((bounds, item) => ({
    minLng: Math.min(bounds.minLng, item.minLng),
    maxLng: Math.max(bounds.maxLng, item.maxLng),
    minLat: Math.min(bounds.minLat, item.minLat),
    maxLat: Math.max(bounds.maxLat, item.maxLat),
  }), {
    minLng: 180,
    maxLng: -180,
    minLat: 90,
    maxLat: -90,
  })
}

function expandBounds(bounds: GeoBounds, ratio: number): GeoBounds {
  const lngPadding = Math.max((bounds.maxLng - bounds.minLng) * ratio, 0.25)
  const latPadding = Math.max((bounds.maxLat - bounds.minLat) * ratio, 0.2)

  return {
    minLng: bounds.minLng - lngPadding,
    maxLng: bounds.maxLng + lngPadding,
    minLat: bounds.minLat - latPadding,
    maxLat: bounds.maxLat + latPadding,
  }
}

function project(lng: number, lat: number, bounds: GeoBounds) {
  const lngRange = Math.max(bounds.maxLng - bounds.minLng, 1)
  const latRange = Math.max(bounds.maxLat - bounds.minLat, 1)
  const scale = Math.min(
    (VIEWBOX_WIDTH - VIEWBOX_PADDING * 2) / lngRange,
    (VIEWBOX_HEIGHT - VIEWBOX_PADDING * 2) / latRange,
  )
  const mapWidth = lngRange * scale
  const mapHeight = latRange * scale
  const offsetX = (VIEWBOX_WIDTH - mapWidth) / 2
  const offsetY = (VIEWBOX_HEIGHT - mapHeight) / 2

  return {
    x: offsetX + (lng - bounds.minLng) * scale,
    y: offsetY + (bounds.maxLat - lat) * scale,
  }
}

function centerFromBounds(bounds: GeoBounds): Coordinate {
  return [
    (bounds.minLng + bounds.maxLng) / 2,
    (bounds.minLat + bounds.maxLat) / 2,
  ]
}

function clamp(value: number, min: number, max: number) {
  if (min >= max) return (min + max) / 2
  return Math.min(Math.max(value, min), max)
}

function selectCity(city: string) {
  emit('select', city)
}

function openGuide(city: string) {
  emit('openGuide', city)
}
</script>

<template>
  <div
    class="china-city-map relative min-h-[760px] overflow-hidden border border-rule bg-surface-elevated"
    :class="{ 'china-city-map--focused': isFocusedMap, 'china-city-map--dragging': dragState }"
    @wheel.prevent="handleWheel"
  >
    <div class="pointer-events-none absolute inset-0 opacity-80"></div>

    <div class="absolute left-4 top-4 z-10 max-w-[260px] border border-rule bg-surface/90 px-4 py-3 backdrop-blur-sm md:left-6 md:top-6">
      <div class="ed-eyebrow mb-2" style="--before-width: 0;">{{ isFocusedMap ? '区域聚焦' : '中国地图' }}</div>
      <div class="font-display text-[30px] leading-none text-ink">{{ props.cities.length }} 个城市点</div>
      <p class="mt-2 text-caption text-ink-3">{{ activeCaption }}</p>
      <p v-if="focusedCityData" class="mt-3 text-body-sm text-ink-2">
        当前：{{ focusedCityData.province }} · {{ focusedCityData.city }}
      </p>
    </div>

    <div class="map-control absolute right-4 top-4 z-10 flex items-center border border-rule bg-surface/90 text-caption text-ink-2 backdrop-blur-sm md:right-6 md:top-6">
      <button type="button" class="map-zoom-button" aria-label="缩小地图" @click="manualZoom = clamp(manualZoom - 0.18, 0.7, 3.2)">−</button>
      <button type="button" class="map-zoom-value" aria-label="重置地图缩放" @click="resetZoom">{{ zoomLabel }}</button>
      <button type="button" class="map-zoom-button" aria-label="放大地图" @click="manualZoom = clamp(manualZoom + 0.18, 0.7, 3.2)">+</button>
    </div>

    <svg
      ref="mapCanvas"
      class="map-canvas relative z-0"
      :viewBox="`0 0 ${VIEWBOX_WIDTH} ${VIEWBOX_HEIGHT}`"
      role="img"
      aria-label="中国城市点位地图"
      @pointerdown="startPan"
      @pointermove="movePan"
      @pointerup="endPan"
      @pointercancel="endPan"
      @lostpointercapture="cancelPan"
    >
      <defs>
        <linearGradient id="provinceFaceGradient" x1="15%" y1="0%" x2="82%" y2="100%">
          <stop offset="0%" stop-color="#f7ead8" />
          <stop offset="52%" stop-color="#eadac0" />
          <stop offset="100%" stop-color="#d8c39d" />
        </linearGradient>
        <linearGradient id="focusedProvinceFaceGradient" x1="12%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stop-color="#f9edd9" />
          <stop offset="46%" stop-color="#ead7b8" />
          <stop offset="100%" stop-color="#ceb180" />
        </linearGradient>
        <filter id="cityMapShadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="-7" dy="12" stdDeviation="10" flood-color="#8d744f" flood-opacity="0.22" />
          <feDropShadow dx="0" dy="18" stdDeviation="18" flood-color="#162b31" flood-opacity="0.12" />
        </filter>
      </defs>

      <g :transform="mapTransform">
        <g class="map-depth-layer map-depth-layer--far" transform="translate(-13 18)">
          <path
            v-for="(path, pathIndex) in provincePaths"
            :key="`depth-far-${path.province}-${pathIndex}`"
            :d="path.d"
            class="province-depth province-depth--far"
            fill-rule="evenodd"
          />
        </g>

        <g class="map-depth-layer map-depth-layer--near" transform="translate(-7 10)">
          <path
            v-for="(path, pathIndex) in provincePaths"
            :key="`depth-near-${path.province}-${pathIndex}`"
            :d="path.d"
            class="province-depth province-depth--near"
            fill-rule="evenodd"
          />
        </g>

        <g filter="url(#cityMapShadow)">
          <path
            v-for="(path, pathIndex) in provincePaths"
            :key="`${path.province}-${pathIndex}`"
            :d="path.d"
            class="province-shape"
            :class="{ 'province-shape--focused': isFocusedMap }"
            fill-rule="evenodd"
          />
        </g>

        <g v-if="detailPaths.length" class="province-detail-layer">
          <path
            v-for="(path, pathIndex) in detailPaths"
            :key="`detail-${path.name || path.province}-${pathIndex}`"
            :d="path.d"
            class="province-detail-line province-detail-line--glow"
          />
          <path
            v-for="(path, pathIndex) in detailPaths"
            :key="`detail-top-${path.name || path.province}-${pathIndex}`"
            :d="path.d"
            class="province-detail-line"
          />
        </g>

        <g class="map-highlight-layer">
          <path
            v-for="(path, pathIndex) in provincePaths"
            :key="`highlight-${path.province}-${pathIndex}`"
            :d="path.d"
            class="province-highlight"
            fill-rule="evenodd"
          />
        </g>

        <g>
          <g
            v-for="point in cityPoints"
            :key="point.city"
            class="city-node"
            role="button"
            tabindex="0"
            :aria-label="`${point.city}，${point.province}`"
            @click="selectCity(point.city)"
            @dblclick="openGuide(point.city)"
            @keydown.enter="selectCity(point.city)"
            @keydown.space.prevent="selectCity(point.city)"
          >
            <title>{{ point.city }} · {{ point.province }} · {{ point.spots.slice(0, 2).join(' / ') }}</title>
            <g
              class="city-marker"
              :class="{ 'city-marker--primary': point.isRepresentative, 'city-marker--selected': point.isSelected || point.isFocused }"
              :transform="`translate(${point.x} ${point.y}) ${point.isSelected || point.isFocused ? 'scale(1.16)' : point.isRepresentative ? 'scale(1.08)' : ''}`"
            >
              <circle
                v-if="point.isSelected || point.isFocused"
                cx="0"
                cy="-5"
                r="17"
                class="selected-halo"
              />
              <path
                class="city-pin"
                d="M0 13C-1.5 10.5-10 1.8-10-5.8C-10-11.8-5.5-16 0-16S10-11.8 10-5.8C10 1.8 1.5 10.5 0 13Z"
              />
              <circle cx="0" cy="-5.8" r="3.8" class="city-pin-core" />
            </g>
            <text
              v-if="point.showLabel"
              :x="point.labelX"
              :y="point.labelY"
              :text-anchor="point.anchor"
              class="city-label"
              :class="{ 'city-label--primary': point.isRepresentative, 'city-label--selected': point.isSelected || point.isFocused }"
            >{{ point.city }}</text>
          </g>
        </g>
      </g>
    </svg>

    <div
      v-if="isLoading || loadError"
      class="absolute inset-0 z-20 flex items-center justify-center bg-surface/80 text-body-sm text-ink-2 backdrop-blur-sm"
    >
      {{ loadError || '地图加载中' }}
    </div>
  </div>
</template>

<style scoped>
.china-city-map {
  background:
    radial-gradient(circle at 65% 24%, rgba(255, 255, 255, 0.88), transparent 34%),
    radial-gradient(circle at 18% 76%, rgba(176, 210, 210, 0.26), transparent 32%),
    linear-gradient(135deg, #fff8ec 0%, #f5ead8 54%, #e4d6bd 100%),
    repeating-linear-gradient(0deg, rgba(28, 45, 51, 0.034) 0 1px, transparent 1px 28px);
}

.china-city-map--focused {
  background:
    radial-gradient(circle at 58% 38%, rgba(255, 255, 255, 0.82), transparent 38%),
    radial-gradient(circle at 22% 78%, rgba(144, 188, 190, 0.22), transparent 34%),
    linear-gradient(135deg, #fff7e9 0%, #f1e2ca 62%, #dcc6a2 100%);
}

.china-city-map--dragging .map-canvas {
  cursor: grabbing;
}

.map-canvas {
  cursor: grab;
  display: block;
  touch-action: none;
  width: 100%;
  min-height: 760px;
  user-select: none;
}

.map-zoom-button,
.map-zoom-value {
  min-width: 42px;
  height: 36px;
  border-right: 1px solid rgba(210, 198, 181, 0.8);
  transition: background-color 160ms ease, color 160ms ease;
}

.map-zoom-button:hover,
.map-zoom-value:hover {
  background: rgba(239, 230, 215, 0.82);
  color: #1d3238;
}

.map-zoom-button:last-child {
  border-right: 0;
}

.province-depth {
  stroke: #a98d60;
  stroke-width: 1.25;
  vector-effect: non-scaling-stroke;
}

.province-depth--far {
  fill: #b99a68;
  opacity: 0.28;
}

.province-depth--near {
  fill: #d1bb91;
  opacity: 0.62;
}

.china-city-map--focused .province-depth--far {
  opacity: 0.36;
}

.china-city-map--focused .province-depth--near {
  opacity: 0.74;
}

.province-shape {
  fill: url(#provinceFaceGradient);
  stroke: #bda57a;
  stroke-width: 1.12;
  transition: fill 180ms ease, stroke 180ms ease, stroke-width 180ms ease;
  vector-effect: non-scaling-stroke;
}

.province-shape--focused {
  fill: url(#focusedProvinceFaceGradient);
  stroke: #9f8053;
  stroke-width: 1.75;
}

.province-shape:hover {
  stroke: #947247;
}

.province-detail-layer {
  opacity: 0.95;
  pointer-events: none;
}

.province-detail-line {
  fill: none;
  stroke: rgba(112, 89, 58, 0.42);
  stroke-linejoin: round;
  stroke-width: 0.78;
  vector-effect: non-scaling-stroke;
}

.province-detail-line--glow {
  stroke: rgba(255, 249, 236, 0.7);
  stroke-width: 2.25;
}

.province-highlight {
  fill: transparent;
  opacity: 0.82;
  pointer-events: none;
  stroke: rgba(255, 252, 245, 0.84);
  stroke-width: 0.82;
  transform: translate(-2px, -2px);
  vector-effect: non-scaling-stroke;
}

.city-node {
  cursor: pointer;
  outline: none;
}

.city-marker {
  filter: drop-shadow(0 3px 4px rgba(21, 40, 51, 0.2));
  transform-box: fill-box;
  transform-origin: center;
}

.city-pin {
  fill: #176b93;
  stroke: #fdf8ed;
  stroke-width: 2.1;
  stroke-linejoin: round;
  transition: fill 160ms ease, stroke 160ms ease, transform 160ms ease;
  vector-effect: non-scaling-stroke;
}

.city-pin-core {
  fill: #fdf8ed;
  stroke: rgba(21, 55, 72, 0.24);
  stroke-width: 0.7;
  vector-effect: non-scaling-stroke;
}

.city-marker--primary .city-pin,
.city-marker--selected .city-pin,
.city-node:hover .city-pin,
.city-node:focus .city-pin {
  fill: #c75c3a;
  stroke: #fff8ee;
}

.city-marker--primary .city-pin-core,
.city-marker--selected .city-pin-core,
.city-node:hover .city-pin-core,
.city-node:focus .city-pin-core {
  fill: #fff5e8;
}

.selected-halo {
  fill: rgba(199, 92, 58, 0.18);
  stroke: rgba(199, 92, 58, 0.52);
  stroke-width: 1.5;
  vector-effect: non-scaling-stroke;
}

.city-label {
  fill: #153744;
  font-size: 13px;
  font-weight: 760;
  paint-order: stroke;
  pointer-events: none;
  stroke: rgba(255, 250, 240, 0.94);
  stroke-linejoin: round;
  stroke-width: 5px;
}

.city-label--primary {
  fill: #9f4329;
  font-size: 14px;
  font-weight: 850;
}

.city-label--selected {
  fill: #9f4329;
  font-size: 18px;
  font-weight: 850;
}

@media (max-width: 768px) {
  .china-city-map {
    min-height: 560px;
  }

  .map-canvas {
    min-height: 560px;
  }

  .city-label {
    font-size: 11px;
  }

  .city-label--selected {
    font-size: 15px;
  }
}
</style>
