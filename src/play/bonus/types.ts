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
