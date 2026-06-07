import type { AIConfig, AIMessage, TravelGuideInput, TravelGuideResult, WebSearchProvider } from '@/types/ai'
import { TRAVEL_SYSTEM_PROMPT, buildTravelUserPrompt, buildIterationPrompt } from './prompts'
import { searchTravelGuides, formatSearchResultsForAI, type SearchResponse } from '@/services/search/client'

const PROXY_URL = import.meta.env.PROD 
  ? 'https://api.hyhljf.uno/api/ai' 
  : 'http://localhost:8787/api/ai'

/**
 * 默认 AI 配置信息（从后端获取，不包含敏感信息）
 */
export interface DefaultAIConfigInfo {
  available: boolean
  model: string | null
  message: string
}

/**
 * 获取默认 AI 配置信息
 * 只返回模型名，不返回 URL 和 API Key
 */
export async function getDefaultAIConfig(): Promise<DefaultAIConfigInfo> {
  try {
    const response = await fetch(`${PROXY_URL}/default-config`)
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    return await response.json()
  } catch (error) {
    return {
      available: false,
      model: null,
      message: error instanceof Error ? `无法获取默认配置：${error.message}` : '无法获取默认配置',
    }
  }
}

/**
 * 使用默认配置发送 AI 请求
 */
export async function sendDefaultAIRequest(
  messages: AIMessage[],
  options?: {
    max_tokens?: number
    temperature?: number
    tools?: unknown[]
  }
): Promise<{ success: boolean; content?: string; error?: string }> {
  try {
    const response = await fetch(`${PROXY_URL}/default-chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages,
        max_tokens: options?.max_tokens || 16000,
        temperature: options?.temperature ?? 0.7,
        tools: options?.tools,
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: { message: '请求失败' } }))
      return {
        success: false,
        error: errorData.error?.message || `HTTP ${response.status}`,
      }
    }

    const data = await response.json()
    
    if (!data.choices || !data.choices[0] || !data.choices[0].message) {
      return {
        success: false,
        error: data.error?.message || '响应格式异常',
      }
    }

    return {
      success: true,
      content: data.choices[0].message.content || '',
    }
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : '请求失败',
    }
  }
}

/**
 * 各 AI 服务商的标准 API URL 后缀
 */
export const API_URL_SUFFIXES: Record<string, { suffix: string; example: string; description: string }> = {
  'bigmodel.cn': {
    suffix: '/api/paas/v4',
    example: 'https://open.bigmodel.cn/api/paas/v4',
    description: '智谱 GLM（支持联网搜索）'
  },
  'moonshot': {
    suffix: '/v1',
    example: 'https://api.moonshot.cn/v1',
    description: 'Kimi / 月之暗面（支持联网搜索）'
  },
  'deepseek': {
    suffix: '/v1',
    example: 'https://api.deepseek.com/v1',
    description: 'DeepSeek'
  },
  'openai.com': {
    suffix: '/v1',
    example: 'https://api.openai.com/v1',
    description: 'OpenAI'
  },
  'dashscope': {
    suffix: '/compatible-mode/v1',
    example: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    description: '阿里云通义千问'
  },
  'baidu': {
    suffix: '/rpc/2.0/ai_custom/v1/wenxinworkshop/chat',
    example: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/chat',
    description: '百度文心一言'
  },
  'volces.com': {
    suffix: '/api/v3',
    example: 'https://ark.cn-beijing.volces.com/api/v3',
    description: '字节跳动豆包'
  }
}

/**
 * 标准化 API URL，自动补全缺失的后缀
 */
export function normalizeApiUrl(url: string): string {
  if (!url) return url

  // 移除末尾斜杠
  let normalized = url.trim().replace(/\/+$/, '')

  // 检查是否已经包含完整路径
  const lowerUrl = normalized.toLowerCase()

  // 智谱 GLM
  if (lowerUrl.includes('bigmodel.cn')) {
    if (!lowerUrl.includes('/api/paas/v')) {
      normalized = normalized.replace(/\/api.*$/, '') + '/api/paas/v4'
    }
    return normalized
  }

  // Kimi / 月之暗面
  if (lowerUrl.includes('moonshot')) {
    if (!lowerUrl.endsWith('/v1')) {
      normalized = normalized.replace(/\/v\d+$/, '') + '/v1'
    }
    return normalized
  }

  // DeepSeek
  if (lowerUrl.includes('deepseek')) {
    if (!lowerUrl.endsWith('/v1')) {
      normalized = normalized.replace(/\/v\d+$/, '') + '/v1'
    }
    return normalized
  }

  // OpenAI
  if (lowerUrl.includes('openai.com')) {
    if (!lowerUrl.endsWith('/v1')) {
      normalized = normalized.replace(/\/v\d+$/, '') + '/v1'
    }
    return normalized
  }

  // 阿里云通义
  if (lowerUrl.includes('dashscope')) {
    if (!lowerUrl.includes('/compatible-mode/v1')) {
      normalized = normalized.replace(/\/compatible-mode.*$/, '') + '/compatible-mode/v1'
    }
    return normalized
  }

  return normalized
}

/**
 * 根据 URL 获取服务商信息
 */
export function getProviderInfo(url: string): { name: string; supportsWebSearch: boolean; isProxy: boolean } | null {
  const lowerUrl = url.toLowerCase()

  if (lowerUrl.includes('bigmodel.cn')) {
    return { name: '智谱 GLM', supportsWebSearch: true, isProxy: false }
  }
  if (lowerUrl.includes('api.moonshot.cn')) {
    return { name: 'Kimi / 月之暗面', supportsWebSearch: true, isProxy: false }
  }
  if (lowerUrl.includes('deepseek.com')) {
    return { name: 'DeepSeek', supportsWebSearch: false, isProxy: false }
  }
  if (lowerUrl.includes('openai.com')) {
    return { name: 'OpenAI', supportsWebSearch: false, isProxy: false }
  }
  if (lowerUrl.includes('dashscope')) {
    return { name: '阿里云通义', supportsWebSearch: true, isProxy: false }
  }
  if (lowerUrl.includes('volces.com') || lowerUrl.includes('doubao')) {
    return { name: '豆包 (字节)', supportsWebSearch: true, isProxy: false }
  }

  // 未识别的域名视为中转站
  return { name: '中转站/第三方', supportsWebSearch: false, isProxy: true }
}

/**
 * 根据 API URL 自动检测服务商
 */
function detectProvider(apiUrl: string): WebSearchProvider {
  const url = apiUrl.toLowerCase()
  if (url.includes('bigmodel.cn')) return 'zhipu'
  if (url.includes('moonshot.cn')) return 'kimi'
  if (url.includes('perplexity')) return 'perplexity'
  if (url.includes('openai.com')) return 'openai'
  if (url.includes('googleapis.com') || url.includes('generativelanguage')) return 'gemini'
  if (url.includes('dashscope') || url.includes('aliyun')) return 'qwen'
  if (url.includes('volces.com') || url.includes('doubao')) return 'doubao'
  return 'none'
}

/**
 * 构建联网搜索工具配置
 */
function buildWebSearchTools(provider: WebSearchProvider): Record<string, unknown>[] | null {
  switch (provider) {
    case 'zhipu':
      // 智谱 GLM 联网搜索 - 简化配置，减少搜索时间
      return [{
        type: 'web_search',
        web_search: { 
          enable: true,
          // 不指定 search_query，让模型自动决定搜索内容
        }
      }]
    case 'kimi':
      return [{
        type: 'builtin_function',
        function: { name: '$web_search' }
      }]
    case 'qwen':
      return [{
        type: 'function',
        function: {
          name: 'web_search',
          description: '搜索互联网获取最新旅游信息'
        }
      }]
    case 'doubao':
      return [{
        type: 'web_search',
        web_search: { enable: true }
      }]
    case 'gemini':
      return [{
        google_search_retrieval: {}
      }]
    case 'perplexity':
    case 'openai':
    case 'none':
    case 'auto':
    default:
      return null
  }
}

export class TravelGuideClient {
  private config: AIConfig | null
  private useDefaultConfig: boolean

  constructor(config: AIConfig | null, useDefaultConfig: boolean = false) {
    this.useDefaultConfig = useDefaultConfig
    
    if (config) {
      this.config = {
        ...config,
        // 自动标准化 API URL
        apiUrl: normalizeApiUrl(config.apiUrl)
      }
    } else {
      this.config = null
    }
  }

  /**
   * 检查是否需要使用自建搜索服务
   * 当使用中转站或不支持联网的模型时，使用自建搜索
   */
  private shouldUseCustomSearch(): boolean {
    // 如果使用默认配置，默认不使用自建搜索（假设默认配置支持联网）
    if (this.useDefaultConfig) {
      return false
    }
    
    if (!this.config) return false
    
    // 如果用户明确关闭了联网搜索，则不搜索
    if (this.config.enableWebSearch === false) {
      return false
    }

    const providerInfo = getProviderInfo(this.config.apiUrl)
    
    // 如果是中转站或不支持联网搜索的服务商，使用自建搜索
    if (providerInfo?.isProxy || !providerInfo?.supportsWebSearch) {
      return true
    }

    return false
  }

  /**
   * 执行自建搜索，获取最新旅游信息
   */
  private async performCustomSearch(input: TravelGuideInput): Promise<string> {
    try {
      console.log('使用自建搜索服务获取最新旅游信息...')

      const searchResult: SearchResponse = await searchTravelGuides({
        destination: input.destination,
        attractions: input.attractions,
        departure: input.departure,
        days: input.days,
        engine: input.searchEngine || 'auto',
      })

      if (searchResult.success && searchResult.results.length > 0) {
        console.log(`搜索成功，使用引擎: ${searchResult.source}，获取到 ${searchResult.results.length} 条结果`)
        return formatSearchResultsForAI(searchResult.results)
      }

      console.log('搜索未返回结果')
      return ''
    } catch (error) {
      console.error('自建搜索失败:', error)
      return ''
    }
  }

  /**
   * 生成旅游攻略
   */
  async generateGuide(input: TravelGuideInput): Promise<TravelGuideResult> {
    let searchContext = ''

    // 如果需要使用自建搜索，先获取搜索结果
    if (this.shouldUseCustomSearch()) {
      searchContext = await this.performCustomSearch(input)
    }

    // 构建系统提示词
    let systemPrompt = TRAVEL_SYSTEM_PROMPT
    if (searchContext) {
      systemPrompt += `\n\n## 联网搜索结果\n\n${searchContext}`
    }

    const messages: AIMessage[] = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: buildTravelUserPrompt(input) }
    ]

    const response = await this.sendRequest(messages)
    const result = this.parseResponse(response)

    // 标记是否使用了联网搜索
    result.isWebSearchEnabled = this.useDefaultConfig || (this.config?.enableWebSearch !== false)
    result.dataTimestamp = new Date().toISOString()

    return result
  }

  /**
   * 迭代修改攻略
   */
  async iterateGuide(
    previousResult: TravelGuideResult,
    userFeedback: string
  ): Promise<TravelGuideResult> {
    const messages: AIMessage[] = [
      { role: 'system', content: TRAVEL_SYSTEM_PROMPT },
      {
        role: 'user',
        content: buildIterationPrompt(
          JSON.stringify(previousResult, null, 2),
          userFeedback
        )
      }
    ]

    const response = await this.sendRequest(messages)
    return this.parseResponse(response)
  }

  /**
   * 发送请求到 AI API（带联网搜索）
   */
  private async sendRequest(messages: AIMessage[]): Promise<string> {
    // 如果使用默认配置，调用默认配置的 API
    if (this.useDefaultConfig) {
      return this.sendDefaultRequest(messages)
    }
    
    if (!this.config) {
      throw new Error('没有可用的 AI 配置')
    }
    
    const url = `${PROXY_URL}/chat`

    const requestBody: Record<string, unknown> = {
      apiUrl: this.config.apiUrl,
      apiKey: this.config.apiKey,
      model: this.config.modelName,
      messages,
      max_tokens: this.config.maxTokens || 16000,  // 增加到 16000
      temperature: this.config.temperature ?? 0.7,
    }

    // 根据配置添加联网搜索参数
    if (this.config.enableWebSearch !== false) {
      const provider = this.config.webSearchProvider === 'auto' || !this.config.webSearchProvider
        ? detectProvider(this.config.apiUrl)
        : this.config.webSearchProvider
      
      const tools = buildWebSearchTools(provider)
      if (tools) {
        requestBody.tools = tools
      }
    }

    // 创建 AbortController 用于超时控制
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 600000) // 10 分钟超时

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        // 特殊处理 404 错误
        if (response.status === 404) {
          throw new Error('后端代理服务未启动，请先启动 server 服务（在 server 目录运行 npm run dev）')
        }
        // 特殊处理 504 超时错误
        if (response.status === 504) {
          throw new Error('AI 服务响应超时。智谱 GLM 联网搜索需要较长时间，请耐心等待或减少景点数量。')
        }
        // 特殊处理 502 错误
        if (response.status === 502) {
          throw new Error('AI 服务暂时不可用。可能原因：1) API 地址不正确；2) 中转站不支持当前请求。请检查 API 配置')
        }
        const errorData = await response.json().catch(() => ({ error: { message: '请求失败' } }))
        throw new Error(errorData.error?.message || `HTTP ${response.status}`)
      }

      const data = await response.json()

      // 检查响应格式
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        console.error('AI 响应格式异常:', data)
        throw new Error(data.error?.message || data.message || 'AI 响应格式异常，请检查 API 配置')
      }

      return data.choices[0].message.content || ''
    } catch (error: unknown) {
      clearTimeout(timeoutId)
      
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('请求超时（10分钟）。智谱 GLM 联网搜索可能需要更长时间，建议减少景点数量或关闭联网搜索。')
      }
      
      throw error
    }
  }

  /**
   * 使用默认配置发送请求
   */
  private async sendDefaultRequest(messages: AIMessage[]): Promise<string> {
    const url = `${PROXY_URL}/default-chat`

    // 创建 AbortController 用于超时控制
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 600000) // 10 分钟超时

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages,
          max_tokens: 16000,
          temperature: 0.7,
        }),
        signal: controller.signal,
      })

      clearTimeout(timeoutId)

      if (!response.ok) {
        if (response.status === 503) {
          throw new Error('默认 AI 配置未设置，请联系管理员或配置您自己的 AI 服务')
        }
        if (response.status === 404) {
          throw new Error('后端代理服务未启动')
        }
        const errorData = await response.json().catch(() => ({ error: { message: '请求失败' } }))
        throw new Error(errorData.error?.message || `HTTP ${response.status}`)
      }

      const data = await response.json()

      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        console.error('AI 响应格式异常:', data)
        throw new Error(data.error?.message || data.message || 'AI 响应格式异常')
      }

      return data.choices[0].message.content || ''
    } catch (error: unknown) {
      clearTimeout(timeoutId)
      
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('请求超时（10分钟）')
      }
      
      throw error
    }
  }

  /**
   * 尝试修复不完整的 JSON
   */
  private attemptFixJSON(jsonStr: string): string | null {
    try {
      // 尝试找到最后一个完整的对象并补全
      let fixed = jsonStr

      // 检查是否在字符串值中截断
      const lastQuoteIndex = jsonStr.lastIndexOf('"')
      if (lastQuoteIndex > 0 && !jsonStr.slice(lastQuoteIndex).includes('"')) {
        // 如果最后一个引号没有闭合，补全它
        fixed = jsonStr.slice(0, lastQuoteIndex) + '"'
      }

      // 移除可能的不完整对象
      // 查找最后一个完整的 } 后面的内容
      const lastCompleteObject = fixed.lastIndexOf('}')
      if (lastCompleteObject > 0) {
        const afterLastObject = fixed.slice(lastCompleteObject + 1).trim()
        if (afterLastObject && !afterLastObject.startsWith(',') && !afterLastObject.startsWith(']') && !afterLastObject.startsWith('}')) {
          // 如果后面有不完整的对象，截断它
          fixed = fixed.slice(0, lastCompleteObject + 1)
        }
      }

      // 补全缺失的数组和对象括号
      const openBraces = (fixed.match(/\{/g) || []).length
      const closeBraces = (fixed.match(/\}/g) || []).length
      if (openBraces > closeBraces) {
        fixed += '}'.repeat(openBraces - closeBraces)
      }

      const openBrackets = (fixed.match(/\[/g) || []).length
      const closeBrackets = (fixed.match(/\]/g) || []).length
      if (openBrackets > closeBrackets) {
        fixed += ']'.repeat(openBrackets - closeBrackets)
      }

      // 尝试解析
      JSON.parse(fixed)
      return fixed
    } catch (e) {
      console.log('自动修复失败:', e)
      return null
    }
  }

  /**
   * 解析 AI 响应
   */
  private parseResponse(content: string): TravelGuideResult {
    // 移除可能的 markdown 代码块标记
    let jsonStr = content.trim()
    
    // 尝试提取 JSON 代码块
    const jsonMatch = jsonStr.match(/```(?:json)?\s*([\s\S]*?)\s*```/)
    if (jsonMatch) {
      jsonStr = jsonMatch[1].trim()
    }
    
    // 尝试直接找到 JSON 对象
    if (!jsonStr.startsWith('{')) {
      const directMatch = jsonStr.match(/\{[\s\S]*\}/)
      if (directMatch) {
        jsonStr = directMatch[0]
      }
    }

    // 尝试修复不完整的 JSON
    let fixedJson = this.attemptFixJSON(jsonStr)
    
    // 如果修复失败，尝试直接解析
    if (!fixedJson) {
      fixedJson = jsonStr
    }
    
    try {
      const result = JSON.parse(fixedJson) as TravelGuideResult
      
      // 验证必要字段
      if (!result.schedule || !Array.isArray(result.schedule)) {
        throw new Error('缺少日程规划数据')
      }
      if (!result.budget) {
        throw new Error('缺少预算数据')
      }
      
      // 设置默认值
      result.food = result.food || []
      result.accommodation = result.accommodation || []
      result.tips = result.tips || []
      result.sources = result.sources || []
      
      return result
    } catch (e) {
      console.error('解析 AI 响应失败:', e)
      console.error('原始内容:', content)
      console.error('尝试修复的 JSON:', fixedJson)
      
      // 尝试部分恢复数据
      try {
        const partial = this.extractPartialData(content)
        if (partial) {
          return partial
        }
      } catch {
        // 忽略部分恢复的错误
      }
      
      throw new Error('AI 响应不完整，请重试。建议增加 maxTokens 或减少景点数量。')
    }
  }

  /**
   * 从不完整的响应中提取部分数据
   */
  private extractPartialData(content: string): TravelGuideResult | null {
    try {
      // 尝试提取 schedule 数组
      const scheduleMatch = content.match(/"schedule"\s*:\s*\[([\s\S]*?)\]/)
      if (!scheduleMatch) return null

      const scheduleStr = `[${scheduleMatch[1]}]`
      const fixedSchedule = this.attemptFixJSON(scheduleStr)
      if (!fixedSchedule) return null

      const schedule = JSON.parse(fixedSchedule)
      if (!Array.isArray(schedule) || schedule.length === 0) return null

      // 返回部分结果
      return {
        schedule,
        budget: {
          total: 0,
          transportation: [],
          accommodation: [],
          food: [],
          tickets: [],
          other: [],
          savingTips: [],
        },
        food: [],
        accommodation: [],
        tips: ['注意：部分数据可能不完整，请重新生成以获取完整攻略'],
        sources: [],
      }
    } catch {
      return null
    }
  }
}
