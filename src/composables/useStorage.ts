import type { AIConfig, AIPreset, ImageAIConfig } from '@/types/ai'

const STORAGE_KEYS = {
  // 旅游攻略相关
  TRAVEL_AI_CONFIG: 'travelingout_travel_ai_config',
  TRAVEL_IMAGE_AI_CONFIG: 'travelingout_travel_image_ai_config',
  TRAVEL_CUSTOM_PRESETS: 'travelingout_travel_custom_presets',
  TRAVEL_HIDDEN_PRESETS: 'travelingout_travel_hidden_presets',
}

/**
 * 支持 UTF-8 的 Base64 编码（用于 API Key）
 */
function encodeApiKey(key: string): string {
  try {
    const utf8Bytes = new TextEncoder().encode(key)
    const binaryString = Array.from(utf8Bytes, byte => String.fromCharCode(byte)).join('')
    return btoa(binaryString)
  } catch {
    return key
  }
}

function decodeApiKey(encoded: string): string {
  try {
    const binaryString = atob(encoded)
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }
    return new TextDecoder('utf-8').decode(bytes)
  } catch {
    return encoded
  }
}

/**
 * 存储服务 composable - 精简版，只包含旅游攻略相关功能
 */
export function useStorage() {
  // ========== 旅游攻略相关存储方法 ==========

  /**
   * 保存旅游攻略 AI 配置
   */
  function saveTravelAIConfig(config: AIConfig): void {
    const encoded = {
      ...config,
      apiKey: encodeApiKey(config.apiKey),
    }
    localStorage.setItem(STORAGE_KEYS.TRAVEL_AI_CONFIG, JSON.stringify(encoded))
  }

  /**
   * 获取旅游攻略 AI 配置
   */
  function getTravelAIConfig(): AIConfig | null {
    const data = localStorage.getItem(STORAGE_KEYS.TRAVEL_AI_CONFIG)
    if (!data) return null

    try {
      const config = JSON.parse(data)
      return {
        ...config,
        apiKey: decodeApiKey(config.apiKey),
      }
    } catch {
      return null
    }
  }

  function saveTravelImageAIConfig(config: ImageAIConfig): void {
    const encoded = {
      ...config,
      apiKey: encodeApiKey(config.apiKey),
    }
    localStorage.setItem(STORAGE_KEYS.TRAVEL_IMAGE_AI_CONFIG, JSON.stringify(encoded))
  }

  function getTravelImageAIConfig(): ImageAIConfig | null {
    const data = localStorage.getItem(STORAGE_KEYS.TRAVEL_IMAGE_AI_CONFIG)
    if (!data) return null

    try {
      const config = JSON.parse(data)
      return {
        ...config,
        apiKey: decodeApiKey(config.apiKey),
      }
    } catch {
      return null
    }
  }

  /**
   * 保存旅游攻略自定义预设
   */
  function saveTravelCustomPreset(preset: AIPreset): void {
    const data = localStorage.getItem(STORAGE_KEYS.TRAVEL_CUSTOM_PRESETS)
    let presets: AIPreset[] = []
    if (data) {
      try {
        presets = JSON.parse(data)
      } catch {
        presets = []
      }
    }

    const encodedPreset = { ...preset, apiKey: encodeApiKey(preset.apiKey || '') }
    const existingIndex = presets.findIndex((p: AIPreset) => p.id === preset.id)
    if (existingIndex !== -1) {
      presets[existingIndex] = encodedPreset
    } else {
      presets.push(encodedPreset)
    }
    localStorage.setItem(STORAGE_KEYS.TRAVEL_CUSTOM_PRESETS, JSON.stringify(presets))
  }

  /**
   * 获取旅游攻略自定义预设
   */
  function getTravelCustomPresets(): AIPreset[] {
    const data = localStorage.getItem(STORAGE_KEYS.TRAVEL_CUSTOM_PRESETS)
    if (!data) return []
    try {
      const presets = JSON.parse(data)
      return presets.map((p: AIPreset) => ({
        ...p,
        apiKey: decodeApiKey(p.apiKey || ''),
        isCustom: true,
      }))
    } catch {
      return []
    }
  }

  /**
   * 删除旅游攻略自定义预设
   */
  function deleteTravelCustomPreset(presetId: string): void {
    const data = localStorage.getItem(STORAGE_KEYS.TRAVEL_CUSTOM_PRESETS)
    if (!data) return
    try {
      const presets = JSON.parse(data)
      const filtered = presets.filter((p: AIPreset) => p.id !== presetId)
      localStorage.setItem(STORAGE_KEYS.TRAVEL_CUSTOM_PRESETS, JSON.stringify(filtered))
    } catch {
      // ignore
    }
  }

  /**
   * 隐藏旅游攻略内置预设
   */
  function hideTravelBuiltinPreset(presetId: string): void {
    const hidden = getTravelHiddenPresets()
    if (!hidden.includes(presetId)) {
      hidden.push(presetId)
      localStorage.setItem(STORAGE_KEYS.TRAVEL_HIDDEN_PRESETS, JSON.stringify(hidden))
    }
  }

  /**
   * 获取隐藏的旅游攻略内置预设
   */
  function getTravelHiddenPresets(): string[] {
    const data = localStorage.getItem(STORAGE_KEYS.TRAVEL_HIDDEN_PRESETS)
    if (!data) return []
    try {
      return JSON.parse(data)
    } catch {
      return []
    }
  }

  return {
    // 旅游攻略相关
    saveTravelAIConfig,
    getTravelAIConfig,
    saveTravelImageAIConfig,
    getTravelImageAIConfig,
    saveTravelCustomPreset,
    getTravelCustomPresets,
    deleteTravelCustomPreset,
    hideTravelBuiltinPreset,
    getTravelHiddenPresets,
  }
}
