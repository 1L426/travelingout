/**
 * AI配置接口
 */
export interface AIConfig {
  id: string
  name: string                  // 配置名称
  apiUrl: string                // API地址
  apiKey: string                // API密钥
  modelName: string             // 模型名称
  maxTokens: number             // 最大token数
  temperature: number           // 温度参数
  isDefault: boolean            // 是否默认配置
  enableWebSearch?: boolean     // 是否启用联网搜索
  webSearchProvider?: WebSearchProvider  // 联网搜索服务商
  createdAt: string
  updatedAt: string
}

/**
 * OpenAI 图片生成配置
 */
export interface ImageAIConfig {
  id: string
  name: string
  apiUrl: string
  apiKey: string
  modelName: string
  size: '1024x1024' | '1024x1536' | '1536x1024' | 'auto'
  quality: 'auto' | 'low' | 'medium' | 'high'
  createdAt: string
  updatedAt: string
}

// 联网搜索服务商类型
export type WebSearchProvider = 
  | 'zhipu'      // 智谱 GLM - 内置联网
  | 'kimi'       // Kimi/月之暗面 - 内置联网
  | 'perplexity' // Perplexity - 内置联网
  | 'openai'     // OpenAI - 需要 ChatGPT Plus 或 API with browsing
  | 'gemini'     // Google Gemini - 内置 Google Search
  | 'qwen'       // 通义千问 - 内置联网
  | 'doubao'     // 豆包/字节 - 内置联网
  | 'auto'       // 自动检测
  | 'none'       // 不支持

/**
 * 连接测试结果
 */
export interface ConnectionTestResult {
  success: boolean
  message: string
  responseTime?: number         // 响应时间(ms)
  modelInfo?: {
    name: string
    version?: string
  }
  error?: {
    code: string
    message: string
  }
}

/**
 * AI请求消息
 */
export interface AIMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/**
 * AI请求参数
 */
export interface AIRequest {
  model: string
  messages: AIMessage[]
  max_tokens?: number
  temperature?: number
  response_format?: {
    type: 'json_object' | 'text'
  }
}

/**
 * AI响应
 */
export interface AIResponse {
  id: string
  choices: {
    message: AIMessage
    finish_reason: string
  }[]
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

/**
 * 预设配置
 */
export interface AIPreset {
  id: string
  name: string
  apiUrl: string
  modelName: string
  apiKey?: string       // 用户保存的预设包含 API Key
  needsProxy?: boolean  // 是否需要通过代理访问
  description?: string  // 配置说明
  isCustom?: boolean    // 是否为用户自定义预设
  enableWebSearch?: boolean  // 是否支持联网搜索
  webSearchProvider?: WebSearchProvider  // 联网搜索服务商
}

/**
 * 预设配置列表 - 简化版，只保留自定义选项
 * 用户使用中转站，首次需要手动配置，之后可保存为预设
 */
export const AI_PRESETS: AIPreset[] = [
  {
    id: 'custom',
    name: '自定义',
    apiUrl: '',
    modelName: '',
    needsProxy: true,
    enableWebSearch: false,
    webSearchProvider: 'none',
    description: '自定义中转站 API 地址'
  },
]

/**
 * 智谱 Web Search 工具定义
 */
export interface ZhipuWebSearchTool {
  type: 'web_search'
  web_search: {
    enable?: boolean
    search_query?: string
  }
}

/**
 * 扩展 AI 请求参数（支持 tools）
 */
export interface AIRequestWithTools extends AIRequest {
  tools?: ZhipuWebSearchTool[]
}

/**
 * 搜索引擎类型
 */
export type SearchEngineType = 'tavily' | 'serpapi' | 'auto'

/**
 * 交通方式类型
 */
export type TransportationType = 'train' | 'high_speed_rail' | 'flight' | 'self_driving' | 'mixed'

/**
 * 旅游攻略输入参数
 */
export interface TravelGuideInput {
  departure: string
  destination: string
  attractions: string[]
  budget: number
  transportation: TransportationType
  days?: number
  preferences?: string
  travelers?: number              // 出游人数
  startDate?: string              // 开始日期 YYYY-MM-DD
  endDate?: string                // 结束日期 YYYY-MM-DD
  searchEngine?: SearchEngineType // 搜索引擎选择
}

/**
 * 日程活动
 */
export interface ScheduleActivity {
  time: string
  activity: string
  location: string
  duration: string
  tips?: string
}

/**
 * 每日行程
 */
export interface DaySchedule {
  day: number
  date?: string
  activities: ScheduleActivity[]
}

/**
 * 费用项目
 */
export interface BudgetItem {
  item: string
  cost: number
}

/**
 * 费用预算明细
 */
export interface BudgetBreakdown {
  total: number
  transportation: BudgetItem[]
  accommodation: BudgetItem[]
  food: BudgetItem[]
  tickets: BudgetItem[]
  other: BudgetItem[]
  savingTips: string[]
}

/**
 * 美食推荐
 */
export interface FoodRecommendation {
  name: string
  type: string
  address: string
  priceRange: string
  signature: string[]
  rating?: number
}

/**
 * 住宿推荐
 */
export interface AccommodationRecommendation {
  name: string
  type: string
  location: string
  priceRange: string
  features: string[]
  bookingTip?: string
}

/**
 * 旅游攻略结果
 */
export interface TravelGuideResult {
  schedule: DaySchedule[]
  budget: BudgetBreakdown
  food: FoodRecommendation[]
  accommodation: AccommodationRecommendation[]
  tips: string[]
  sources: string[]
  isWebSearchEnabled?: boolean    // 是否启用了联网搜索
  dataTimestamp?: string          // 数据获取时间
  holidayWarnings?: string[]      // 节假日提醒
}

export interface PosterGenerationInput {
  guide: TravelGuideResult
  travelInput?: TravelGuideInput
  templateHint?: string
  extraPrompt?: string
}

export interface PosterGenerationResult {
  imageUrl: string
  revisedPrompt?: string
  createdAt: string
}
