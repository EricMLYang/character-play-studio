import { useEffect, useRef, useState } from 'react'
import { FACTORY_SAY as V, THEMES, joinWord } from '../../shared/factory.mjs'
import { preloadVoice, sayAll, stopSpeech } from '../lib/audio'
import { boing, bonk, cheer, liftoff, plop, snap, whoosh, achoo, bubble, rumble, slide, toot } from '../lib/sfx'
import type {GameContext} from './games'
import { SubBar } from './ui'
import Puzzle from './Puzzle'
import Strokes from './Strokes'
import { Film } from './factory/Film'
import './styles/factory.css'

type Mode='free'|'mission'|'pen'
const modes = [['free','🎪 自由玩'],['mission','🎯 任務'],['pen','🪄 寫字']] as const
const sounds=[toot,rumble,liftoff,plop,snap,slide,whoosh,achoo,bubble,bonk,boing,rumble]
const topics=['🚂','🍳','⛄','⚽']

export default function Factory({ctx,pen=false}:{ctx:GameContext;pen?:boolean}){
  const {record,library,progress,back}=ctx
  const [classic,setClassic]=useState(!!ctx.want)
  const [mode,setMode]=useState<Mode>(pen?'pen':'free')
  const [topic,setTopic]=useState(0)
  const [goal,setGoal]=useState(0)
  const [pick,setPick]=useState(-1)
  const [writing,setWriting]=useState('')
  const [take,setTake]=useState(0)
  const [failed,setFailed]=useState<number[]>([])
  const cancel=useRef<()=>void>(()=>{})
  const theme=THEMES[topic]
  const mission=mode==='mission'
  const wordAt=(i:number)=>joinWord(theme.base,theme.choices[i][0])
  const word=pick<0?'':wordAt(pick)
  const won=mission && pick===goal
  const prompt=mission?theme.choices[goal][3]:mode==='pen'?V.pen:theme.intro
  const done=Object.values(progress.factory??{}).filter(r=>r.seen).length
  function speak(...lines:string[]){
    cancel.current()
    cancel.current=sayAll(lines,.85,90)
  }
  useEffect(()=>{
    if(classic)return
    preloadVoice(theme.choices.flatMap(([c,,line,q])=>[c,line,q]))
    speak(prompt)
    return ()=>{cancel.current(); stopSpeech()}
  },[mode,topic,goal,classic])
  const reset=(m:Mode,i:number)=>{
    if(m===mode && topic===i){speak(prompt);return}
    setMode(m);setTopic(i);setPick(-1);setFailed([]);setWriting('')
    if(m==='mission') {
      const choices=THEMES[i].choices.map(([c])=>progress.factory?.[joinWord(THEMES[i].base,c)]?.attempts??0)
      const fewest=choices.flatMap((n,j)=>n===Math.min(...choices)?[j]:[])
      setGoal(fewest[Math.floor(Math.random()*fewest.length)])
    }
  }
  function play(i:number,replay=false){
    const choice=wordAt(i), right=i===goal
    if(!replay){
      if(mission && !failed.length)record({kind:'factory',mode:'mission',char:choice,target:wordAt(goal)})
      else record({kind:'factory',mode:mission?'retry':mode,char:choice})
      if(mission && !right)setFailed(prev=>[...prev,i])
    }
    setPick(i);setTake(n=>n+1)
    sounds[topic*3+i]()
    if(mission && right)cheer()
    speak(theme.choices[i][2],...(mission?(right?[V.win]:[V.try,prompt]):[]))
  }
  if(classic)return <Puzzle library={library} hues={ctx.hues} progress={progress} want={ctx.want} onPick={ctx.open}
    onBack={ctx.want?back:()=>setClassic(false)} onSolve={(word,char,ok)=>record({kind:'puzzle',word,char,ok})}/>
  if(writing)return <div className="wf">
    <SubBar title={`🪄 寫「${writing}」`} backLabel="← 換字" onBack={()=>{setWriting('');speak(prompt)}}/>
    <div className="wf-pad"><Strokes char={writing} radical onUnavailable={()=>{setWriting('');speak(prompt)}}
      onTraced={(strokes,blind)=>{
        if(library.some(e=>e.char===writing))record({kind:'trace',char:writing,strokes,blind})
        setWriting('')
        play(theme.choices.findIndex(([c])=>c===writing))
      }}/></div>
  </div>
  return <div className="wf">
    <SubBar title="🏭 造詞工廠" stat={`⭐ ${done}/12`} onBack={back}/>
    <div className="wf-nav">
      {modes.map(([id,label])=><button key={id} data-mode={id} aria-pressed={mode===id} onClick={()=>reset(id,topic)}>{label}</button>)}
      <button className="wf-classic" onClick={()=>setClassic(true)}>🧩 拼圖</button>
    </div>
    <main className="wf-main">
      <div className="wf-screen">
        <div className="wf-topics">{THEMES.map((th,i)=><button key={th.base} aria-pressed={i===topic} aria-label={th.title}
          onClick={()=>reset(mode,i)}>{topics[i]} {th.base}<small>{th.choices.map(([c])=>progress.factory?.[joinWord(th.base,c)]?.seen?'★':'☆').join('')}</small></button>)}</div>
        <button className="wf-movie" data-word={word} aria-label={word?'再看一次'+word:'再聽一次'} onClick={()=>pick<0?speak(prompt):play(pick,true)}>
          <Film key={topic+'-'+take+'-'+mode} theme={theme} word={word}/>
          {word && <b>↻ {word}</b>}
        </button>
        <button className="wf-line" onClick={()=>speak(prompt)}>{mission && word ? won?'✅ ':'↻ ':'🔊 '}{prompt}</button>
      </div>
      <div className="wf-controls">
        <div className="wf-word" aria-label={word||theme.title}>
          {(word||(theme.base==='球'?'？球':theme.base+'？')).split('').map((c,i)=><b key={i} className={c!==theme.base?'wf-fill':''}>{c}</b>)}
          {word && <button className="wf-next" aria-label="去冒險" onClick={()=>ctx.go('adventure','factory.'+(theme.base==='蛋'?'breakfast':theme.base==='球'?'moontrip':'frost'))}>🚀</button>}
        </div>
        <div className="wf-options">{theme.choices.map(([c,icon],i)=>
          <button key={c} data-char={c} aria-label={c} disabled={won||failed.includes(i)} aria-pressed={pick===i} onClick={()=>{
            if(mode==='pen'){setWriting(c);speak(V.write,c)}
            else play(i)
          }}>
            <small>{mission?'':icon}</small>{c}<i>{progress.factory?.[wordAt(i)]?.seen?'★':''}</i>
          </button>)}</div>
        <button className="wf-next" onClick={()=>reset(mode,(topic+1)%THEMES.length)}>
          {won?'🎉 下一個任務':mission?'換任務':mode==='pen'?'換一組字':'下一場'} →
        </button>
      </div>
    </main>
  </div>
}
