import { useEffect, useRef, useState } from 'react'
import { BATTLE as L, deckFor, fighter, duelResult, poseAt, type Beat, type Card, type Fighter } from '../../shared/battle.mjs'
import { sayAll, stopSpeech } from '../lib/audio'
import { boing, blossom, clink, flame, splash, tap, whoosh, zap } from '../lib/sfx'
import { POSES } from './poses'
import type { GameContext } from './games'

// 名字從同一份主角設定來。從舊圖升級為姿勢表後，優先用新名字。
const labels=import.meta.glob<string>('../anim/heroes/*.json',{eager:true,import:'name'})
const roster=Object.entries(POSES).filter(([,poses])=>poses.includes('idle')).map(([id,poses])=>
  fighter(id,labels['../anim/heroes/'+id+'.cut.json']||labels['../anim/heroes/'+id+'.json']||id,poses))
const featured=['frostlion','skyshot','comet','boltking','boomfrog','ironturtle','cerberus','hercules','flyking','trainmachine']
roster.sort((a,b)=>(featured.indexOf(a.id)+1||100)-(featured.indexOf(b.id)+1||100))
const art=(f:Fighter,pose:string)=>'/hero/'+f.id+'/'+pose+'.png'
type Pair=[Fighter|null,Fighter|null]
function Arena(){
  return <svg className="duel-sky" viewBox="0 0 960 400" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="duel-dusk" x2="0" y2="1"><stop stopColor="#1e275e"/><stop offset=".55" stopColor="#8264c9"/><stop offset="1" stopColor="#ffae80"/></linearGradient>
      <pattern id="duel-crowd" width="62" height="34" patternUnits="userSpaceOnUse">
        <circle cx="10" cy="8" r="5" fill="#fff2a3"/><circle cx="42" cy="14" r="6" fill="#6ce4ff"/><circle cx="25" cy="28" r="5" fill="#ff9eaf"/>
      </pattern>
    </defs>
    <rect width="960" height="400" fill="url(#duel-dusk)"/>
    {Array.from({length:36},(_,i)=><circle key={i} cx={i*197%960} cy={i*i*11%205} r={1+i%3} fill="#fff" opacity=".68"/>)}
    <path fill="#90e9ff30" d="M30 268L92 268 526 0H342ZM930 268H868L434 0H618Z"/>
    <path fill="#39337b" d="M0 195Q480 320 960 195V400H0Z"/>
    <path fill="url(#duel-crowd)" d="M0 206Q480 331 960 206V400H0Z"/>
    <ellipse cx="480" cy="400" rx="646" ry="121" fill="#393575" stroke="#a090ea" strokeWidth="9"/>
    <ellipse cx="480" cy="377" rx="390" ry="86" fill="none" stroke="#7365b7" strokeWidth="5"/>
    <path d="M480 284V400M0 359H960" stroke="#7365b7" strokeWidth="5"/>
  </svg>
}
type Verdict={card:Card;pick:string;winner:0|1}
function Hero({f,side,winner,beat}:{f:Fighter;side:0|1;winner?:number;beat:Beat|null}){
  const wins=winner===side
  const pose=poseAt(f,wins,beat)
  return <div className={`duel-side side${side} ${beat?wins?'striker':'receiver':''}`}>
    <div className="duel-status">{wins?'🏆 ':''}{f.name}<small>{f.icon} {f.move}</small></div>
    <div className="duel-base"/>
    <div className="duel-actor"><img src={art(f,pose)} alt={f.name}/></div>
  </div>
}

// 所有姿勢包共用同一組發射、命中位置。只翻轉舞台，答案永遠正向。
function Effect({hero,reverse}:{hero:Fighter;reverse:boolean}){
  const arrow=hero.id==='skyshot'
  return <div className={`duel-fx fx-${hero.school} hero-${hero.id} ${reverse?'reverse':''}`} aria-hidden="true">
    <svg viewBox="0 0 800 400" preserveAspectRatio="none">
      {hero.school==='bolt'?<path className="duel-zap" d="M210 241L322 197L302 243L428 170L397 242L543 212L516 245L610 234" />:
        hero.school==='water'?<path className="duel-wave" d="M190 290 Q280 345 380 238T528 200Q608 85 652 199Q591 168 626 289Q420 383 190 290"/>:
        <path className="duel-trail" d={hero.school==='wind'?'M200 242Q418 30 603 242':hero.school==='leaf'?'M200 242Q399 -60 603 242':'M200 242H603'} pathLength="1"/>}
    </svg>
    {hero.id==='frostlion'&&[0,1,2].map(i=><span key={i} className={'ice-crest crest'+i}>❄</span>)}
    {arrow&&[0,1,2].map(i=><div key={i} className={'duel-ring ring'+i}>⭐</div>)}
    <div className="duel-shot">{arrow?<svg viewBox="0 0 160 50"><path d="M5 24L0 6L29 15H112L105 4L156 25L105 46L112 35H29L0 44Z" fill="#ff9e25" stroke="#861745" strokeWidth="4"/><path d="M9 25H144" stroke="#fffda6" strokeWidth="7"/></svg>:hero.icon}</div>
    {hero.school==='fire'&&<><div className="duel-shot high">🔥</div><div className="duel-shot low">🔥</div></>}
    <div className="duel-impact">
      {Array.from({length:8},(_,i)=><i key={i} style={{rotate:i*45+'deg'}}><b>{hero.element}</b></i>)}
    </div>
  </div>
}

export default function Battle({progress,library,record,back}:GameContext){
  const [pair,setPair]=useState<Pair>([null,null])
  const [slot,setSlot]=useState(0)
  const [me,foe]=pair
  const [deck,setDeck]=useState<Card[]>([])
  const [last,setLast]=useState<Verdict>()
  const [beat,setBeat]=useState<Beat|null>(null)
  const [score,setScore]=useState([0,0])
  const cancel=useRef<()=>void>(stopSpeech)
  const timers=useRef<number[]>([])
  const locked=useRef(false)
  function speak(...lines:string[]){cancel.current();cancel.current=sayAll(lines,.75,80)}
  function later(ms:number,fn:()=>void){timers.current.push(window.setTimeout(fn,ms))}
  function clear(){
    timers.current.forEach(id=>clearTimeout(id));timers.current=[]
    cancel.current();locked.current=false
  }
  useEffect(()=>{speak(L.choose);return clear},[])
  // 只預載這一組的出招姿勢，第一局也能在放箭的瞬間換圖。
  useEffect(()=>{
    for(const f of pair)if(f)for(const pose of new Set([f.ready,f.charge,f.pose,f.win,f.hit,f.land,'idle'])){
      const img=new Image();img.src=art(f,pose)
    }
  },[me,foe])
  function choose(f:Fighter){
    tap()
    const next:Pair=[...pair]
    if(pair[1-slot]===f)next[1-slot]=pair[slot]
    next[slot]=f;setPair(next);setSlot(1-slot)
    speak(f.name,f.move,...(!next[1]?[L.rival]:[]))
  }
  function shuffle(){
    const a=Math.floor(Math.random()*roster.length)
    const b=(a+1+Math.floor(Math.random()*(roster.length-1)))%roster.length
    setPair([roster[a],roster[b]]);setSlot(0);speak(roster[a].name,roster[b].name);boing()
  }
  function cards(){
    return deckFor(me!,new Set(library.map(c=>c.char)),progress.watched,progress.battle?.words)
  }
  function start(){
    if(!me||!foe)return
    const fresh=cards()
    if(!fresh.length){speak(L.short);return}
    clear();setDeck(fresh);setScore([0,0]);clink()
    speak(fresh[0].word,fresh[0].sentence)
  }
  function change(){
    clear();setDeck([]);setBeat(null);setLast(undefined)
    setPair([null,null]);setSlot(0);speak(L.choose)
  }
  const q=deck[0]
  function perform(v:Verdict,replay=false){
    if(locked.current)return
    locked.current=true
    const hero=pair[v.winner]!
    setBeat('ready')
    speak(v.winner===0?hero.move:v.card.word)
    later(155,()=>setBeat('charge'))
    later(330,()=>{setBeat('pose');whoosh()})
    later(680,()=>{
      setBeat('hit')
      switch(hero.school){
        case 'bolt': zap(1,2);break
        case 'leaf': blossom(1,2);break
        case 'water': splash();break
        case 'fire': flame(1,2);break
        case 'wind': boing();break
        default: clink()
      }
    })
    later(920,()=>setBeat('land'))
    later(1110,()=>setBeat('win'))
    later(1620,()=>{
      // 同一對直接接下一題。看重播時保留目前的題目和選項順序。
      let next=deck
      if(!replay){
        next=deck.slice(1)
        if(!next.length){
          next=cards()
          if(next.length>1&&next[0].word===v.card.word)next.push(next.shift()!)
        }
        setDeck(next)
      }
      setBeat(null);locked.current=false
      speak(next[0].word,next[0].sentence)
    })
  }
  function answer(c:string){
    if(!q||!me||!foe||locked.current)return
    const event=duelResult(me.id,foe.id,q,c)
    if(!event)return
    const v:Verdict={card:q,pick:c,winner:event.result==='won'?0:1}
    setScore(s=>[s[0]+Number(!v.winner),s[1]+v.winner])
    setLast(v);perform(v);record(event)
  }
  const shown=beat&&last?last.card:q
  const winning=last&&pair[last.winner]
  const message=q?L.review:L.choose
  function listen(){if(shown)speak(shown.word,shown.sentence);else speak(L.choose)}
  return <section className="duel">
    <header className="duel-top">
      <button onClick={q?change:back}>‹ {q?L.change:L.home}</button>
      <h2>⚔️ {L.title}</h2>
      <button aria-label={message} onClick={listen}>🔊</button>
    </header>
    {!q?<div className="duel-pick">
      <div className="duel-pair">
        <Arena/>
        {pair.map((f,i)=><button className={'duel-slot side'+i} key={i} aria-pressed={slot===i}
          onClick={()=>{setSlot(i);speak(f?.name??(i?L.rival:L.choose))}}>
          <small>{i?L.foe:L.you}</small>
          {f?<><img src={art(f,f.base)} alt=""/><strong>{f.name}</strong><span>{f.icon} {f.move}</span></>:<b>?</b>}
        </button>)}
        <button aria-label={L.swap} className="duel-vs" disabled={!me||!foe} onClick={()=>{setPair([foe,me]);boing()}}>VS{me&&foe&&<small>⇄</small>}</button>
      </div>
      <div className="duel-roster">
        {roster.map(f=><button key={f.id} aria-pressed={pair.includes(f)} className={'side'+pair.indexOf(f)} onClick={()=>choose(f)}>
          <img src={art(f,f.base)} alt="" loading="lazy"/><strong>{f.name}</strong>
          {pair.includes(f)&&<small>{pair[0]===f?L.you:L.foe}</small>}
        </button>)}
      </div>
      <footer className="duel-actions"><button onClick={shuffle}>🎲 {L.shuffle}</button>
        <button className="primary" disabled={!me||!foe} onClick={start}>{!me?L.pickMe:!foe?L.rival:L.go} {me&&foe?'▶':''}</button>
      </footer>
    </div>:me&&foe&&<>
      <div className="duel-field">
        <Arena/>
        <Hero f={me} side={0} winner={last?.winner} beat={beat}/>
        <Hero f={foe} side={1} winner={last?.winner} beat={beat}/>
        <div className="duel-score">{score[0]} ∶ {score[1]}</div>
        {last&&winning&&beat&&<Effect hero={winning} reverse={!!last.winner}/>}
        {last&&winning?<button className="duel-verdict" disabled={!!beat} onClick={()=>perform(last,true)} aria-label={L.replay}>
          {beat?winning.move:<>{'↻ '}{last.card.word} · {last.winner?L.lose:L.win}</>}
        </button>:<button className="duel-verdict" onClick={()=>speak(L.hint,q.word)}>{L.hint}</button>}
      </div>
      <div className="duel-console">
        <div className="duel-prompt">
          {beat&&last?<strong aria-live="polite">{last.winner?L.lose:L.win} <mark>{shown.word}</mark></strong>:
            <button className="duel-word" onClick={listen} aria-label={L.review}>🔊 {[...q.word].map((c,i)=>i===q.index?<b key={i}>?</b>:c)}</button>}
        </div>
        <div className="duel-cards">{shown.cards.map(c=><button disabled={!!beat} key={c} onClick={()=>answer(c)}
          className={!beat?'':c===shown.char?'right':c===last?.pick?'miss':'dim'}>{c}</button>)}</div>
      </div>
    </>}
  </section>
}
