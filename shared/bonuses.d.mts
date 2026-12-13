export type Shot = {
  line: string
  targets: [number, number][]
  groups?: 'whole' | number[][]
  color?: string
  duration?: number
}
export type Bonus = { invite: string; tap: string; shots: Record<string, Shot> }
export const BONUSES: Record<string, Bonus>
export function bonusLines(bonus: Bonus): string[]
