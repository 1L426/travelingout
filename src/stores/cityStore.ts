import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { cityDatabase, cityCount as totalCityCount } from '@/data/cityDatabase'

export interface SolidColorTheme {
  type: 'solid'
  name: string
  hex: string
}
export interface GradientColorTheme {
  type: 'gradient'
  name: string
  colors: string[]
  direction?: number
}
export type ColorTheme = SolidColorTheme | GradientColorTheme

const solidColorThemes: SolidColorTheme[] = [
  { type: 'solid', name: '莫奈绿', hex: '#7cb69d' },
  { type: 'solid', name: '天空蓝', hex: '#87CEEB' },
  { type: 'solid', name: '玫瑰粉', hex: '#e8b4b8' },
  { type: 'solid', name: '暖橙', hex: '#f5a962' },
  { type: 'solid', name: '薰衣紫', hex: '#b8a9c9' },
  { type: 'solid', name: '蜜桃色', hex: '#ffd4a3' },
  { type: 'solid', name: '薄荷青', hex: '#a8e6cf' },
  { type: 'solid', name: '樱花粉', hex: '#ffb7b2' },
  { type: 'solid', name: '柠檬黄', hex: '#ffeaa7' },
  { type: 'solid', name: '丁香紫', hex: '#dda0dd' },
  { type: 'solid', name: '冰川蓝', hex: '#b8e0e8' },
  { type: 'solid', name: '燕麦米', hex: '#f5e6d3' },
  { type: 'solid', name: '抹茶绿', hex: '#c5e1a5' },
  { type: 'solid', name: '云雾灰', hex: '#e0e0e0' },
]

const gradientColorThemes: GradientColorTheme[] = [
  { type: 'gradient', name: '静海流光', colors: ['#a8edea', '#fed6e3'], direction: 135 },
  { type: 'gradient', name: '枝头春露', colors: ['#d4fc79', '#96e6a1'], direction: 120 },
  { type: 'gradient', name: '暮霞之紫', colors: ['#e0c3fc', '#8ec5fc'], direction: 150 },
  { type: 'gradient', name: '萤火之森', colors: ['#d9ed92', '#b5e48c', '#76c893'], direction: 145 },
  { type: 'gradient', name: '海盐金桔', colors: ['#ffecd2', '#fcb69f'], direction: 135 },
  { type: 'gradient', name: '薄荷奶绿', colors: ['#e8f5e9', '#a5d6a7', '#81c784'], direction: 160 },
  { type: 'gradient', name: '轻甜树莓', colors: ['#fce4ec', '#f8bbd9', '#f48fb1'], direction: 145 },
  { type: 'gradient', name: '牛油果酱', colors: ['#f1f8e9', '#dcedc8', '#c5e1a5'], direction: 130 },
  { type: 'gradient', name: '夏日冰橙', colors: ['#fff3e0', '#ffe0b2', '#ffcc80'], direction: 140 },
  { type: 'gradient', name: '莫奈花园', colors: ['#e8f5e9', '#c8e6c9', '#a5d6a7', '#81c784'], direction: 145 },
  { type: 'gradient', name: '莫奈睡莲', colors: ['#e3f2fd', '#bbdefb', '#90caf9', '#64b5f6'], direction: 150 },
  { type: 'gradient', name: '梵高向日葵', colors: ['#fffde7', '#fff9c4', '#fff59d', '#ffee58'], direction: 135 },
  { type: 'gradient', name: '敦煌配色', colors: ['#ffecb3', '#ffe082', '#e6b980', '#c49a6c'], direction: 140 },
  { type: 'gradient', name: '马尔斯绿', colors: ['#e0f2f1', '#b2dfdb', '#80cbc4'], direction: 145 },
  { type: 'gradient', name: '莫奈紫与苔藓绿', colors: ['#ede7f6', '#d1c4e9', '#c8e6c9', '#a5d6a7'], direction: 160 },
  { type: 'gradient', name: '蒂芙尼蓝', colors: ['#e0f7fa', '#b2ebf2', '#81d4fa'], direction: 140 },
  { type: 'gradient', name: '北欧极简', colors: ['#fafafa', '#f5f5f5', '#e8eaf6'], direction: 180 },
  { type: 'gradient', name: '英式花园', colors: ['#fce4ec', '#f8bbd9', '#e8f5e9', '#c8e6c9'], direction: 135 },
  { type: 'gradient', name: '莫奈花园故居', colors: ['#e8f5e9', '#c8e6c9', '#dcedc8', '#f1f8e9'], direction: 145 },
]

const provinceFiles: Record<string, string> = {
  '北京市': '/provinces/北京市.json', '天津市': '/provinces/天津市.json', '上海市': '/provinces/上海市.json',
  '重庆市': '/provinces/重庆市.json', '河北省': '/provinces/河北省.json', '山西省': '/provinces/山西省.json',
  '辽宁省': '/provinces/辽宁省.json', '吉林省': '/provinces/吉林省.json', '黑龙江省': '/provinces/黑龙江省.json',
  '江苏省': '/provinces/江苏省.json', '浙江省': '/provinces/浙江省.json', '安徽省': '/provinces/安徽省.json',
  '福建省': '/provinces/福建省.json', '江西省': '/provinces/江西省.json', '山东省': '/provinces/山东省.json',
  '河南省': '/provinces/河南省.json', '湖北省': '/provinces/湖北省.json', '湖南省': '/provinces/湖南省.json',
  '广东省': '/provinces/广东省.json', '广西壮族自治区': '/provinces/广西壮族自治区.json',
  '海南省': '/provinces/海南省.json', '四川省': '/provinces/四川省.json', '贵州省': '/provinces/贵州省.json',
  '云南省': '/provinces/云南省.json', '西藏自治区': '/provinces/西藏自治区.json', '陕西省': '/provinces/陕西省.json',
  '甘肃省': '/provinces/甘肃省.json', '青海省': '/provinces/青海省.json', '宁夏回族自治区': '/provinces/宁夏回族自治区.json',
  '新疆维吾尔自治区': '/provinces/新疆维吾尔自治区.json', '内蒙古自治区': '/provinces/内蒙古自治区.json'
}

export const useCityStore = defineStore('city', () => {
  const city = ref('成都')
  const currentProvince = ref('四川省')
  const spots = ref(['大熊猫基地', '宽窄巷子', '武侯祠', '锦里', '春熙路', '太古里'])
  const foods = ref(['麻婆豆腐', '回锅肉', '夫妻肺片', '担担面', '钟水饺', '蛋烘糕'])
  const selectedTheme = ref<ColorTheme>(solidColorThemes[0])
  const loadingProvince = ref(false)
  const provinceCache = ref<Record<string, any>>({})
  const currentProvinceData = ref<any>(null)

  const cityCount = computed(() => totalCityCount)
  const provinceCount = computed(() => Object.keys(provinceFiles).length)
  const allThemes = computed<ColorTheme[]>(() => [...solidColorThemes, ...gradientColorThemes])

  async function loadProvinceData(provinceName: string) {
    if (!provinceName || !provinceFiles[provinceName]) {
      currentProvinceData.value = null
      return
    }
    if (provinceCache.value[provinceName]) {
      currentProvinceData.value = provinceCache.value[provinceName]
      return
    }
    loadingProvince.value = true
    try {
      const res = await fetch(provinceFiles[provinceName])
      if (!res.ok) throw new Error('加载失败')
      const data = await res.json()
      provinceCache.value[provinceName] = data
      currentProvinceData.value = data
    } catch (e) {
      console.warn(e)
      currentProvinceData.value = null
    } finally {
      loadingProvince.value = false
    }
  }

  async function setCity(name: string) {
    city.value = name
    const data = cityDatabase[name]
    if (data) {
      spots.value = [...data.spots]
      foods.value = [...data.foods]
      if (currentProvince.value !== data.province) {
        currentProvince.value = data.province
        await loadProvinceData(data.province)
      }
    } else {
      currentProvince.value = ''
      currentProvinceData.value = null
    }
  }

  async function randomizeCity() {
    const cities = Object.keys(cityDatabase)
    const next = cities[Math.floor(Math.random() * cities.length)]
    await setCity(next)
  }

  function setTheme(theme: ColorTheme) {
    selectedTheme.value = theme
  }

  return {
    city,
    currentProvince,
    spots,
    foods,
    selectedTheme,
    loadingProvince,
    currentProvinceData,
    cityCount,
    provinceCount,
    allThemes,
    solidColorThemes,
    gradientColorThemes,
    loadProvinceData,
    setCity,
    randomizeCity,
    setTheme,
  }
})

// 共享色彩工具
export function adjustColor(color: string, amount: number): string {
  const num = parseInt(color.slice(1), 16)
  const r = Math.min(255, Math.max(0, (num >> 16) + amount))
  const g = Math.min(255, Math.max(0, ((num >> 8) & 0xFF) + amount))
  const b = Math.min(255, Math.max(0, (num & 0xFF) + amount))
  return '#' + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')
}

export function generateBackgroundStyle(theme: ColorTheme): string {
  if (theme.type === 'solid') {
    return `linear-gradient(145deg, ${adjustColor(theme.hex, 60)} 0%, ${theme.hex} 50%, ${adjustColor(theme.hex, -20)} 100%)`
  } else {
    const direction = theme.direction || 145
    const colorStops = theme.colors.map((color, index) => {
      const percent = (index / (theme.colors.length - 1)) * 100
      return `${color} ${percent}%`
    }).join(', ')
    return `linear-gradient(${direction}deg, ${colorStops})`
  }
}

export function getThemeBaseColor(theme: ColorTheme): string {
  if (theme.type === 'solid') return theme.hex
  return theme.colors[Math.floor(theme.colors.length / 2)]
}

export function get3DMapColors(theme: ColorTheme): { top: string; side: string; edge: string } {
  const base = getThemeBaseColor(theme)
  return {
    top: adjustColor(base, 30),
    side: adjustColor(base, -15),
    edge: adjustColor(base, -25)
  }
}

export function getThemePreviewBackground(theme: ColorTheme): string {
  if (theme.type === 'solid') return theme.hex
  const direction = theme.direction || 145
  const colorStops = theme.colors.map((color, index) => {
    const percent = (index / (theme.colors.length - 1)) * 100
    return `${color} ${percent}%`
  }).join(', ')
  return `linear-gradient(${direction}deg, ${colorStops})`
}
