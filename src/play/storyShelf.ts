import {EXTRAS} from '../../shared/story-extras.mjs'
import {beatOf,isChoice} from '../../shared/stories.mjs'
import type {Progress} from '../types'
import type {Book} from './stories'

export type Mark={page:string;bonus:boolean;tried:Record<string,string[]>;picked?:string}
export type ShelfState={hearts:string[];recent:string[];marks:Record<string,Mark>}
/** 最愛、最近、讀到哪一頁都存在這台裝置（deviceStore 的 key） */
export const SHELF_KEY='story-shelf-v1'
export const emptyShelf:ShelfState={hearts:[],recent:[],marks:{}}
export const tabs={all:'📚 全部',recent:'🕘 最近',hearts:'❤️ 最愛',last:'⭐ 差一張',gifts:'🎁 彩蛋'}
export type Tab=keyof typeof tabs
export const unlocked=(b:Book)=>!!EXTRAS[b.story.id]&&b.open&&b.count>0&&b.stickers.every(s=>s.got)

export function bookmark(b:Book,state:ShelfState){
  const mark=state.marks[b.story.id]
  if(!b.open||!mark)return
  const index=b.story.pages.findIndex(p=>p.id===mark.page)
  const p=b.story.pages[index]
  if(!p)return
  const option=isChoice(p)?p.options.find(o=>o.char===mark.picked):undefined
  return {index,option,mark}
}
/** 接著讀時停在選字那一頁：舞台要擺回哪一段（這一頁剛選過的那個結果，還沒選就是上一頁），不然圖會停在封面 */
export function beatBefore(b:Book,index:number,tried:Mark['tried']){
  for(const p of [b.story.pages[index],b.story.pages[index-1]]){
    if(!p)continue
    if(!isChoice(p))return p.id
    const last=tried[p.id]?.at(-1)
    const option=p.options.find(o=>o.char===last)
    if(option)return beatOf(p,option)
  }
}
export function visibleBooks(shelf:Book[],state:ShelfState,tab:Tab){
  if(tab==='all')return shelf
  if(tab==='hearts')return shelf.filter(b=>state.hearts.includes(b.story.id))
  if(tab==='last')return shelf.filter(b=>b.open&&b.count&&b.stickers.filter(s=>!s.got).length===1)
  if(tab==='gifts')return shelf.filter(b=>EXTRAS[b.story.id]).sort((a,b)=>Number(unlocked(b))-Number(unlocked(a)))
  const history=shelf.filter(b=>b.open&&b.last).sort((a,b)=>b.last!.localeCompare(a.last!))
  return [...new Set([...state.recent,...history.map(b=>b.story.id)])].flatMap(id=>{
    const b=shelf.find(b=>b.open&&b.story.id===id)
    return b?[b]:[]
  }).slice(0,12)
}

// 今天只挑一個優先複習的字，其餘位置保留給已玩過的字與輪替探索。
export function reviewWeight(c:string,p:Progress,day:string){
  const row=p.recall?.[c]
  const answers=p.storyRecall??[]
  let last
  for(let i=answers.length-1;i>=0;i--){
    if(answers[i].char===c){last=answers[i];break}
  }
  return (last&&last.char!==last.picked?8:0)+(row&&row.due<=day?3:0)+Math.min(3,row?.wrong??0)
}
export function dailyGags<T extends {char:string}>(games:T[],p:Progress,day:string){
  if(games.length<=6)return games
  const shift=(Math.floor(Date.parse(day)/86400000)*7)%games.length
  const rotation=[...games.slice(shift),...games.slice(0,shift)]
  const score=(g:T)=>reviewWeight(g.char,p,day)
  const best=[...rotation].sort((a,b)=>score(b)-score(a))[0]
  const favorite=[...rotation].sort((a,b)=>(p.gags?.[b.char]?.opens??0)-(p.gags?.[a.char]?.opens??0))[0]
  return [...new Set([best,favorite,...rotation])].slice(0,6)
}
export function reviewBook(books:Book[],p:Progress,day:string){
  const eligible=books.filter(b=>b.open&&b.count>0)
  const best=eligible.flatMap(b=>b.stickers.map(s=>({book:b,score:reviewWeight(s.char,p,day),char:s.char})))
    .filter(x=>x.score>0).sort((a,b)=>b.score-a.score)
  const pool=best.filter(x=>x.score===best[0]?.score)
  if(!pool.length)return
  return pool[Math.floor(Date.parse(day)/86400000)%pool.length]
}
