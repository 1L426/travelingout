import type {
  ImageAIConfig,
  PosterGenerationInput,
  PosterGenerationResult,
  TravelGuideResult,
} from '@/types/ai'

export function normalizeImageApiUrl(url: string): string {
  const trimmed = url.trim().replace(/\/+$/, '')
  if (!trimmed) return trimmed
  if (trimmed.endsWith('/images/generations')) return trimmed
  if (trimmed.endsWith('/v1')) return `${trimmed}/images/generations`
  return `${trimmed}/v1/images/generations`
}

function summarizeSchedule(guide: TravelGuideResult): string {
  return guide.schedule
    .slice(0, 4)
    .map(day => {
      const stops = day.activities
        .slice(0, 4)
        .map(a => `${a.time} ${a.activity} @ ${a.location}`)
        .join('；')
      return `DAY${day.day}: ${stops}`
    })
    .join('\n')
}

function summarizeFood(guide: TravelGuideResult): string {
  return guide.food
    .slice(0, 6)
    .map(food => `${food.name}(${food.signature.slice(0, 2).join('、') || food.type})`)
    .join('、')
}

function buildPosterPrompt(input: PosterGenerationInput): string {
  const guide = input.guide
  const travel = input.travelInput
  const destination = travel?.destination || guide.schedule[0]?.activities[0]?.location || '目的地'
  const days = travel?.days || guide.schedule.length || 3
  const people = travel?.travelers || 2
  const budget = guide.budget?.total || travel?.budget || 0
  const schedule = summarizeSchedule(guide)
  const foods = summarizeFood(guide)
  const templateHint = input.templateHint
    ? `参考模板风格：${input.templateHint}。`
    : '参考小红书爆款旅行攻略海报：大标题、手绘贴纸、地图路线、DAY 分区、真实旅行照片拼贴、醒目的收藏号召。'

  return `请生成一张竖版中文旅游攻略爆款海报，适合小红书/朋友圈分享。

目的地：${destination}
天数：${days}天
人数：${people}人
预算：人民币${budget}元
美食重点：${foods || '当地特色美食'}
行程摘要：
${schedule}

视觉要求：
- ${templateHint}
- 使用真实旅行摄影质感，包含城市地标、美食、路线贴纸、定位图标、手账纸张纹理。
- 主标题必须是中文大字，例如「${destination}${days}日游攻略」。
- 版式必须清晰：顶部大标题，中部 DAY1/DAY2/DAY3 分区，下方收藏提示。
- 色彩高对比、有传播感，但不要廉价荧光色；整体像专业旅行编辑海报。
- 海报内中文尽量少而大，避免生成密集小字。
- 不要出现真实二维码、价格误导、品牌 logo 或水印。

${input.extraPrompt ? `用户补充要求：${input.extraPrompt}` : ''}`
}

export class PosterImageClient {
  private config: ImageAIConfig

  constructor(config: ImageAIConfig) {
    this.config = {
      ...config,
      apiUrl: normalizeImageApiUrl(config.apiUrl),
    }
  }

  async generatePoster(input: PosterGenerationInput): Promise<PosterGenerationResult> {
    const response = await fetch(this.config.apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.config.apiKey}`,
      },
      body: JSON.stringify({
        model: this.config.modelName,
        prompt: buildPosterPrompt(input),
        n: 1,
        size: this.config.size,
        quality: this.config.quality,
        output_format: 'png',
      }),
    })

    const data = await response.json().catch(() => null)
    if (!response.ok) {
      const message = data?.error?.message || data?.message || `HTTP ${response.status}`
      throw new Error(`图片生成失败：${message}`)
    }

    const item = data?.data?.[0]
    if (!item) {
      throw new Error('图片生成失败：接口没有返回图片数据')
    }

    const imageUrl = item.b64_json
      ? `data:image/png;base64,${item.b64_json}`
      : item.url

    if (!imageUrl) {
      throw new Error('图片生成失败：响应中没有 b64_json 或 url')
    }

    return {
      imageUrl,
      revisedPrompt: item.revised_prompt,
      createdAt: new Date().toISOString(),
    }
  }
}
