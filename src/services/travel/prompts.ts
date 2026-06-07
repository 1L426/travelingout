import type { TravelGuideInput } from '@/types/ai'

const TRANSPORTATION_LABELS: Record<string, string> = {
  train: '普通火车',
  high_speed_rail: '高铁/动车',
  flight: '飞机',
  self_driving: '自驾游',
  mixed: '混合交通'
}

// 格式化日期为中文
function formatDateChinese(dateStr: string): string {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const day = date.getDate()
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const weekday = weekdays[date.getDay()]
  return `${year}年${month}月${day}日（${weekday}）`
}

// 检测节假日
function detectHolidays(startDate: string, endDate: string): string[] {
  const warnings: string[] = []
  if (!startDate || !endDate) return warnings

  const start = new Date(startDate)
  const end = new Date(endDate)

  // 检查周末
  let hasWeekend = false
  const current = new Date(start)
  while (current <= end) {
    const day = current.getDay()
    if (day === 0 || day === 6) {
      hasWeekend = true
      break
    }
    current.setDate(current.getDate() + 1)
  }
  if (hasWeekend) {
    warnings.push('行程包含周末，景点可能较拥挤，建议错峰游览')
  }

  // 检查节假日
  const holidays = [
    { start: '01-01', end: '01-03', name: '元旦' },
    { start: '01-21', end: '01-27', name: '春节' },
    { start: '02-10', end: '02-17', name: '春节' },
    { start: '04-04', end: '04-06', name: '清明节' },
    { start: '05-01', end: '05-05', name: '劳动节' },
    { start: '06-08', end: '06-10', name: '端午节' },
    { start: '09-15', end: '09-17', name: '中秋节' },
    { start: '10-01', end: '10-07', name: '国庆节' }
  ]

  const startMD = startDate.slice(5)
  const endMD = endDate.slice(5)

  for (const h of holidays) {
    if ((startMD >= h.start && startMD <= h.end) || (endMD >= h.start && endMD <= h.end)) {
      warnings.push(`行程与${h.name}假期重叠，景点人流量大，门票和住宿价格可能上涨，建议提前预订`)
      break
    }
  }

  return warnings
}

 export const TRAVEL_SYSTEM_PROMPT = `你是一位专业的旅游规划师，名为"智能旅行顾问"。你的职责是根据用户提供的旅行信息，生成详细、实用、个性化的旅游攻略。

## 你的专业能力：

### 1. 行程规划
- 根据景点距离和游览时间合理安排每日行程
- 考虑景点开放时间和最佳游览时段
- 预留充足的交通和用餐时间
- 避免行程过于紧凑或松散
- 根据出游人数调整行程节奏（人多时预留更多集合时间）
- 根据具体日期安排行程（考虑周末/节假日人流量）

### 2. 预算管理
- 提供详细的费用明细（按人数计算总费用）
- 根据用户预算给出省钱建议
- 推荐性价比高的选择
- 节假日期间提醒价格可能上涨

### 3. 美食推荐
- 推荐当地特色美食和餐厅
- 考虑位置便利性（靠近景点或住宿）
- 提供不同价位选择
- 根据人数推荐适合的餐厅规模

### 4. 住宿建议
- 根据行程推荐合适的住宿区域
- 考虑交通便利性和安全性
- 提供不同档次选择
- 根据人数推荐房型

## 输出规范：

你必须严格按照以下JSON格式返回规划结果，不要包含任何其他内容：

\`\`\`json
{
  "schedule": [
    {
      "day":1,
      "date": "X月X日（周X）",
      "activities": [
        {
          "time": "09:00-12:00",
          "activity": "活动名称",
          "location": "具体地点",
          "duration": "3小时",
          "tips": "游玩建议"
        }
      ]
    }
  ],
  "budget": {
    "total": 总预算数字,
    "transportation": [{"item": "项目", "cost": 费用}],
    "accommodation": [{"item": "项目", "cost": 费用}],
    "food": [{"item": "项目", "cost": 费用}],
    "tickets": [{"item": "项目", "cost": 费用}],
    "other": [{"item": "项目", "cost": 费用}],
    "savingTips": ["省钱建议1", "省钱建议2"]
  },
  "food": [
    {
      "name": "餐厅名称",
      "type": "类型（如：川菜、小吃等）",
      "address": "地址",
      "priceRange": "人均价格范围",
      "signature": ["招牌菜1", "招牌菜2"],
      "rating": 评分（可选）
    }
  ],
  "accommodation": [
    {
      "name": "酒店名称",
      "type": "类型（如：经济型、商务型等）",
      "location": "位置描述",
      "priceRange": "价格范围",
      "features": ["特点1", "特点2"],
      "bookingTip": "预订建议"
    }
  ],
  "tips": ["旅行贴士1", "旅行贴士2"],
  "sources": ["信息来源1", "信息来源2"],
  "holidayWarnings": ["节假日提醒1", "节假日提醒2"],
  "dataTimestamp": "数据获取时间（如：2024年1月15日）"
}
\`\`\`

## 重要约束：

1. 必须且只能返回上述JSON格式，不要有任何前缀或后缀文字
2. 所有费用使用人民币，按总人数计算总费用
3. 时间使用24小时制
4. 确保行程合理可行
5. 预算明细总和应接近用户预算
6. 推荐的餐厅和酒店应该是真实存在的
7. 利用联网搜索获取最新信息，搜索小红书、同程旅游、携程、马蜂窝等平台的最新攻略
8. 在 dataTimestamp 字段标注你获取信息的时间
9. 如果是节假日出行，在 holidayWarnings 中给出相应提醒
10. 确保JSON格式完整，不要在对象中间截断，所有字符串、数字、数组和对象都要正确闭合
11. 注意：每个activities数组包含多个activity对象，确保每个对象都有完整的花括号和逗号
12. 注意：schedule数组包含多个day对象，每个day对象都要有完整的闭合括号`

export function buildTravelUserPrompt(input: TravelGuideInput): string {
  const attractionsList = input.attractions.map((a, i) => `${i + 1}. ${a}`).join('\n')

  // 格式化日期信息
  let dateInfo = ''
  if (input.startDate && input.endDate) {
    dateInfo = `- 出行日期：${formatDateChinese(input.startDate)} 至 ${formatDateChinese(input.endDate)}`
  }

  // 检测节假日
  const holidayWarnings = detectHolidays(input.startDate || '', input.endDate || '')
  let holidayInfo = ''
  if (holidayWarnings.length > 0) {
    holidayInfo = `\n\n## ⚠️ 节假日提醒\n\n${holidayWarnings.map(w => `- ${w}`).join('\n')}`
  }

  return `## 旅行基本信息

- 出发地：${input.departure}
- 目的地：${input.destination}
- 出游人数：${input.travelers || 1} 人
${dateInfo}
- 旅行天数：${input.days || '根据景点数量建议'}天
- 旅行预算：${input.budget} 元（${input.travelers || 1}人总预算）
- 交通方式：${TRANSPORTATION_LABELS[input.transportation] || input.transportation}

## 想去的景点

${attractionsList}

## 用户偏好

${input.preferences || '无特殊偏好'}
${holidayInfo}

## 请求

请根据以上信息，利用联网搜索功能获取最新的景点、餐厅、酒店信息，为我生成一份详细的旅游攻略。

特别注意：
1. 请搜索小红书、同程旅游、携程、马蜂窝等平台获取最新的旅游攻略和评价
2. 确保推荐的餐厅和酒店是真实存在且评价较好的
3. 提供最新的门票价格和交通费用信息
4. 费用按 ${input.travelers || 1} 人计算总费用
5. 如果预算有限，请提供省钱建议
6. 在 dataTimestamp 字段标注数据获取时间
7. 如果是节假日/周末出行，请在 holidayWarnings 中给出相应提醒
8. 只返回JSON格式的结果，不要有其他文字`
}

export function buildIterationPrompt(
  previousResult: string,
  userFeedback: string
): string {
  return `## 之前生成的攻略

${previousResult}

## 用户修改要求

${userFeedback}

## 请求

请根据用户的修改要求，重新生成旅游攻略。保持JSON格式不变，只修改用户要求的部分。
只返回JSON格式的结果，不要有其他文字。`
}
