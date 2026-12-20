import type { ComponentType } from 'react'
import type { Fighter } from '../../../../shared/battle.mjs'
import type { FxProps } from './parts'
import Arrow from './Arrow'
import Icicles from './Icicles'
import Shot from './Shot'
import Volley from './Volley'

/**
 * 特效登記表：名稱 → 元件。哪一招用哪一種寫在 shared/battle.mjs：MOVES 那一列的 fx，沒寫就用 SCHOOLS 的家族預設。
 * 畫面不認角色，只認特效名稱，所以兩個角色可以共用同一種。
 *
 * 加一種特效：
 *   1. 在這個資料夾寫一個小元件（收 FxProps）。共用的零件（家族軌跡 Trail）在 parts.tsx；
 *      飛行物用 .duel-shot，命中火花外框會自己加
 *   2. 樣式寫在 src/play/styles/battle-fx.css，一律掛在 .fx-<名稱> 底下；
 *      動畫延遲從節拍推（var(--t-pose)、calc(var(--t-hit) - 20ms)…），不寫死秒數（測試擋著）
 *   3. 在下面登記一行，MOVES 那一列填 fx: '<名稱>'（測試擋著每個用到的名字都有登記）
 * 只想換飛法、不用多畫東西的，可以直接借別的元件，樣式掛在自己的名稱上（rebound 就是這樣）。
 */
export const FX: Record<string, ComponentType<FxProps>> = {
  shot: Shot,
  volley: Volley,
  arrow: Arrow,
  rebound: Shot,
  icicles: Icicles,
}

/** 命中火花：八個方向各噴一顆元素 */
const SPARKS = [0, 45, 90, 135, 180, 225, 270, 315]

/**
 * 出招時蓋在舞台上的那一層。外框依家族上光色（.school-<家族>）、依特效名稱掛樣式（.fx-<名稱>），命中火花每一招都有。
 * 所有特效共用同一組發射、命中位置；對手出招時只把這一層左右翻轉，字卡不在這一層，永遠是正的。
 */
export function Effect({ hero, reverse }: { hero: Fighter; reverse: boolean }) {
  // 名稱打錯時退回最基本的飛行物，畫面不會壞（測試會先擋下來）
  const Fx = FX[hero.fx] ?? Shot
  return (
    <div className={`duel-fx school-${hero.school} fx-${hero.fx}${reverse ? ' reverse' : ''}`} aria-hidden="true">
      <Fx hero={hero} />
      <div className="duel-impact">
        {SPARKS.map((deg) => <i key={deg} style={{ rotate: `${deg}deg` }}><b>{hero.element}</b></i>)}
      </div>
    </div>
  )
}
