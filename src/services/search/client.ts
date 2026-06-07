/**
 * 网络搜索服务 - 前端调用
 */

const PROXY_URL = import.meta.env.PROD 
  ? 'https://api.hyhljf.uno/api/search' 
  : 'http://localhost:8787/api/search'

// 搜索引擎类型
export type SearchEngineType = 'tavily' | 'serpapi' | 'auto'

export interface SearchResult {
  title: string
  link: string
  snippet: string
  source: string
  platform?: string
  publishDate?: string
}

export interface SearchResponse {
  success: boolean
  results: SearchResult[]
  totalResults: number
  searchTime: number
  source: string
  error?: string
}

export interface TravelSearchParams {
  destination: string
  attractions?: string[]
  departure?: string
  days?: number
  engine?: SearchEngineType
}

export interface SearchPlatform {
  id: string
  name: string
  description: string
}

// 搜索引擎信息
export interface SearchEngine {
  id: SearchEngineType
  name: string
  available: boolean
  quota: string
  description: string
  pros: string[]
  cons: string[]
}

export interface SearchEnginesResponse {
  engines: SearchEngine[]
  defaultEngine: SearchEngineType
}

/**
 * 检查搜索服务状态
 */
export async function checkSearchHealth(): Promise<{
  status: string
  engines: Record<string, boolean>
  availableEngines: string[]
  message: string
}> {
  try {
    const response = await fetch(`${PROXY_URL}/health`)
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    return await response.json()
  } catch (error) {
    return {
      status: 'error',
      engines: { duckduckgo: false },
      availableEngines: [],
      message: '搜索服务不可用，请确保后端服务已启动',
    }
  }
}

/**
 * 获取可用的搜索引擎列表
 */
export async function getSearchEngines(): Promise<SearchEnginesResponse> {
  try {
    const response = await fetch(`${PROXY_URL}/engines`)
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    return await response.json()
  } catch (error) {
    // 返回默认配置
    return {
      engines: [
        {
          id: 'auto',
          name: '自动选择',
          available: true,
          quota: '-',
          description: '自动选择最佳可用引擎',
          pros: ['智能切换', '保证可用'],
          cons: ['无法控制具体引擎'],
        },
      ],
      defaultEngine: 'auto',
    }
  }
}

/**
 * 通用网络搜索
 */
export async function webSearch(
  query: string,
  options?: {
    platforms?: string[]
    maxResults?: number
    language?: string
    region?: string
    engine?: SearchEngineType
  }
): Promise<SearchResponse> {
  try {
    const response = await fetch(`${PROXY_URL}/web`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        platforms: options?.platforms,
        maxResults: options?.maxResults || 10,
        language: options?.language || 'zh-CN',
        region: options?.region || 'cn',
        engine: options?.engine || 'auto',
      }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: '请求失败' }))
      throw new Error(errorData.error || `HTTP ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    return {
      success: false,
      results: [],
      totalResults: 0,
      searchTime: 0,
      source: 'error',
      error: error instanceof Error ? error.message : '搜索失败',
    }
  }
}

/**
 * 旅游攻略专用搜索
 */
export async function searchTravelGuides(params: TravelSearchParams): Promise<SearchResponse> {
  try {
    const response = await fetch(`${PROXY_URL}/travel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: '请求失败' }))
      throw new Error(errorData.error || `HTTP ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    return {
      success: false,
      results: [],
      totalResults: 0,
      searchTime: 0,
      source: 'error',
      error: error instanceof Error ? error.message : '搜索失败',
    }
  }
}

/**
 * 指定平台搜索
 */
export async function searchByPlatforms(
  query: string,
  platforms: string[]
): Promise<SearchResponse> {
  try {
    const response = await fetch(`${PROXY_URL}/platforms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, platforms }),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: '请求失败' }))
      throw new Error(errorData.error || `HTTP ${response.status}`)
    }

    return await response.json()
  } catch (error) {
    return {
      success: false,
      results: [],
      totalResults: 0,
      searchTime: 0,
      source: 'error',
      error: error instanceof Error ? error.message : '搜索失败',
    }
  }
}

/**
 * 获取支持的搜索平台列表
 */
export async function getSearchPlatforms(): Promise<SearchPlatform[]> {
  try {
    const response = await fetch(`${PROXY_URL}/platforms`)
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    const data = await response.json()
    return data.platforms || []
  } catch (error) {
    // 返回默认平台列表
    return [
      { id: 'xiaohongshu', name: '小红书', description: '生活方式分享平台' },
      { id: 'ctrip', name: '携程', description: '专业旅游平台' },
      { id: 'douyin', name: '抖音', description: '短视频平台' },
      { id: 'mafengwo', name: '马蜂窝', description: '旅游攻略社区' },
    ]
  }
}

/**
 * 将搜索结果格式化为 AI 上下文
 */
export function formatSearchResultsForAI(results: SearchResult[]): string {
  if (results.length === 0) {
    return '未找到相关搜索结果。'
  }

  const platformNames: Record<string, string> = {
    xiaohongshu: '小红书',
    ctrip: '携程',
    douyin: '抖音',
    mafengwo: '马蜂窝',
    qunar: '去哪儿',
    fliggy: '飞猪',
    dianping: '大众点评',
    weibo: '微博',
  }

  let context = '以下是从互联网搜索到的最新旅游攻略信息：\n\n'

  results.forEach((result, index) => {
    const platformLabel = result.platform ? `[${platformNames[result.platform] || result.platform}]` : ''
    context += `${index + 1}. ${platformLabel} ${result.title}\n`
    context += `   来源: ${result.source}\n`
    context += `   摘要: ${result.snippet}\n`
    if (result.publishDate) {
      context += `   时间: ${result.publishDate}\n`
    }
    context += '\n'
  })

  context += '\n请基于以上搜索结果，结合你的知识，为用户提供准确、实用的旅游建议。'

  return context
}
