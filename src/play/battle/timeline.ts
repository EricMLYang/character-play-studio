import type { CSSProperties } from 'react'
import { BEATS, ROUND_MS, type Beat, type School } from '../../../shared/battle.mjs'
import { blossom, boing, clink, flame, splash, whoosh, zap } from '../../lib/sfx'

/**
 * 出招排程：照 shared/battle.mjs 的 BEATS 換姿勢、放音效。CSS 讀的是同一組數字（BEAT_VARS 掛在舞台上），
 * 所以改節拍只改 BEATS；這裡和 CSS 都不寫毫秒數（tests/battle.test.mjs 擋著）。
 */

/** 命中那一格的聲音，依家族 */
const HIT_SOUND: Record<School, () => void> = {
  star: () => clink(),
  wind: () => boing(),
  bolt: () => zap(1, 2),
  leaf: () => blossom(1, 2),
  water: () => splash(),
  fire: () => flame(1, 2),
}

/** 掛在舞台上的 CSS 變數：--t-ready、--t-charge…（單位 ms），CSS 用 calc 推出各段動畫的延遲 */
export const BEAT_VARS = Object.fromEntries(
  Object.entries(BEATS).map(([beat, ms]) => [`--t-${beat}`, `${ms}ms`]),
) as CSSProperties

/**
 * 排一場出招：每一格到了呼叫 onBeat 換姿勢；發招咻一聲，命中放家族的聲音；整場演完呼叫 onEnd。
 * later 是畫面自己的計時器（離開、換英雄時一起清掉）。第 0 毫秒那一格（ready）當下就換，
 * 特效層也在這一刻掛上去，CSS 的延遲都從這裡算起。
 */
export function playMove(school: School, later: (ms: number, fn: () => void) => void, onBeat: (beat: Beat) => void, onEnd: () => void) {
  for (const [beat, ms] of Object.entries(BEATS) as [Beat, number][]) {
    const run = () => {
      onBeat(beat)
      if (beat === 'pose') whoosh()
      if (beat === 'hit') HIT_SOUND[school]()
    }
    if (ms === 0) run()
    else later(ms, run)
  }
  later(ROUND_MS, onEnd)
}
