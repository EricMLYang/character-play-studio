import { clamp01 } from './motion.ts'

const { sin, PI } = Math
export const landing = 2.08

// 老鼠踩到貓頭的瞬間，彈簧床先壓扁再彈回。第三口讓蛋糕另走一條拋物線。
export function cakePose(char: string, t: number, hits: number, tapAge: number) {
  const taste = ['甜', '酸', '苦'].includes(char)
  const action = clamp01((t - 1.36) / .37) * clamp01((3.45 - t) / .42)
  const jump = char === '跳'
  const crawl = char === '爬' ? action : 0
  const run = char === '跑' ? action : 0
  const hop = jump ? clamp01((t - landing + .68) / .68) : 0
  const rebound = jump ? clamp01((t - landing) / .83) : 0
  const contact = jump ? Math.max(0, 1 - Math.abs(t - landing) / .17) : 0
  const third = hits > 0 && hits % 3 === 0
  const fly = third ? clamp01(tapAge / .47) : 0
  const hat = third && fly === 1
  const nibble = sin(PI * clamp01(tapAge / .55))
  const catX = taste ? 561 : 599
  const catY = (taste ? 242 : 291) + 18 * contact + (hat ? 11 * sin(PI * clamp01((tapAge - .47) / .22)) : 0)
  const startX = taste ? 563 : 712
  const startY = taste ? 357 : 333
  return {
    taste, action, crawl, run, contact, hat, fly, nibble, catX, catY,
    mouseX: 429 + (catX - 429) * (hop - rebound) + crawl * 34 + run * sin(32 * t) * 5,
    mouseY: 252 - 110 * (hop - rebound) - 83 * sin(PI * hop) - 93 * sin(PI * rebound) +
      40 * contact - 16 * nibble + 27 * crawl,
    cakeX: startX + (catX - startX) * fly,
    cakeY: startY + (catY - (taste ? 115 : 101) - startY) * fly - 127 * sin(PI * fly),
  }
}
