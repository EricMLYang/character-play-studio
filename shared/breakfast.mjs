// 《一個蛋來吃餅》的早餐店今天來了一位新客人。
export const BREAKFAST_STORY = 'eggorder'
export const BREAKFAST = {
  invite: '大怪獸來早餐店了，去看看牠想吃什麼！',
  order: '我好熱！我要吃冰！',
  fire: '嗝！火把生麵糰烤成餅了！怪獸更熱啦，再選一個。',
  retry: '我要吃冰！',
  ice: '冰涼涼！呼，蛋殼帽飛走啦！',
}

export const breakfastLines = () => Object.values(BREAKFAST)
