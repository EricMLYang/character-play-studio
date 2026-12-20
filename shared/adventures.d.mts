import type { Progress } from '../src/types'
export type Quest={id:string;title:string;hero:'pig'|'frog'|'rex'|'mouse';icon:string;stories:string[];gags?:string;factory?:string;colors:string[];ask:string;answer:string;picks:[string,string,string][];choose:string;stem:string;prefix?:boolean;paths:[string,string,string,string][];write:string;pen:string;finish:string}
export type QuestAction='start'|'pick'|'branch'|'finish'|'restart'|'change'|'leave'|'replay'
export type QuestSource='home'|'story'|'town'|'gag'|'factory'|'direct'|'menu'
export type QuestLog={stage:number;last:string;days:string[];badges:number[];branch:number;missed:number[];starts:number;resumes:number;finishes:number;replays:number;changes:number;attempts:number;right:number;leaves:number[];sources:Record<string,number>}
export const QUESTS:Quest[]
export const QUEST_VOICE:Record<'start'|'resume'|'again'|'pick'|'gift'|'next'|'change',string>
export const QUEST_LINES:string[]
export function questById(id:string):Quest|undefined
export function questFor(from:'stories'|'gags'|'factory',key:string):Quest|undefined
export function questForStory(id:string):Quest|undefined
export function recommendQuest(p:Progress,today:string):Quest
export function branchWord(q:Quest,i:number):string
export function validQuest(e:unknown):boolean
export const QUEST_SOURCES:QuestSource[]
export function questWant(source:QuestSource,id:string,badge?:number):string
export function parseQuestWant(want?:string):{quest:Quest|undefined;source:QuestSource;badge:number|undefined}
