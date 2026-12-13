export type Theme = {base:string;hero:'mouse'|'frog'|'pig'|'rex';title:string;intro:string;choices:[string,string,string,string][]}
export const THEMES:Theme[]
export const FACTORY_WORDS:string[]
export function joinWord(base:string,c:string):string
export const TRAINS:Record<string,[string,string]>
export const FACTORY_SAY:Record<'choose'|'try'|'win'|'pen'|'write'|'train'|'made'|'known'|'ride',string>
export const FACTORY_LINES:string[]
