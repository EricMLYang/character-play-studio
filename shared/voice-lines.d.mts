import type { CharEntry } from '../src/types'

export const LINES: {
  townHello: (char: string) => string
  townWord: (char: string, word: string) => string
  feedAsk: (char: string) => string
  feedNotThis: (char: string) => string
  puzzleAsk: (char: string, word: string) => string
  puzzleAll: (char: string) => string
  }
export const FIXED_LINES: Record<
  | 'eggStart' | 'eggNext' | 'eggPat' | 'eggFear' | 'eggHug' | 'eggRun' | 'eggAgain' | 'eggHatch' | 'eggGuide'
  | 'eggPatMore' | 'eggFearMore' | 'eggRunMore' | 'eggHugMore' | 'eggHand' | 'eggHeart' | 'eggFoot' | 'eggReplay'
  | 'feedHungry' | 'feedFull' | 'feedRecap' | 'feedSwell' | 'feedBoom' | 'feedAgain' | 'feedSleepy' | 'feedSnore' | 'feedWake'
  | 'feedBloat' | 'feedBurp' | 'feedFly' | 'feedWarm' | 'feedMagic' | 'feedRainbow'
  | 'recallAsk' | 'movedIn' | 'blindInvite' | 'wroteBlind' | 'movedGrow' | 'movedCrown' | 'chestOpen' | 'crownFull'
  | 'pathRecall' | 'pathNew' | 'pathWrite' | 'pathFamily' | 'pathRead' | 'pathStory' | 'pathHome' | 'pathAllDone'
  | 'guideRescue' | 'guideLearn' | 'guideRead' | 'guideRest' | 'guideToy' | 'guideGrad' | 'guideTap' | 'guideNext' | 'guideTrace' | 'guideStroke' | 'guideNextChar' | 'guideLastChar' | 'guideFriends'
  | 'dayCard' | 'originSay' | 'pathWake' | 'wakeAsk' | 'wakeUp' | 'guessWho'
  | 'puzzleHello' | 'puzzleRecap' | 'puzzlePicture' | 'puzzleNew' | 'puzzlePerfect' | 'clipAsk' | 'oops', string>
export const PARTNER_SERVES: string[]
/** 系統語音單獨唸會唸錯音的字 → 改唸哪個同音字 */
export const READINGS: Record<string, string>
/** 一句話實際交給語音唸的文字（單獨出現的那個字換成同音字） */
export function spokenFor(char: string, text: string): string
export function linesForEntry(entry: Pick<CharEntry, 'char' | 'words' | 'concept'>): string[]
