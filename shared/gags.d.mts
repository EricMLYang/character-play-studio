export type Experiment = {
  char: string; title: string; guide: string
  mode: 'hold' | 'tap' | 'cloud' | 'stretch' | 'plant' | 'rub'
  hints: string[]; results: string[]; icons: string[]
}
export const GAGS: Experiment[]
export const GAG_WELCOME: string
export const GAG_LINES: string[]
