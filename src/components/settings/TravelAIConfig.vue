<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import { useTravelStore } from '@/stores/travelStore'
import { EyeIcon, SettingsIcon, ClockIcon, SaveIcon } from '@/components/icons'
import { normalizeApiUrl, getProviderInfo } from '@/services/travel/client'
import type { WebSearchProvider } from '@/types/ai'

const travelStore = useTravelStore()

const showApiKey = ref(false)
const showImageApiKey = ref(false)
const showSavePresetDialog = ref(false)
const presetName = ref('')
const activeConfigTab = ref<'text' | 'image'>('text')

// 配置模式：'default' 使用默认配置，'custom' 使用自定义配置
const configMode = ref<'default' | 'custom'>('default')

const form = reactive({
  name: '旅游攻略AI配置',
  apiUrl: '',
  apiKey: '',
  modelName: '',
  maxTokens: 16000,  // 增加到 16000
  temperature: 0.7,
  enableWebSearch: true,
  webSearchProvider: 'auto' as WebSearchProvider,
})

const imageForm = reactive({
  name: '爆款海报图片配置',
  apiUrl: 'https://api.openai.com/v1',
  apiKey: '',
  modelName: 'gpt-image-1',
  size: '1024x1536' as '1024x1024' | '1024x1536' | '1536x1024' | 'auto',
  quality: 'high' as 'auto' | 'low' | 'medium' | 'high',
})

// 根据 API URL 自动检测服务商
const detectedProvider = computed((): WebSearchProvider => {
  const url = form.apiUrl.toLowerCase()
  if (url.includes('bigmodel.cn')) return 'zhipu'
  if (url.includes('moonshot.cn')) return 'kimi'
  if (url.includes('perplexity')) return 'perplexity'
  if (url.includes('openai.com')) return 'openai'
  if (url.includes('googleapis.com') || url.includes('generativelanguage')) return 'gemini'
  if (url.includes('dashscope') || url.includes('aliyun')) return 'qwen'
  if (url.includes('volces.com') || url.includes('doubao')) return 'doubao'
  return 'none'
})

// 实际使用的服务商
const activeProvider = computed((): WebSearchProvider => {
  if (form.webSearchProvider === 'auto') {
    return detectedProvider.value
  }
  return form.webSearchProvider
})

// 当前服务商是否支持联网搜索
const providerSupportsWebSearch = computed(() => {
  return activeProvider.value !== 'none' && activeProvider.value !== 'openai'
})

// 检测当前 URL 对应的服务商信息
const providerInfo = computed(() => {
  if (!form.apiUrl) return null
  return getProviderInfo(form.apiUrl)
})

// 检测 URL 是否需要自动补全
const urlNeedsFix = computed(() => {
  if (!form.apiUrl) return false
  const normalized = normalizeApiUrl(form.apiUrl)
  return normalized !== form.apiUrl.trim().replace(/\/+$/, '')
})

// 获取标准化后的 URL
const normalizedUrl = computed(() => {
  return normalizeApiUrl(form.apiUrl)
})

// 自动修复 URL
function autoFixUrl() {
  form.apiUrl = normalizedUrl.value
}

onMounted(() => {
  // 获取默认配置信息
  travelStore.fetchDefaultConfig()
  
  // 根据当前状态设置配置模式
  if (travelStore.useDefaultConfig && travelStore.hasDefaultConfig) {
    configMode.value = 'default'
  } else if (travelStore.hasUserConfig()) {
    configMode.value = 'custom'
  } else if (travelStore.hasDefaultConfig) {
    configMode.value = 'default'
  } else {
    configMode.value = 'custom'
  }
  
  // 加载用户配置到表单
  if (travelStore.config) {
    Object.assign(form, {
      name: travelStore.config.name,
      apiUrl: travelStore.config.apiUrl,
      apiKey: travelStore.config.apiKey,
      modelName: travelStore.config.modelName,
      maxTokens: travelStore.config.maxTokens,
      temperature: travelStore.config.temperature,
      enableWebSearch: travelStore.config.enableWebSearch ?? true,
      webSearchProvider: travelStore.config.webSearchProvider ?? 'auto',
    })
  }

  if (travelStore.imageConfig) {
    Object.assign(imageForm, {
      name: travelStore.imageConfig.name,
      apiUrl: travelStore.imageConfig.apiUrl,
      apiKey: travelStore.imageConfig.apiKey,
      modelName: travelStore.imageConfig.modelName,
      size: travelStore.imageConfig.size,
      quality: travelStore.imageConfig.quality,
    })
  }
})

// 切换配置模式
function switchConfigMode(mode: 'default' | 'custom') {
  configMode.value = mode
  if (mode === 'default') {
    travelStore.setUseDefaultConfig(true)
  } else {
    travelStore.setUseDefaultConfig(false)
  }
}

// 使用默认配置
function useDefaultConfigAction() {
  switchConfigMode('default')
}

// 切换到自定义配置
function useCustomConfigAction() {
  switchConfigMode('custom')
}

function applyPreset(presetId: string) {
  const preset = travelStore.applyPreset(presetId)
  if (preset) {
    form.apiUrl = preset.apiUrl || ''
    form.modelName = preset.modelName || ''
    form.enableWebSearch = preset.enableWebSearch ?? true
    form.webSearchProvider = preset.webSearchProvider ?? 'auto'
    if (preset.apiKey) {
      form.apiKey = preset.apiKey
    }
  }
}

function deletePreset(presetId: string, event: Event) {
  event.stopPropagation()
  if (confirm('确定要删除这个预设吗？')) {
    travelStore.deletePreset(presetId)
  }
}

function openSavePresetDialog() {
  presetName.value = form.modelName || '我的预设'
  showSavePresetDialog.value = true
}

function saveAsPreset() {
  if (!presetName.value.trim()) return
  saveConfig()
  travelStore.saveAsPreset(presetName.value.trim(), {
    apiUrl: form.apiUrl,
    modelName: form.modelName,
    apiKey: form.apiKey,
    enableWebSearch: form.enableWebSearch,
    webSearchProvider: form.webSearchProvider,
  })
  showSavePresetDialog.value = false
  presetName.value = ''
}

async function testConnection() {
  saveConfig()
  await travelStore.testConnection()
}

function saveConfig() {
  travelStore.saveConfig({
    name: form.name,
    apiUrl: form.apiUrl,
    apiKey: form.apiKey,
    modelName: form.modelName,
    maxTokens: form.maxTokens,
    temperature: form.temperature,
    enableWebSearch: form.enableWebSearch,
    webSearchProvider: form.webSearchProvider,
  })
  // 保存自定义配置后，切换到使用自定义配置
  travelStore.setUseDefaultConfig(false)
}

function saveImageConfig() {
  travelStore.saveImageConfig({
    name: imageForm.name,
    apiUrl: imageForm.apiUrl,
    apiKey: imageForm.apiKey,
    modelName: imageForm.modelName,
    size: imageForm.size,
    quality: imageForm.quality,
  })
}
</script>

<template>
  <div class="card p-5">
    <div class="mb-5">
      <h2 class="text-lg font-semibold text-monet-dark mb-2 flex items-center gap-2">
        <span class="text-xl">🗺️</span>
        旅游攻略AI配置
      </h2>
      <p class="text-monet-charcoal text-sm">配置用于生成旅游攻略的 AI 服务（推荐使用支持联网搜索的模型）</p>
    </div>

    <div class="mb-5 flex gap-2 p-1 bg-gray-100 rounded-lg">
      <button
        type="button"
        @click="activeConfigTab = 'text'"
        class="flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all"
        :class="activeConfigTab === 'text' ? 'bg-white text-monet-sky-dark shadow-sm' : 'text-gray-600 hover:text-gray-800'"
      >
        攻略模型
      </button>
      <button
        type="button"
        @click="activeConfigTab = 'image'"
        class="flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all"
        :class="activeConfigTab === 'image' ? 'bg-white text-monet-sky-dark shadow-sm' : 'text-gray-600 hover:text-gray-800'"
      >
        图片模型
      </button>
    </div>

    <div v-if="activeConfigTab === 'image'" class="space-y-4">
      <div class="p-4 bg-gradient-to-r from-rose-50 to-orange-50 rounded-lg border border-orange-100">
        <h3 class="font-medium text-monet-dark mb-1">爆款海报图片配置</h3>
        <p class="text-sm text-monet-charcoal">
          使用 OpenAI 官方图片生成接口，用攻略内容生成竖版旅行海报。API 地址通常填写
          <code class="bg-white/70 px-1 rounded">https://api.openai.com/v1</code>。
        </p>
      </div>

      <form @submit.prevent="saveImageConfig" class="space-y-4">
        <div>
          <label class="label text-sm">API 地址 <span class="text-red-500">*</span></label>
          <input
            v-model="imageForm.apiUrl"
            type="url"
            class="input text-sm py-2.5"
            placeholder="https://api.openai.com/v1"
            required
          />
        </div>

        <div>
          <label class="label text-sm">API Key <span class="text-red-500">*</span></label>
          <div class="relative">
            <input
              v-model="imageForm.apiKey"
              :type="showImageApiKey ? 'text' : 'password'"
              class="input text-sm py-2.5 pr-10"
              placeholder="输入 OpenAI API Key"
              required
            />
            <button
              type="button"
              @click="showImageApiKey = !showImageApiKey"
              class="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-monet-charcoal hover:text-monet-sage transition-colors"
            >
              <EyeIcon :size="16" :class="showImageApiKey ? 'text-monet-sage' : ''" />
            </button>
          </div>
        </div>

        <div>
          <label class="label text-sm">模型名称 <span class="text-red-500">*</span></label>
          <input
            v-model="imageForm.modelName"
            type="text"
            class="input text-sm py-2.5"
            placeholder="gpt-image-1"
            required
          />
        </div>

        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="label text-sm">图片尺寸</label>
            <select v-model="imageForm.size" class="input text-sm py-2.5">
              <option value="1024x1536">竖版 1024x1536</option>
              <option value="1024x1024">方图 1024x1024</option>
              <option value="1536x1024">横版 1536x1024</option>
              <option value="auto">自动</option>
            </select>
          </div>
          <div>
            <label class="label text-sm">质量</label>
            <select v-model="imageForm.quality" class="input text-sm py-2.5">
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
              <option value="auto">Auto</option>
            </select>
          </div>
        </div>

        <button type="submit" class="btn btn-primary w-full text-sm py-2.5 flex items-center justify-center gap-2">
          <SaveIcon :size="14" />
          保存图片配置
        </button>
      </form>

      <div
        v-if="travelStore.isImageConfigured"
        class="p-3 rounded-lg text-sm bg-green-50 text-green-800"
      >
        图片生成配置已保存，可在攻略结果页生成爆款海报。
      </div>
    </div>

    <template v-else>

    <!-- 配置模式切换 -->
    <div class="mb-5">
      <div class="flex gap-2 p-1 bg-gray-100 rounded-lg">
        <button
          type="button"
          @click="useDefaultConfigAction"
          :disabled="!travelStore.hasDefaultConfig"
          class="flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all"
          :class="configMode === 'default' 
            ? 'bg-white text-monet-sky-dark shadow-sm' 
            : 'text-gray-600 hover:text-gray-800'"
        >
          <span class="flex items-center justify-center gap-2">
            <span>🌐</span>
            使用默认配置
          </span>
        </button>
        <button
          type="button"
          @click="useCustomConfigAction"
          class="flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all"
          :class="configMode === 'custom' 
            ? 'bg-white text-monet-sky-dark shadow-sm' 
            : 'text-gray-600 hover:text-gray-800'"
        >
          <span class="flex items-center justify-center gap-2">
            <SettingsIcon :size="14" />
            自定义配置
          </span>
        </button>
      </div>
    </div>

    <!-- 默认配置信息展示 -->
    <div v-if="configMode === 'default'" class="space-y-4">
      <div v-if="travelStore.isLoadingDefaultConfig" class="p-4 bg-gray-50 rounded-lg text-center">
        <ClockIcon :size="20" class="animate-spin mx-auto mb-2 text-monet-sky-dark" />
        <p class="text-sm text-gray-600">正在获取默认配置...</p>
      </div>
      
      <div v-else-if="travelStore.hasDefaultConfig" class="space-y-4">
        <!-- 默认配置卡片 -->
        <div class="p-4 bg-gradient-to-r from-green-50 to-emerald-50 rounded-lg border border-green-200">
          <div class="flex items-start gap-3">
            <div class="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
              <span class="text-lg">✓</span>
            </div>
            <div class="flex-1">
              <h3 class="font-medium text-green-800 mb-1">默认配置已启用</h3>
              <p class="text-sm text-green-700 mb-3">
                {{ travelStore.defaultConfigInfo?.message }}
              </p>
              
              <!-- 模型信息 -->
              <div class="bg-white/60 rounded-lg p-3 space-y-2">
                <div class="flex items-center justify-between">
                  <span class="text-sm text-gray-600">模型名称</span>
                  <span class="text-sm font-medium text-monet-dark">
                    {{ travelStore.defaultConfigInfo?.model || '未知' }}
                  </span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-sm text-gray-600">API 地址</span>
                  <span class="text-sm text-gray-400 italic">已隐藏（安全保护）</span>
                </div>
                <div class="flex items-center justify-between">
                  <span class="text-sm text-gray-600">API Key</span>
                  <span class="text-sm text-gray-400 italic">已隐藏（安全保护）</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 提示信息 -->
        <div class="p-3 bg-blue-50 rounded-lg border border-blue-100">
          <p class="text-xs text-blue-700">
            <span class="font-medium">提示：</span>
            默认配置由系统管理员维护，您可以直接使用。如需使用自己的 AI 服务，请切换到"自定义配置"。
          </p>
        </div>
      </div>
      
      <div v-else class="p-4 bg-orange-50 rounded-lg border border-orange-200">
        <div class="flex items-start gap-3">
          <div class="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center flex-shrink-0">
            <span class="text-lg">⚠️</span>
          </div>
          <div>
            <h3 class="font-medium text-orange-800 mb-1">默认配置不可用</h3>
            <p class="text-sm text-orange-700">
              {{ travelStore.defaultConfigInfo?.message || '系统未配置默认 AI 服务，请使用自定义配置。' }}
            </p>
            <button
              type="button"
              @click="useCustomConfigAction"
              class="mt-3 px-4 py-2 bg-orange-500 text-white text-sm rounded-lg hover:bg-orange-600 transition-colors"
            >
              配置自定义 AI 服务
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 自定义配置表单 -->
    <form v-else @submit.prevent="saveConfig" class="space-y-4">
      <!-- 预设选择 -->
      <div>
        <label class="label text-sm">快捷预设</label>
        <div class="flex flex-wrap gap-2">
          <div
            v-for="preset in travelStore.presets"
            :key="preset.id"
            class="relative group"
          >
            <button
              type="button"
              @click="applyPreset(preset.id)"
              class="px-3 py-1.5 text-sm rounded-lg border border-monet-sage text-monet-sage hover:bg-monet-sage hover:text-white transition-colors flex items-center gap-1.5"
            >
              <span v-if="preset.id.includes('zhipu')" class="text-xs">🔍</span>
              {{ preset.name }}
            </button>
            <button
              type="button"
              @click="deletePreset(preset.id, $event)"
              class="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 text-white rounded-full text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
              title="删除预设"
            >
              ×
            </button>
          </div>
        </div>
        <p class="text-xs text-gray-400 mt-1">
          🔍 标记表示支持联网搜索（推荐用于旅游攻略）
        </p>
      </div>

      <!-- API URL -->
      <div>
        <label class="label text-sm">
          API 地址 <span class="text-red-500">*</span>
        </label>
        <input
          v-model="form.apiUrl"
          type="url"
          class="input text-sm py-2.5"
          placeholder="https://open.bigmodel.cn/api/paas/v4"
          required
        />
        <!-- URL 自动修复提示 -->
        <div v-if="urlNeedsFix" class="mt-1.5 p-2 bg-yellow-50 rounded-lg border border-yellow-200">
          <p class="text-xs text-yellow-700 mb-1">
            ⚠️ 检测到 URL 可能缺少标准后缀
          </p>
          <p class="text-xs text-yellow-600 mb-2">
            建议修改为: <code class="bg-yellow-100 px-1 rounded">{{ normalizedUrl }}</code>
          </p>
          <button
            type="button"
            @click="autoFixUrl"
            class="text-xs px-2 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600 transition-colors"
          >
            自动修复
          </button>
        </div>
        <!-- 服务商识别提示 -->
        <div v-else-if="providerInfo" class="mt-1.5">
          <div class="flex items-center gap-2">
            <span
              class="text-xs px-2 py-0.5 rounded-full"
              :class="providerInfo.isProxy ? 'bg-orange-100 text-orange-700' : (providerInfo.supportsWebSearch ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600')"
            >
              {{ providerInfo.name }}
            </span>
            <span v-if="providerInfo.supportsWebSearch" class="text-xs text-green-600">
              ✓ 支持联网搜索
            </span>
            <span v-else-if="providerInfo.isProxy" class="text-xs text-orange-600">
              ⚠ 中转站模式
            </span>
            <span v-else class="text-xs text-gray-500">
              不支持联网搜索
            </span>
          </div>
          <!-- 中转站提示 -->
          <div v-if="providerInfo.isProxy" class="mt-1.5 p-2 bg-orange-50 rounded-lg border border-orange-200 text-xs">
            <p class="text-orange-700 font-medium mb-1">中转站使用提示：</p>
            <ul class="text-orange-600 space-y-0.5 list-disc list-inside">
              <li>请确保 URL 包含正确后缀（通常是 <code class="bg-orange-100 px-1 rounded">/v1</code>）</li>
              <li>中转站不支持联网搜索功能，攻略将基于模型知识生成</li>
              <li>模型名称需与中转站支持的名称一致</li>
            </ul>
          </div>
        </div>
      </div>

      <!-- 常用 API 地址参考 -->
      <details class="border border-gray-200 rounded-lg p-3 bg-gray-50">
        <summary class="cursor-pointer font-medium text-monet-charcoal text-sm">
          📋 常用 API 地址参考
        </summary>
        <div class="mt-3 space-y-2 text-xs">
          <div class="p-2 bg-white rounded border border-gray-100">
            <div class="flex items-center gap-2 mb-1">
              <span class="font-medium text-monet-charcoal">智谱 GLM</span>
              <span class="px-1.5 py-0.5 bg-green-100 text-green-700 rounded text-[10px]">支持联网</span>
            </div>
            <code class="text-gray-600 break-all">https://open.bigmodel.cn/api/paas/v4</code>
            <p class="text-gray-400 mt-1">模型: glm-4, glm-4-plus</p>
          </div>
          <div class="p-2 bg-white rounded border border-gray-100">
            <div class="flex items-center gap-2 mb-1">
              <span class="font-medium text-monet-charcoal">Kimi / 月之暗面</span>
              <span class="px-1.5 py-0.5 bg-green-100 text-green-700 rounded text-[10px]">支持联网</span>
            </div>
            <code class="text-gray-600 break-all">https://api.moonshot.cn/v1</code>
            <p class="text-gray-400 mt-1">模型: moonshot-v1-8k, moonshot-v1-32k, moonshot-v1-128k</p>
          </div>
          <div class="p-2 bg-white rounded border border-gray-100">
            <div class="flex items-center gap-2 mb-1">
              <span class="font-medium text-monet-charcoal">DeepSeek</span>
            </div>
            <code class="text-gray-600 break-all">https://api.deepseek.com/v1</code>
            <p class="text-gray-400 mt-1">模型: deepseek-chat, deepseek-coder</p>
          </div>
          <div class="p-2 bg-white rounded border border-gray-100">
            <div class="flex items-center gap-2 mb-1">
              <span class="font-medium text-monet-charcoal">阿里云通义</span>
            </div>
            <code class="text-gray-600 break-all">https://dashscope.aliyuncs.com/compatible-mode/v1</code>
            <p class="text-gray-400 mt-1">模型: qwen-turbo, qwen-plus, qwen-max</p>
          </div>
          <div class="p-2 bg-white rounded border border-gray-100">
            <div class="flex items-center gap-2 mb-1">
              <span class="font-medium text-monet-charcoal">OpenAI</span>
            </div>
            <code class="text-gray-600 break-all">https://api.openai.com/v1</code>
            <p class="text-gray-400 mt-1">模型: gpt-4, gpt-4-turbo, gpt-3.5-turbo</p>
          </div>
        </div>
      </details>

      <!-- API Key -->
      <div>
        <label class="label text-sm">
          API Key <span class="text-red-500">*</span>
        </label>
        <div class="relative">
          <input
            v-model="form.apiKey"
            :type="showApiKey ? 'text' : 'password'"
            class="input text-sm py-2.5 pr-10"
            placeholder="输入你的 API Key"
            required
          />
          <button
            type="button"
            @click="showApiKey = !showApiKey"
            class="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-monet-charcoal hover:text-monet-sage transition-colors"
          >
            <EyeIcon :size="16" :class="showApiKey ? 'text-monet-sage' : ''" />
          </button>
        </div>
      </div>

      <!-- Model Name -->
      <div>
        <label class="label text-sm">
          模型名称 <span class="text-red-500">*</span>
        </label>
        <input
          v-model="form.modelName"
          type="text"
          class="input text-sm py-2.5"
          placeholder="glm-4 / glm-4-plus"
          required
        />
      </div>

      <!-- 联网搜索设置 -->
      <div class="border border-green-200 rounded-lg p-3 bg-green-50/50">
        <div class="flex items-center gap-2 mb-3">
          <input
            v-model="form.enableWebSearch"
            type="checkbox"
            id="travelEnableWebSearch"
            class="w-4 h-4 rounded border-gray-300 text-green-600 focus:ring-green-500"
          />
          <label for="travelEnableWebSearch" class="text-sm font-medium text-monet-charcoal flex items-center gap-1">
            <span class="text-base">🔍</span>
            启用联网搜索（推荐）
          </label>
        </div>
        <div v-if="form.enableWebSearch" class="space-y-3">
          <div>
            <label class="label text-sm">搜索服务商</label>
            <select
              v-model="form.webSearchProvider"
              class="input text-sm py-2"
            >
              <option value="auto">自动检测</option>
              <option value="zhipu">智谱 GLM</option>
              <option value="kimi">Kimi / 月之暗面</option>
              <option value="qwen">通义千问</option>
              <option value="doubao">豆包 (字节)</option>
              <option value="perplexity">Perplexity</option>
              <option value="gemini">Google Gemini</option>
            </select>
          </div>
          <!-- 服务商检测提示 -->
          <div v-if="form.webSearchProvider === 'auto'" class="p-2 bg-white rounded border border-green-100">
            <p class="text-xs text-green-700">
              <span class="font-medium">检测结果：</span>
              {{ activeProvider === 'zhipu' ? '智谱 GLM' : 
                 activeProvider === 'kimi' ? 'Kimi / 月之暗面' : 
                 activeProvider === 'qwen' ? '通义千问' : 
                 activeProvider === 'doubao' ? '豆包' : 
                 activeProvider === 'perplexity' ? 'Perplexity' : 
                 activeProvider === 'gemini' ? 'Google Gemini' : '未知服务商' }}
              <span v-if="providerSupportsWebSearch" class="text-green-600">✓ 支持联网</span>
              <span v-else class="text-orange-600">⚠ 不支持联网</span>
            </p>
          </div>
          <!-- 不支持联网的警告 -->
          <div v-if="!providerSupportsWebSearch" class="p-2 bg-orange-50 rounded border border-orange-200">
            <p class="text-xs text-orange-700">
              ⚠️ 当前服务商不支持内置联网搜索。建议使用智谱GLM、Kimi、通义千问等支持联网的模型，以获取小红书、携程、抖音等平台的最新旅游攻略。
            </p>
          </div>
          <!-- 联网搜索说明 -->
          <div v-else class="p-2 bg-green-50 rounded border border-green-100">
            <p class="text-xs text-green-700">
              ✓ 启用联网搜索后，AI将自动搜索小红书、携程、抖音等平台的最新旅游攻略，为您提供更准确的推荐。
            </p>
          </div>
        </div>
        <p v-else class="text-xs text-gray-500">
          启用后可搜索小红书、携程、抖音等平台的最新旅游攻略
        </p>
      </div>

      <!-- 高级选项 -->
      <details class="border border-gray-200 rounded-lg p-3">
        <summary class="cursor-pointer font-medium text-monet-charcoal text-sm flex items-center gap-2">
          <SettingsIcon :size="14" />
          高级选项
        </summary>
        <div class="mt-3 space-y-3">
          <div>
            <label class="label text-sm">最大 Tokens（建议 8000-32000）</label>
            <input
              v-model.number="form.maxTokens"
              type="number"
              class="input text-sm py-2"
              min="1000"
              max="128000"
            />
            <p class="text-xs text-gray-400 mt-1">
              生成旅游攻略需要较多 tokens，建议设置 16000 以上
            </p>
          </div>
          <div>
            <label class="label text-sm">Temperature: {{ form.temperature }}</label>
            <input
              v-model.number="form.temperature"
              type="range"
              class="w-full h-2"
              min="0"
              max="2"
              step="0.1"
            />
          </div>
        </div>
      </details>

      <!-- 操作按钮 -->
      <div class="flex gap-3 pt-3">
        <button
          type="button"
          @click="testConnection"
          :disabled="travelStore.isTesting"
          class="btn btn-secondary flex-1 text-sm py-2.5 flex items-center justify-center gap-2"
        >
          <ClockIcon v-if="travelStore.isTesting" :size="14" class="animate-spin" />
          <span>{{ travelStore.isTesting ? '测试中...' : '测试连接' }}</span>
        </button>
        <button type="submit" class="btn btn-primary flex-1 text-sm py-2.5 flex items-center justify-center gap-2">
          <SaveIcon :size="14" />
          保存配置
        </button>
      </div>

      <!-- 保存为预设按钮 -->
      <div>
        <button
          type="button"
          @click="openSavePresetDialog"
          :disabled="!form.apiUrl || !form.apiKey || !form.modelName"
          class="w-full btn btn-secondary text-sm py-2 border-dashed flex items-center justify-center gap-2"
        >
          <SaveIcon :size="14" />
          保存为快捷预设
        </button>
      </div>
    </form>

    <!-- 测试结果（仅自定义配置模式显示） -->
    <div
      v-if="configMode === 'custom' && travelStore.testResult"
      class="mt-4 p-3 rounded-lg text-sm"
      :class="travelStore.testResult.success ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'"
    >
      <p class="font-medium">{{ travelStore.testResult.message }}</p>
      <p v-if="travelStore.testResult.responseTime" class="mt-1">
        响应时间: {{ travelStore.testResult.responseTime }}ms
      </p>
    </div>

    <!-- 保存预设对话框 -->
    <Teleport to="body">
      <div
        v-if="showSavePresetDialog"
        class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
        @mousedown.self="showSavePresetDialog = false"
      >
        <div class="bg-white rounded-xl p-5 w-full max-w-sm mx-4 shadow-xl" @mousedown.stop>
          <h3 class="text-lg font-semibold text-monet-dark mb-3">保存为快捷预设</h3>
          <div class="mb-3">
            <label class="label text-sm">预设名称</label>
            <input
              v-model="presetName"
              type="text"
              class="input text-sm py-2"
              placeholder="输入预设名称"
              @keyup.enter="saveAsPreset"
            />
          </div>
          <div class="flex gap-2">
            <button
              type="button"
              @click="showSavePresetDialog = false"
              class="btn btn-secondary flex-1 py-2 text-sm"
            >
              取消
            </button>
            <button
              type="button"
              @click="saveAsPreset"
              :disabled="!presetName.trim()"
              class="btn btn-primary flex-1 py-2 text-sm"
            >
              保存
            </button>
          </div>
        </div>
      </div>
    </Teleport>
    </template>
  </div>
</template>
