import type { ReactNode } from 'react'
import type { Fighter, School } from '../../../../shared/battle.mjs'

/** 每一種特效元件收到的東西：出招的那位角色（家族、飛行物 icon、元素 element…） */
export type FxProps = { hero: Fighter }

/**
 * 家族的軌跡：從出招的人到對手的那一道光。座標是 800×400 的舞台，一律從左打到右
 * （對手出招時整層翻轉，見 index.tsx 的 Effect）。
 *   星光、火球  直線        旋風  低弧線        葉片  高弧線
 *   雷電        鋸齒閃電，命中前後閃一下        水浪  一整片浪湧過去
 */
const TRAILS: Record<School, ReactNode> = {
  star: <path className="duel-trail" d="M200 242H603" pathLength="1" />,
  fire: <path className="duel-trail" d="M200 242H603" pathLength="1" />,
  wind: <path className="duel-trail" d="M200 242Q418 30 603 242" pathLength="1" />,
  leaf: <path className="duel-trail" d="M200 242Q399 -60 603 242" pathLength="1" />,
  bolt: <path className="duel-zap" d="M210 241L322 197L302 243L428 170L397 242L543 212L516 245L610 234" />,
  water: <path className="duel-wave" d="M190 290 Q280 345 380 238T528 200Q608 85 652 199Q591 168 626 289Q420 383 190 290" />,
}

export function Trail({ school }: { school: School }) {
  return <svg viewBox="0 0 800 400" preserveAspectRatio="none">{TRAILS[school]}</svg>
}
