import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { v4 as uuidv4 } from 'uuid'
import type {
  AIConfig,
  TravelGuideInput,
  TravelGuideResult,
  AIPreset,
  WebSearchProvider,
  ImageAIConfig,
  PosterGenerationInput,
  PosterGenerationResult,
} from '@/types/ai'
import { AI_PRESETS } from '@/types/ai'
import { TravelGuideClient, getDefaultAIConfig, type DefaultAIConfigInfo } from '@/services/travel/client'
import { PosterImageClient } from '@/services/poster/client'
import { useStorage } from '@/composables/useStorage'

interface TravelHistoryItem {
  input: TravelGuideInput
  result: TravelGuideResult
  timestamp: string
}

// 旅游攻略专用预设（推荐支持联网搜索的模型）
const TRAVEL_AI_PRESETS: AIPreset[] = AI_PRESETS.filter(p =>
  ['zhipu-glm4', 'zhipu-glm4-plus', 'deepseek', 'openai-4', 'custom'].includes(p.id)
)

export const useTravelStore = defineStore('travel', () => {
  const storage = useStorage()

  // State
  const config = ref<AIConfig | null>(storage.getTravelAIConfig())
  const imageConfig = ref<ImageAIConfig | null>(storage.getTravelImageAIConfig())
  const currentInput = ref<TravelGuideInput | null>(null)
  const currentResult = ref<TravelGuideResult | null>(null)
  const currentPoster = ref<PosterGenerationResult | null>(null)
  const isGenerating = ref(false)
  const isGeneratingPoster = ref(false)
  const isTesting = ref(false)
  const error = ref<string | null>(null)
  const testResult = ref<{ success: boolean; message: string; responseTime?: number } | null>(null)
  const history = ref<TravelHistoryItem[]>([])
  const customPresets = ref<AIPreset[]>(storage.getTravelCustomPresets())
  const hiddenPresets = ref<string[]>(storage.getTravelHiddenPresets())
  
  // 默认 AI 配置状态
  const defaultConfigInfo = ref<DefaultAIConfigInfo | null>(null)
  const isLoadingDefaultConfig = ref(false)
  const useDefaultConfig = ref(false)  // 是否使用默认配置

  // Getters
  const hasResult = computed(() => currentResult.value !== null)
  const hasConfig = computed(() => config.value !== null)
  const hasImageConfig = computed(() => imageConfig.value !== null)
  const isImageConfigured = computed(() =>
    imageConfig.value !== null &&
    imageConfig.value.apiUrl.length > 0 &&
    imageConfig.value.apiKey.length > 0 &&
    imageConfig.value.modelName.length > 0
  )
  
  // 检查是否有可用的配置（用户配置或默认配置）
  const isConfigured = computed(() => {
    // 如果用户有自己的配置
    if (config.value !== null &&
      config.value.apiUrl.length > 0 &&
      config.value.apiKey.length > 0 &&
      config.value.modelName.length > 0) {
      return true
    }
    // 如果使用默认配置且默认配置可用
    if (useDefaultConfig.value && defaultConfigInfo.value?.available) {
      return true
    }
    return false
  })
  
  // 是否有默认配置可用
  const hasDefaultConfig = computed(() => defaultConfigInfo.value?.available === true)
  
  // 当前使用的模型名称（用于显示）
  const currentModelName = computed(() => {
    if (useDefaultConfig.value && defaultConfigInfo.value?.available) {
      return defaultConfigInfo.value.model
    }
    return config.value?.modelName || null
  })

  // 合并内置预设和自定义预设
  const presets = computed(() => {
    const visibleBuiltins = TRAVEL_AI_PRESETS.filter(p => !hiddenPresets.value.includes(p.id))
    return [...customPresets.value, ...visibleBuiltins]
  })

  // Actions - 配置管理
  function saveConfig(newConfig: Omit<AIConfig, 'id' | 'createdAt' | 'updatedAt' | 'isDefault'>): void {
    const now = new Date().toISOString()
    const fullConfig: AIConfig = {
      ...newConfig,
      id: config.value?.id || uuidv4(),
      isDefault: true,
      createdAt: config.value?.createdAt || now,
      updatedAt: now,
    }
    config.value = fullConfig
    storage.saveTravelAIConfig(fullConfig)
  }

  function setConfig(newConfig: AIConfig) {
    config.value = newConfig
  }

  function applyPreset(presetId: string): Partial<AIConfig> | null {
    let preset = customPresets.value.find(p => p.id === presetId)
    if (!preset) {
      preset = TRAVEL_AI_PRESETS.find(p => p.id === presetId)
    }
    if (!preset) return null

    return {
      apiUrl: preset.apiUrl,
      modelName: preset.modelName,
      enableWebSearch: preset.enableWebSearch,
      webSearchProvider: preset.webSearchProvider,
      apiKey: preset.apiKey || undefined,
    }
  }

  function saveImageConfig(newConfig: Omit<ImageAIConfig, 'id' | 'createdAt' | 'updatedAt'>): void {
    const now = new Date().toISOString()
    const fullConfig: ImageAIConfig = {
      ...newConfig,
      id: imageConfig.value?.id || uuidv4(),
      createdAt: imageConfig.value?.createdAt || now,
      updatedAt: now,
    }
    imageConfig.value = fullConfig
    storage.saveTravelImageAIConfig(fullConfig)
  }

  function saveAsPreset(name: string, configData?: { apiUrl: string; modelName: string; apiKey: string; enableWebSearch?: boolean; webSearchProvider?: WebSearchProvider }): void {
    const data = configData || config.value
    if (!data) return

    const preset: AIPreset = {
      id: `custom-travel-${uuidv4()}`,
      name,
      apiUrl: data.apiUrl,
      modelName: data.modelName,
      apiKey: data.apiKey,
      enableWebSearch: data.enableWebSearch ?? true,
      webSearchProvider: data.webSearchProvider ?? 'auto',
      isCustom: true,
      description: '用户保存的预设',
    }

    storage.saveTravelCustomPreset(preset)
    customPresets.value = storage.getTravelCustomPresets()
  }

  function deletePreset(presetId: string): void {
    const isCustom = presetId.startsWith('custom-')
    if (isCustom) {
      storage.deleteTravelCustomPreset(presetId)
      customPresets.value = [...storage.getTravelCustomPresets()]
    } else {
      storage.hideTravelBuiltinPreset(presetId)
      hiddenPresets.value = [...storage.getTravelHiddenPresets()]
    }
  }

  async function testConnection(): Promise<{ success: boolean; message: string; responseTime?: number }> {
    if (!config.value) {
      const result = {
        success: false,
        message: '请先配置AI服务',
      }
      testResult.value = result
      return result
    }

    isTesting.value = true
    testResult.value = null

    const startTime = Date.now()

    try {
      // 使用一个简化的测试方法
      const PROXY_URL = import.meta.env.PROD 
        ? 'https://api.hyhljf.uno/api/ai' 
        : 'http://localhost:8787/api/ai'
      const response = await fetch(`${PROXY_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiUrl: config.value.apiUrl,
          apiKey: config.value.apiKey,
          model: config.value.modelName,
          messages: [{ role: 'user', content: '请回复"连接成功"四个字，不要其他内容。' }],
          max_tokens: 20,
        })
      })

      const responseTime = Date.now() - startTime

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`)
      }

      const data = await response.json()
      const content = data.choices?.[0]?.message?.content || ''

      const result = {
        success: true,
        message: content.includes('连接成功')
          ? '连接成功！AI服务正常'
          : `连接成功，模型响应: ${content}`,
        responseTime,
      }
      testResult.value = result
      return result
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : '连接失败'
      const result = {
        success: false,
        message: `连接失败: ${errorMessage}`,
      }
      testResult.value = result
      return result
    } finally {
      isTesting.value = false
    }
  }

  function clearTestResult(): void {
    testResult.value = null
  }

  // Actions - 默认配置管理
  async function fetchDefaultConfig(): Promise<void> {
    if (isLoadingDefaultConfig.value) return
    
    isLoadingDefaultConfig.value = true
    try {
      const info = await getDefaultAIConfig()
      defaultConfigInfo.value = info
      
      // 如果用户没有自己的配置，且默认配置可用，自动启用默认配置
      if (info.available && !hasUserConfig()) {
        useDefaultConfig.value = true
      }
    } catch (error) {
      defaultConfigInfo.value = {
        available: false,
        model: null,
        message: error instanceof Error ? `获取默认配置失败：${error.message}` : '获取默认配置失败',
      }
    } finally {
      isLoadingDefaultConfig.value = false
    }
  }
  
  // 检查用户是否有自己的有效配置
  function hasUserConfig(): boolean {
    return config.value !== null &&
      config.value.apiUrl.length > 0 &&
      config.value.apiKey.length > 0 &&
      config.value.modelName.length > 0
  }
  
  // 切换使用默认配置
  function setUseDefaultConfig(value: boolean): void {
    useDefaultConfig.value = value
    // 如果切换到使用自定义配置，清除默认配置的使用状态
    if (!value && !hasUserConfig()) {
      // 用户没有自己的配置，提示需要配置
      console.log('请配置您自己的 AI 服务')
    }
  }
  
  // 清除用户配置（切换回默认配置）
  function clearUserConfig(): void {
    config.value = null
    localStorage.removeItem('travelingout_travel_ai_config')
    if (defaultConfigInfo.value?.available) {
      useDefaultConfig.value = true
    }
  }

  // Actions - 攻略生成
  async function generateGuide(input: TravelGuideInput): Promise<void> {
    // 检查是否有可用配置
    if (!isConfigured.value) {
      throw new Error('请先配置 AI 服务或使用默认配置')
    }

    isGenerating.value = true
    error.value = null
    currentInput.value = input

    try {
      // 根据配置类型选择不同的调用方式
      if (useDefaultConfig.value && defaultConfigInfo.value?.available) {
        // 使用默认配置
        const client = new TravelGuideClient(null, true)  // 使用默认配置模式
        const result = await client.generateGuide(input)
        currentResult.value = result
      } else if (config.value) {
        // 使用用户自定义配置
        const client = new TravelGuideClient(config.value)
        const result = await client.generateGuide(input)
        currentResult.value = result
      } else {
        throw new Error('没有可用的 AI 配置')
      }

      // 保存到历史记录
      history.value.unshift({
        input,
        result: currentResult.value!,
        timestamp: new Date().toISOString()
      })

      // 只保留最近10条
      if (history.value.length > 10) {
        history.value = history.value.slice(0, 10)
      }
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : '生成失败'
      error.value = errorMessage
      throw e
    } finally {
      isGenerating.value = false
    }
  }

  async function iterateGuide(feedback: string): Promise<void> {
    if (!currentResult.value) {
      throw new Error('没有可修改的攻略')
    }
    
    if (!isConfigured.value) {
      throw new Error('请先配置 AI 服务')
    }

    isGenerating.value = true
    error.value = null

    try {
      let result: TravelGuideResult
      
      if (useDefaultConfig.value && defaultConfigInfo.value?.available) {
        // 使用默认配置
        const client = new TravelGuideClient(null, true)
        result = await client.iterateGuide(currentResult.value, feedback)
      } else if (config.value) {
        // 使用用户自定义配置
        const client = new TravelGuideClient(config.value)
        result = await client.iterateGuide(currentResult.value, feedback)
      } else {
        throw new Error('没有可用的 AI 配置')
      }
      
      currentResult.value = result
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : '修改失败'
      error.value = errorMessage
      throw e
    } finally {
      isGenerating.value = false
    }
  }

  function clearResult() {
    currentResult.value = null
    currentInput.value = null
    currentPoster.value = null
    error.value = null
  }

  async function generatePoster(input?: Partial<PosterGenerationInput>): Promise<void> {
    if (!currentResult.value) {
      throw new Error('请先生成旅游攻略')
    }
    if (!imageConfig.value || !isImageConfigured.value) {
      throw new Error('请先配置 OpenAI 图片生成服务')
    }

    isGeneratingPoster.value = true
    error.value = null
    try {
      const client = new PosterImageClient(imageConfig.value)
      currentPoster.value = await client.generatePoster({
        guide: currentResult.value,
        travelInput: currentInput.value || undefined,
        ...input,
      })
    } catch (e: unknown) {
      const errorMessage = e instanceof Error ? e.message : '海报生成失败'
      error.value = errorMessage
      throw e
    } finally {
      isGeneratingPoster.value = false
    }
  }

  function loadFromHistory(index: number) {
    if (index >= 0 && index < history.value.length) {
      const item = history.value[index]
      currentInput.value = item.input
      currentResult.value = item.result
      currentPoster.value = null
    }
  }

  return {
    // State
    config,
    imageConfig,
    currentInput,
    currentResult,
    currentPoster,
    isGenerating,
    isGeneratingPoster,
    isTesting,
    error,
    testResult,
    history,
    customPresets,
    hiddenPresets,
    // 默认配置相关状态
    defaultConfigInfo,
    isLoadingDefaultConfig,
    useDefaultConfig,
    // Getters
    hasResult,
    hasConfig,
    hasImageConfig,
    isImageConfigured,
    isConfigured,
    hasDefaultConfig,
    currentModelName,
    presets,
    // Actions - 配置
    saveConfig,
    saveImageConfig,
    setConfig,
    applyPreset,
    saveAsPreset,
    deletePreset,
    testConnection,
    clearTestResult,
    // Actions - 默认配置
    fetchDefaultConfig,
    hasUserConfig,
    setUseDefaultConfig,
    clearUserConfig,
    // Actions - 攻略
    generateGuide,
    iterateGuide,
    clearResult,
    generatePoster,
    loadFromHistory
  }
})
