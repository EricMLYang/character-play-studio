import type { CSSProperties, ReactNode } from 'react'
import type { Fighter, School } from '../../../../shared/battle.mjs'

/** 每一種特效元件收到的東西：出招的那位角色（家族、飛行物 icon、元素 element…） */
export type FxProps = { hero: Fighter }

/** 同一種零件的第幾個（CSS 的 --k）：位置、延遲用它錯開，不用一個一個寫 class */
export const nth = (k: number) => ({ '--k': k }) as CSSProperties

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
  return <svg className="duel-trace" viewBox="0 0 800 400" preserveAspectRatio="none">{TRAILS[school]}</svg>
}

/**
 * 飛行物：前面一顆，後面跟兩個越來越小、越來越淡的殘影（殘影晚一點出發，跟著同一條路）。
 * 招式的 icon 一律掛 duel-icon：描一圈家族光色的亮邊，深色的 icon 在夜空舞台上才看得見（battle-fx.css）。
 */
export function Projectile({ icon }: { icon: ReactNode }) {
  return <>
    {[2, 1].map((k) => <div key={k} className="duel-shot duel-ghost" style={nth(k)}><span className="duel-icon">{icon}</span></div>)}
    <div className="duel-shot"><span className="duel-icon">{icon}</span></div>
  </>
}

/**
 * 命中的樣子，依家族：星是星芒、雷從天上劈下來、水是一道水柱、火炸開、風是旋渦；
 * 葉片沒有另外的東西，噴出去的葉子自己會轉（battle-fx.css 的 .school-leaf）。
 */
const HITS: Record<School, ReactNode> = {
  star: (
    <svg className="hit-star" viewBox="-50 -50 100 100">
      <path d="M0-50L8-8L50 0L8 8L0 50L-8 8L-50 0L-8-8Z" />
      <path d="M0-30L5-5L30 0L5 5L0 30L-5 5L-30 0L-5-5Z" transform="rotate(45)" />
    </svg>
  ),
  bolt: (
    <svg className="hit-bolt" viewBox="0 0 40 100" preserveAspectRatio="none">
      <path className="halo" d="M25 0L7 47H19L5 100L35 37H22L31 0Z" />
      <path d="M25 0L7 47H19L5 100L35 37H22L31 0Z" />
    </svg>
  ),
  water: <div className="hit-water" />,
  fire: <div className="hit-fire" />,
  wind: (
    <svg className="hit-wind" viewBox="-40 -40 80 80">
      <path d="M0 0A4 4 0 0 1 8 0A8 8 0 0 1-8 0A12 12 0 0 1 16 0A16 16 0 0 1-16 0A20 20 0 0 1 24 0A24 24 0 0 1-24 0A28 28 0 0 1 32 0" />
    </svg>
  ),
  leaf: null,
}

/** 命中點：一圈衝擊波和閃光（CSS 畫）、家族的命中、八個方向噴出元素。每一種特效都有，畫在特效層的最上面 */
export function Impact({ hero }: FxProps) {
  return (
    <div className="duel-impact">
      {HITS[hero.school]}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => <i key={k} style={{ rotate: `${k * 45}deg` }}><b>{hero.element}</b></i>)}
    </div>
  )
}

/** 收尾：贏的一方腳下噴出六顆元素，頭上彈出獎盃。掛在舞台的那一邊（不在特效層），所以不會跟著鏡像 */
export function Cheer({ hero }: FxProps) {
  return (
    <div className="duel-cheer" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map((k) => <i key={k} style={nth(k)}>{hero.element}</i>)}
      <b>🏆</b>
    </div>
  )
}
