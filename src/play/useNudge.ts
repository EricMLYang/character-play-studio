import { useEffect } from 'react'
import { isSpeaking, say } from '../lib/audio'

/** 沒碰、也沒聲音幾毫秒就算停住了 */
const WAIT = 9000
/** 同一句最多提醒幾次（每次打開 App）：他在看圖、大人在講解的時候不要一直催 */
const MOST = 6

/** 看得到、按得下去、沒被別的東西蓋住 */
const onTop = (el: HTMLElement) => {
  if ((el as HTMLButtonElement).disabled) return false
  const q = el.getBoundingClientRect()
  const hit = q.width > 0 && document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)
  return Boolean(hit) && el.contains(hit as Node)
}

/**
 * 帶路時（guide.ts）孩子停著不動：把接下來要做什麼再說一次。
 * 畫面上寫著「下一頁」他讀不到，沒有聲音就停在那裡了（2026-12-25 發呆測試：首頁以外六種畫面等 24 秒都沒人理他）。
 *
 * 等他動作的那個東西標 data-nudge="要說的話"，這裡只管時間：說過一次，要等他碰了畫面或換了畫面才會再說。
 * 描字格不走這裡：要一起閃該寫的那一筆，見 Strokes.tsx 的 coach。
 */
export function useNudge(on: boolean) {
  useEffect(() => {
    if (!on) return
    const times = new Map<string, number>()
    let since = performance.now(), told = false, was: string | undefined
    const restart = () => { since = performance.now(); told = false }
    const timer = window.setInterval(() => {
      if (document.hidden) return
      const line = [...document.querySelectorAll<HTMLElement>('[data-nudge]')].find(onTop)?.dataset.nudge
      if (line !== was) { was = line; restart(); return }
      if (isSpeaking()) { since = performance.now(); return }
      if (!line || told || performance.now() - since < WAIT) return
      told = true
      const n = times.get(line) ?? 0
      if (n >= MOST) return
      times.set(line, n + 1)
      // 標記的東西一定在最上面（onTop），寶箱把背後的聲音壓住時也要說得出來
      say(line, 0.85, 1, true)
    }, 500)
    window.addEventListener('pointerdown', restart, true)
    window.addEventListener('keydown', restart, true)
    return () => {
      clearInterval(timer)
      window.removeEventListener('pointerdown', restart, true)
      window.removeEventListener('keydown', restart, true)
    }
  }, [on])
}
