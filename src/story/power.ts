import { createContext } from 'react'

/** 他剛剛把部件推回字裡推得多用力（0～1）：關節動畫拿它放大這一招。沒有推過（重看、截圖）就是一半 */
export const PushPower = createContext(.5)

/** 手指最快的那一下（舞台座標每秒幾格）換成力氣。輕輕一點也有 .25，招式才看得出來 */
export const powerOf = (speed: number) => Math.max(.25, Math.min(1, speed / 2200))
