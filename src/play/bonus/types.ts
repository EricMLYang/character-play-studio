import type { ComponentType, ReactNode } from 'react'
import type { Bonus } from '../../../shared/bonuses.mjs'

export type StageProps = { char: string; t: number; tapAge: number; hits: number }
export type Cue = [number, () => void]
export type Show = {
  Stage: ComponentType<StageProps>
  Cover: ComponentType
  sounds: (char: string) => Cue[]
  onTap?: (hits: number) => void
  actorArt?: (art: string, size: number, time: number) => ReactNode
}
export type Edition = Show & Bonus & { id: string }

/**
 * 番外篇（故事屋的隱藏彩蛋，SecretShow.tsx）一格的狀態：SecretFrame 算好，交給每一部的 Scene。
 * 時間有兩種：t 是實際秒數（呼吸、跳舞這種一直動的），u 是「第幾幕＋這一幕走到哪」（0..3，每幕照旁白長度伸縮）。
 */
export type SecretMotion = {
  t: number
  u: number
  /** 被戳一下彈起來的力道（0..1，戳完慢慢退回 0） */
  bump: number
  /** 第二幕（act）、第三幕（end）進場的進度（0..1） */
  act: number
  end: number
  /** 跟著節奏一上一下（0..1） */
  dance: number
  /** 被戳時往上彈多高 */
  bounce: number
  /** 主角站的位置（已經加上 Secret.move 的走位） */
  x: number
  y: number
  /** 照 u 算的緩動：ease 平滑地從 0 到 1、arc 從 0 鼓起來再回 0（ReelKit 的 timing） */
  ease: (at: number, span?: number) => number
  arc: (at: number, span?: number) => number
}

/** 一部番外篇的畫面（src/play/bonus/secrets/<故事 id>.tsx 的 default）；名字與旁白在 shared/story-extras.mjs */
export type Secret = {
  /** 三幕各一個音效，跟那一幕的旁白一起出來 */
  sounds: [() => void, () => void, () => void]
  /** 夜裡的天空 */
  night?: boolean
  /** 主角跟著劇情走位：從正中間往右挪 dx、往上抬 lift（不寫就站在正中間） */
  move?: (m: Pick<SecretMotion, 't' | 'act' | 'end' | 'dance'>) => { dx?: number; lift?: number }
  Scene: ComponentType<SecretMotion>
}
