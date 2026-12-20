import type { Progress } from '../src/types'

/** 演出的音效：src/lib/sfx.ts 的函式名字（tests/factory.test.mjs 檢查都真的存在） */
export type FactorySound = 'toot' | 'rumble' | 'liftoff' | 'plop' | 'snap' | 'slide' | 'whoosh' | 'achoo' | 'bubble' | 'bonk' | 'boing'
export type FactoryChoice = { char: string; icon: string; sound: FactorySound; line: string; ask: string }
export type Theme = {
  base: string
  icon: string
  sky: string
  snow?: true
  prefix?: true
  hero: 'mouse' | 'frog' | 'pig' | 'rex'
  title: string
  intro: string
  choices: FactoryChoice[]
}
export const THEMES: Theme[]
export function wordOf(theme: Theme, char: string): string
export function themeWords(theme: Theme): string[]
export const FACTORY_WORDS: string[]
export function factoryFound(progress: Progress): number
export function validFactory(event: any): boolean
export const TRAINS: Record<string, [string, string]>
export const FACTORY_SAY: Record<'choose' | 'try' | 'win' | 'pen' | 'write' | 'train' | 'made' | 'known' | 'ride', string>
export const FACTORY_LINES: string[]
