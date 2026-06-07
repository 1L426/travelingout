export interface HomeImageAsset {
  city: string
  province: string
  title: string
  label: string
  src: string
  kind: 'scenery' | 'food'
  source: string
  sourceUrl?: string
}

export const homeSceneryImages: HomeImageAsset[] = [
  {
    city: '北京',
    province: '北京市',
    title: '故宫暮色',
    label: '帝都中轴',
    src: '/images/home/forbidden-city.jpg',
    kind: 'scenery',
    source: 'Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Sunset_of_the_Forbidden_City_2006.JPG',
  },
  {
    city: '上海',
    province: '上海市',
    title: '陆家嘴天际线',
    label: '海派都会',
    src: '/images/home/shanghai-skyline.jpg',
    kind: 'scenery',
    source: 'Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Pudong_Shanghai_November_2017_panorama.jpg',
  },
  {
    city: '西安',
    province: '陕西省',
    title: '兵马俑',
    label: '秦风唐韵',
    src: '/images/home/terracotta-army.jpg',
    kind: 'scenery',
    source: 'Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Terracotta_Army_(54082561381).jpg',
  },
  {
    city: '香港',
    province: '香港特别行政区',
    title: '维多利亚港',
    label: '港岛夜色',
    src: '/images/home/hong-kong-harbour.jpg',
    kind: 'scenery',
    source: 'Wikimedia Commons',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Hong_Kong_Harbour_Night_2019-06-11.jpg',
  },
  {
    city: '广州',
    province: '广东省',
    title: '广州塔',
    label: '珠江夜色',
    src: '/images/home/guangzhou-canton-tower.jpg',
    kind: 'scenery',
    source: 'Unsplash',
    sourceUrl: 'https://unsplash.com/photos/canton-tower-stands-tall-over-a-hazy-cityscape-and-river-kMzMK36LCeA',
  },
]

export const homeFoodImages: HomeImageAsset[] = [
  {
    city: '北京',
    province: '北京市',
    title: '北京烤鸭',
    label: '酥皮与葱白',
    src: '/images/home/peking-duck.jpg',
    kind: 'food',
    source: 'Unsplash',
    sourceUrl: 'https://unsplash.com/photos/1553621042-f6e147245754',
  },
  {
    city: '上海',
    province: '上海市',
    title: '小笼包',
    label: '江南点心',
    src: '/images/home/xiaolongbao.jpg',
    kind: 'food',
    source: 'Unsplash',
    sourceUrl: 'https://unsplash.com/photos/1496116218417-1a781b1c416c',
  },
  {
    city: '成都',
    province: '四川省',
    title: '四川火锅',
    label: '红油沸腾',
    src: '/images/home/sichuan-hotpot.jpg',
    kind: 'food',
    source: 'Unsplash',
    sourceUrl: 'https://unsplash.com/photos/1569718212165-3a8278d5f624',
  },
  {
    city: '西安',
    province: '陕西省',
    title: '肉夹馍',
    label: '长安街头味',
    src: '/images/home/roujiamo.jpg',
    kind: 'food',
    source: 'Unsplash',
    sourceUrl: 'https://unsplash.com/photos/1529006557810-274b9b2fc783',
  },
]

export const posterTemplateImages = [
  '/模板/generated-1776952378028.png',
  '/模板/generated-1776957788038.png',
  '/模板/generated-1776958701024.png',
  '/模板/generated-1776958863263.png',
  '/模板/generated-1776959242375.png',
  '/模板/generated-1776959481965.png',
  '/模板/generated-1776959701572.png',
  '/模板/generated-1776959944378.png',
  '/模板/generated-1776960142619.png',
]
