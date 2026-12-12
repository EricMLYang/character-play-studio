import type { Actor, Cue, Move } from '../anim/clip'

export const actor = (id: string, emoji: string, x: number, y: number, size: number, hidden = false): Actor =>
  ({ id, emoji, x, y, size, hidden })

export const move = (at: number, actor: string, x: number, y: number, dur: number, arc = 0): Move =>
  ({ at, actor, do: 'moveTo', to: { x, y }, dur, arc })

export const act = (at: number, actor: string, action: Move['do'], dur: number, amount?: number): Move =>
  ({ at, actor, do: action, dur, amount })

export const swap = (at: number, actor: string, emoji: string): Move => ({ at, actor, do: 'swap', emoji })

export const sound = (at: number, sfx: Extract<Cue, { sfx: string }>['sfx']): Cue => ({ at, sfx })
