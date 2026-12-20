import type { ComponentType } from 'react'
import type { Fighter } from '../../../../shared/battle.mjs'
import { bonk, drum, frost, laser, liftoff, rumble, slash, stomp, twinkle } from '../../../lib/sfx'
import Arrow from './Arrow'
import Beam from './Beam'
import Icicles from './Icicles'
import { Impact, type FxProps } from './parts'
import Quake from './Quake'
import Rain from './Rain'
import Roll from './Roll'
import Shot from './Shot'
import Sonic from './Sonic'
import Volley from './Volley'

/** 一種特效：畫面（view）；發招、命中的聲音（可省略，沒寫就是「咻」和家族的命中聲，見 timeline.ts） */
export type FxEntry = { view: ComponentType<FxProps>; launch?: () => void; hit?: () => void }

/**
 * 特效登記表：名稱 → 畫面與聲音。哪一招用哪一種寫在 shared/battle.mjs：MOVES 那一列的 fx，沒寫就用 SCHOOLS 的家族預設。
 * 畫面不認角色，只認特效名稱，所以好幾個角色可以共用同一種（換一種只改 MOVES 那一列）。
 *
 * 加一種特效：
 *   1. 在這個資料夾寫一個小元件（收 FxProps）。共用的零件在 parts.tsx：家族軌跡 Trail、帶殘影的飛行物 Projectile、
 *      錯開用的 nth(k)；招式的 icon 掛 duel-icon（家族光色的亮邊），地上的塵土用 duel-dust。命中點（衝擊波、家族的命中、元素火花）外框會自己加
 *   2. 樣式寫在 src/play/styles/battle-fx.css，一律掛在 .fx-<名稱> 底下；動畫延遲從節拍推（var(--t-pose)…），
 *      要剛好在命中那一刻到的，長度也從 --fly 推，不寫死秒數（測試擋著）
 *   3. 在下面登記一行，MOVES 那一列填 fx: '<名稱>'（測試擋著：用到的都有登記、登記的都有人用、都有自己的樣式）
 * 只想換飛法、不用多畫東西的，可以借別的元件，樣式掛在自己的名稱上（rebound、dash 就是這樣），這一行要註明「借」。
 */
export const FX: Record<string, FxEntry> = {
  shot: { view: Shot }, // 沒有自己的樣式：只用共用的軌跡和飛行物
  volley: { view: Volley },
  arrow: { view: Arrow, launch: () => slash(1, 2), hit: () => twinkle(2, 2) },
  rebound: { view: Shot, hit: bonk }, // 借 shot 的元件，只換飛法：轉著飛過去再彈回來
  icicles: { view: Icicles, hit: () => frost(1, 2) },
  quake: { view: Quake, launch: () => stomp(0, 2), hit: rumble },
  rain: { view: Rain, hit: bonk },
  beam: { view: Beam, launch: laser },
  roll: { view: Roll, launch: rumble },
  dash: { view: Roll, launch: liftoff }, // 借 roll 的元件：不轉、車頭朝前、拖速度線
  sonic: { view: Sonic, launch: drum },
}

/**
 * 出招時蓋在舞台上的那一層：特效名稱掛樣式（.fx-<名稱>），命中點每一招都有。光色跟著舞台上的家族（Stage 掛 .school-<家族>）。
 * 所有特效共用同一組發射、命中位置（出招的人在 25%、對手在 75%）；對手出招時只把這一層左右翻轉，字卡不在這一層，永遠是正的。
 */
export function Effect({ hero, reverse }: { hero: Fighter; reverse: boolean }) {
  // 名稱打錯時退回最基本的飛行物，畫面不會壞（測試會先擋下來）
  const { view: View } = FX[hero.fx] ?? FX.shot
  return (
    <div className={`duel-fx fx-${hero.fx}${reverse ? ' reverse' : ''}`} aria-hidden="true">
      <View hero={hero} />
      <Impact hero={hero} />
    </div>
  )
}
