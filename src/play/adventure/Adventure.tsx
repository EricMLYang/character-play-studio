import {useEffect,useRef,useState} from 'react'
import {QUESTS, QUEST_VOICE as V, branchWord, parseQuestWant, questById, questWant, recommendQuest, type QuestAction} from '../../../shared/adventures.mjs'
import {taiwanDay} from '../../../shared/domain.mjs'
import {FIXED_LINES} from '../../../shared/voice-lines.mjs'
import type {Progress} from '../../types'
import type {GameContext} from '../games'
import {sayAll,stopSpeech} from '../../lib/audio'
import {tap,boing,cheer,toot,splash,whoosh,burp,magic} from '../../lib/sfx'
import Strokes from '../Strokes'
import {SubBar} from '../ui'
import {holdCelebrations} from '../hold'
import Scene,{Badge} from './Scene'

type Poster={id:string;src:string;title:string;want:string}
export function Launch({progress,onStart,onRoad,onScreen,posters,onPoster,quiet}:{progress:Progress;onStart:(id:string)=>void;onRoad:()=>void;onScreen:(id:string)=>void;
  /** 有新東西的遊戲（games.tsx 的 poster，現在是故事屋的新書）：封面排在最前面，點了直接打開那一個 */
  posters:Poster[];onPoster:(id:string,want:string)=>void;quiet:boolean}){
  const [selected,setSelected]=useState('')
  const q=questById(selected)??recommendQuest(progress,taiwanDay())
  const log=progress.quests?.[q.id]
  const resume=!!log && log.stage<3
  const [menu,setMenu]=useState(false)
  const intro=resume ? [V.resume,[q.ask,q.choose,q.pen][log.stage]] : [q.ask]
  const count=Object.values(progress.quests??{}).reduce((n,l)=>n+l.badges.length,0)
  const stop=useRef<()=>void>(()=>{})
  useEffect(()=>{
    if(quiet)return
    const timer=setTimeout(()=>{stop.current=sayAll(menu?[V.pick]:intro,.88,110)},420)
    return ()=>{clearTimeout(timer);stop.current();stopSpeech()}
  },[q.id,menu,quiet])
  return <section className="adv-launch">
    {menu?<div className="adv-menu">
      {QUESTS.map(a=>{
        const saved=progress.quests?.[a.id]
        return <button key={a.id} onClick={()=>{setSelected(a.id);setMenu(false)}}>
          <Badge q={a} index={saved?.badges.at(-1)??-1}/>
          <strong>{a.title}</strong><small>{saved && saved.stage<3?'▶ 接著玩':a.icon+' '+(saved?.badges.length??0)+'/3'}</small>
        </button>
      })}
      <button onClick={()=>setMenu(false)}>↩ 回去</button>
    </div>:<div className="adv-poster">
      <button className="adv-preview" onClick={()=>onStart(q.id)} aria-label={q.title}>
        <Scene key={q.id} q={q} stage={resume?log.stage:0} branch={resume?log.branch:-1} preview/>
      </button>
      <div className="adv-caption">
        <button className="adv-title" onClick={()=>{stop.current();stop.current=sayAll(intro)}}>{q.icon} {q.title} 🔊</button>
        <div className="adv-steps">{[q.picks.find(p=>p[0]===q.answer)![1],q.paths[0][1],'🪄'].map((icon,i)=>
          <span key={i}>{resume && log.stage>i?'✅':icon}{i<2?' ··· ':''}</span>)}</div>
        <button className="adv-start" onClick={()=>onStart(q.id)}>▶ {resume?'接著玩':q.id==='frost'?'快救小豬':'出發囉'}</button>
        <button className="adv-switch" onClick={()=>setMenu(true)}>🔄 換冒險　🏅 {count}/21</button>
      </div>
    </div>}
    <nav className="adv-links">
      {posters.map(p=><button key={p.id} className="adv-new" aria-label={`新的：${p.title}`} onClick={()=>{tap();onPoster(p.id,p.want)}}>
        <img src={p.src} alt="" draggable={false}/>{p.title}<i aria-hidden>🆕</i>
      </button>)}
      <button onClick={()=>onScreen('story')}>📚 故事屋</button>
      <button onClick={()=>onScreen('puzzle')}>🏭 造詞工廠</button>
      <button onClick={onRoad}>🛤️ 今天的路</button>
    </nav>
  </section>
}

export function Collection({progress,go}:{progress:Progress;go:GameContext['go']}){
  const all=QUESTS.flatMap(q=>(progress.quests?.[q.id]?.badges??[]).map(i=>({q,i})))
  if(!all.length)return null
  return <div className="adv-prizes" aria-label="冒險收藏">
    {all.map(({q,i})=><button key={q.id+i} onClick={()=>go('adventure',questWant('town',q.id,i))}>
      <Badge q={q} index={i}/>{q.paths[i][3]}
    </button>)}
  </div>
}

export default function Adventure({ctx}:{ctx:GameContext}){
  const {progress,record,back,walk}=ctx
  const {quest,source,badge}=parseQuestWant(ctx.want)
  const q=quest??QUESTS[0]
  const log=progress.quests?.[q.id]
  // 小鎮的收藏點進來（town.冒險id.造型）：直接演那個結局，不重玩
  const exhibit=source==='town' && badge!==undefined && log?.badges.includes(badge)
  const [stage,setStage]=useState(exhibit?3:log?.stage===3?0:log?.stage??0)
  const [branch,setBranch]=useState(exhibit?badge:log?.stage===2?log.branch:-1)
  const [pick,setPick]=useState(-1)
  const [hand,setHand]=useState<number[][]>()
  const [take,setTake]=useState(0)
  const [unavailable,setUnavailable]=useState(false)
  const entered=useRef(false)
  const stop=useRef<()=>void>(()=>{})
  const emit=(action:QuestAction,index?:number)=>record({kind:'quest',char:q.id,action,index})
  const speak=(...lines:string[])=>{stop.current();stop.current=sayAll(lines,.86,120)}
  /** 帶路時停著不動，再說一次要按哪裡（useNudge.ts） */
  const nudge=ctx.guided?FIXED_LINES.guideNext:undefined
  const hit=stage===0 && pick>=0 && q.picks[pick][0]===q.answer
  const prompt=[q.ask,q.choose,q.pen,q.finish][stage]
  const reaction=stage===0 && pick>=0?q.picks[pick][2]:stage===1 && branch>=0?q.paths[branch][2]:prompt
  useEffect(()=>{
    if(!entered.current){
      entered.current=true
      record({kind:'quest',char:q.id,action:'start',source:source==='town'&&!exhibit?'direct':source})
    }
    holdCelebrations(true)
    return ()=>{stop.current();stopSpeech();holdCelebrations(false)}
  },[])
  useEffect(()=>{
    let effect:number|undefined
    if(stage===3){
      effect=window.setTimeout(()=>{({frost:toot,breakfast:burp,concert:cheer,laundry:boing,express:toot,ocean:splash,moontrip:toot} as Record<string,()=>void>)[q.id]?.()},560)
      speak(q.finish,V.gift,q.paths[branch][3])
    }else if(stage===0 && pick>=0 && !hit)speak(reaction,V.again,q.ask)
    else speak(reaction)
    return ()=>{clearTimeout(effect);stop.current()}
  },[stage,pick,branch,take])
  const exit=()=>{if(stage<3)emit('leave');back()}
  function advance(){
    tap()
    // 照畫面上這一幕算：連點也只往下一幕，不會加過頭、跑到沒有的那一幕當掉
    setStage(stage+1);setPick(-1);setTake(0)
  }
  function choose(i:number){
    if(stage===0){
      if(hit || log?.missed.includes(i))return
      emit('pick',i);setPick(i)
      if(q.picks[i][0]===q.answer)magic();else boing()
    }else if(stage===1 && branch<0){
      emit('branch',i);setBranch(i);whoosh()
    }
  }
  const finish=(strokes:number[][],blind:boolean)=>{
    if(ctx.library.some(c=>c.char===q.write))record({kind:'trace',char:q.write,strokes,blind})
    setHand(strokes);emit('finish',branch);advance()
  }
  const again=()=>{emit('change');setBranch(-1);setStage(1);setHand(undefined);setTake(0)}
  return <div className="adventure" data-quest={q.id} data-step={stage}>
    <SubBar title={q.icon+' '+q.title} stat={stage===3?'🏅 '+(log?.badges.length??0)+'/3':(stage+1)+' / 3'} onBack={exit} backLabel={ctx.guided?'← 回首頁':'← 回去'}/>
    <main className="adv-game">
      <div className="adv-screen">
        <button className="adv-preview" aria-label="再看一次" onClick={()=>{if(stage===3)emit('replay');setTake(n=>n+1)}}>
          <Scene key={[stage,pick,branch,take].join('-')} q={q} stage={stage} pick={pick} branch={branch} strokes={hand??(exhibit?progress.town?.[q.write]?.strokes:undefined)}/>
        </button>
        <button className="adv-line" onClick={()=>speak(reaction)}>🔊 {reaction}</button>
      </div>
      <div className="adv-action">
        {stage<2 && <>
          <strong>{stage===0?(pick<0?'❔':q.picks[pick][0]):branch>=0?branchWord(q,branch):q.prefix?'？'+q.stem:q.stem+'？'}</strong>
          <div className="adv-cards" data-nudge={ctx.guided&&!hit&&(stage===0||branch<0)?prompt:undefined}>{(stage===0?q.picks:q.paths).map(([c,icon],i)=>
            <button key={c} aria-label={c} data-choice={c} aria-pressed={(stage?branch:pick)===i}
              disabled={stage===0?hit||log?.missed.includes(i):branch>=0} onClick={()=>choose(i)}>
              <small>{icon}</small>{c}{stage===1 && log?.badges.includes(i) && <i>★</i>}
            </button>)}</div>
          {hit||stage===1&&branch>=0?<button className="adv-start" data-nudge={nudge} onClick={advance}>下一幕 →</button>:
            <button className="adv-switch" onClick={()=>speak(prompt)}>🔊 再聽一次</button>}
          {stage===1 && branch>=0 && <button className="adv-switch" onClick={again}>🔄 換一個</button>}
        </>}
        {stage===2 && (unavailable?<button onClick={()=>setUnavailable(false)}>重試筆順</button>:
          <Strokes char={q.write} radical coach={ctx.guided} onTraced={finish} onUnavailable={()=>setUnavailable(true)}/>)}
        {stage===3 && <>
          <Badge q={q} index={branch}/>
          <b>🏅 {q.paths[branch][3]}</b>
          {ctx.guided && <button className="adv-start" data-nudge={nudge} onClick={()=>walk({kind:'game',id:'home'})}>下一步 →</button>}
          {!exhibit && <button className={ctx.guided?'adv-switch':'adv-start'} onClick={again}>🔄 換結局</button>}
          {!ctx.guided && <button className="adv-switch" onClick={exhibit?back:()=>walk({kind:'game',id:'town'})}>🏡 回小鎮</button>}
          {!exhibit && !ctx.guided && <button className="adv-switch" onClick={()=>walk({kind:"game",id:"home"})}>🌈 回首頁</button>}
        </>}
      </div>
    </main>
  </div>
}
