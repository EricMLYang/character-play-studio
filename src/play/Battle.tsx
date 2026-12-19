import { useEffect, useRef, useState } from 'react'
import { BATTLE as L, HP, deckFor, enemyMove, fighter, skill, resolveTurn, type Fighter } from '../../shared/battle.mjs'
import { sayAll, stopSpeech } from '../lib/audio'
import { boing, cheer, clink, plop, tap, whoosh } from '../lib/sfx'
import { POSES } from './poses'
import type { GameContext } from './games'

// 名字從同一份主角設定來。從舊圖升級為姿勢表後，優先用新名字。
const labels=import.meta.glob<string>('../anim/heroes/*.json',{eager:true,import:'name'})
const roster=Object.entries(POSES).filter(([,poses])=>poses.includes('idle')).map(([id,poses])=>
  fighter(id,labels['../anim/heroes/'+id+'.cut.json']||labels['../anim/heroes/'+id+'.json']||id,poses))
const featured=['skyshot','comet','boltking','boomfrog','ironturtle','cerberus','hercules','flyking','trainmachine']
roster.sort((a,b)=>(featured.indexOf(a.id)+1||100)-(featured.indexOf(b.id)+1||100))
const art=(f:Fighter,pose:string)=>'/hero/'+f.id+'/'+pose+'.png'
const initial={hp:HP,rival:HP,turn:0,energy:0}
type Phase='pick'|'move'|'word'|'cast'|'reply'|'end'
type Deck=ReturnType<typeof deckFor>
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
function Hero({f,side,hp,casting,hit,win,move}:{f:Fighter;side:number;hp:number;casting:boolean;hit:boolean;win:boolean;move:number}){
  const pose=win?f.win:hit||!hp?f.hit:casting?move===1?'idle':f.pose:'idle'
  return <div className={'duel-side side'+side+(casting?' casting':'')+(hit?' impacted':'')+(win?' winner':'')}>
    <div className="duel-status"><strong>{f.name}</strong><span>♥ {hp}</span><meter min={0} max={HP} value={hp} aria-label={f.name}/>
      <i><b style={{width:hp/HP*100+'%',background:hp<=3?'#ff755d':'#49e6a3'}}/></i>
    </div>
    <div className="duel-base"/>
    <div className="duel-actor"><img src={art(f,pose)} alt={f.name}/></div>
  </div>
}
function Effect({hero,move,word,reverse,loss}:{hero:Fighter;move:number;word:string;reverse:boolean;loss:number}){
  const type=move===1?'guard':move===2?hero.id:'strike'
  return <div className={'duel-fx fx-'+type+(move===2?' school-'+hero.school:'')+(reverse?' reverse':'')} aria-hidden="true">
    {move===1&&<div className="duel-shield">🛡️</div>}
    <div className="duel-shot"><span>{move===2?hero.icon:hero.element}</span><b>{word}</b></div>
    {move===2&&[0,1,2].map(i=><i key={i}>{hero.id==='skyshot'?'⭐':hero.element}</i>)}
    <em>{loss?'−'+loss:'🛡️'}</em>
  </div>
}

export default function Battle({progress,library,record,back}:GameContext){
  const [pair,setPair]=useState<Pair>([null,null])
  const [slot,setSlot]=useState(0)
  const [me,foe]=pair
  const [phase,setPhase]=useState<Phase>('pick')
  const [score,setScore]=useState(initial)
  const [deck,setDeck]=useState<Deck>([])
  const [move,setMove]=useState(0)
  const [wrong,setWrong]=useState<string[]>([])
  const [misses,setMisses]=useState<string[]>([])
  const cancel=useRef<()=>void>(stopSpeech)
  const timers=useRef<number[]>([])
  const locked=useRef(false)
  function speak(...lines:string[]){cancel.current();cancel.current=sayAll(lines,.75,110)}
  function later(ms:number,fn:()=>void){timers.current.push(window.setTimeout(fn,ms))}
  function clear(){
    timers.current.forEach(id=>clearTimeout(id));timers.current=[]
    cancel.current();locked.current=false
  }
  useEffect(()=>{speak(L.choose);return clear},[])
  const q=deck[score.turn%(deck.length||1)]
  const enemy=enemyMove(score.turn)
  const next=me&&foe?resolveTurn(score,move,me.school,foe.school):null
  const incoming=foe&&skill(foe.school,enemy)
  const ultimate=me&&skill(me.school,2)
  const action=phase==='cast'||phase==='reply'
  const done=phase==='end'
  const won=done&&!score.rival
  function choose(f:Fighter){
    tap()
    const next:Pair=[...pair]
    if(pair[1-slot]===f)next[1-slot]=pair[slot]
    next[slot]=f;setPair(next);setSlot(1-slot)
    speak(f.name,f.moves[2],...(!next[1]?[L.rival]:[]))
  }
  function shuffle(){
    const a=Math.floor(Math.random()*roster.length)
    const b=(a+1+Math.floor(Math.random()*(roster.length-1)))%roster.length
    setPair([roster[a],roster[b]]);setSlot(0);speak(roster[a].name,roster[b].name);boing()
  }
  function start(){
    if(!me||!foe)return
    clear()
    const cards=deckFor(me,new Set(library.map(c=>c.char)),progress.watched,progress.battle?.words)
    if(cards.length<5){speak(L.short);return}
    setScore(initial);setWrong([]);setMisses([]);setDeck(cards);setPhase('move');setMove(0)
    speak(L.ready);clink()
  }
  function change(){
    clear();setPhase('pick');setPair([null,null]);setSlot(0);speak(L.choose)
  }
  function answer(c:string){
    if(!q||!me||!foe||!next||locked.current||phase!=='word')return
    if(c!==q.char){
      plop();setWrong(prev=>prev.includes(c)?prev:[...prev,c])
      speak(c,L.retry,q.word);return
    }
    locked.current=true
    if(wrong.length)setMisses(prev=>[...prev,q.word])
    const result=!next.rival?'won':!next.hp?'lost':'playing'
    record({kind:'battle',char:q.char,word:q.word,picked:wrong[0]??c,hero:me.id,rival:foe.id,move,result})
    setPhase('cast');speak(me.moves[move]);whoosh()
    later(870,clink)
    if(next.rival)later(2320,()=>{
      setPhase('reply');speak(foe.moves[enemy]);whoosh();later(830,next.hp===score.hp?clink:boing)
    })
    later(next.rival?4150:2400,()=>{
      setScore(next);setWrong([]);locked.current=false
      if(result!=='playing'){
        setPhase('end');if(!next.rival)cheer();speak(next.rival?L.lose:L.win)
      }else{
        setPhase('move')
        speak(enemyMove(next.turn)===2?L.warn:next.energy===2?L.charged:L.next)
      }
    })
  }
  const backToPick=phase!=='pick'
  const message=phase==='pick'?L.choose:done?won?L.win:L.lose:phase==='word'?q.word:L.help
  return <section className="duel">
    <header className="duel-top">
      <button onClick={backToPick?change:back}>‹ {backToPick?L.change:L.home}</button>
      <h2>⚔️ {L.title}</h2>
      <button aria-label={message} onClick={()=>phase==='word'?speak(q.word,q.sentence):speak(message)}>🔊</button>
    </header>
    {phase==='pick'?<div className="duel-pick">
      <div className="duel-pair">
        <Arena/>
        {pair.map((f,i)=><button className={'duel-slot side'+i} key={i} aria-pressed={slot===i}
          onClick={()=>{setSlot(i);speak(f?.name??(i?L.rival:L.choose))}}>
          <small>{i?L.foe:L.you}</small>
          {f?<><img src={art(f,f.base)} alt=""/><strong>{f.name}</strong><span>{f.icon} {f.moves[2]}</span></>:<b>?</b>}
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
    </div>:me&&foe&&incoming&&ultimate&&<>
      <div className="duel-field">
        <Arena/>
        <Hero f={me} side={0} hp={phase==='reply'?next!.hp:phase==='cast'?next!.healed:score.hp} casting={phase==='cast'} hit={phase==='reply'&&next!.hp<score.hp} win={won} move={move}/>
        <Hero f={foe} side={1} hp={phase==='cast'?next!.afterHit:phase==='reply'?next!.rival:score.rival} casting={phase==='reply'} hit={phase==='cast'&&next!.rival<score.rival} win={done&&!won} move={enemy}/>
        {action&&<Effect key={phase} hero={phase==='cast'?me:foe} move={phase==='cast'?move:enemy} word={phase==='cast'?q.word:''} reverse={phase==='reply'} loss={phase==='cast'?score.rival-next!.afterHit:next!.healed-next!.hp}/>}
        {!done&&!action&&<div className="duel-turn">{score.turn+1}</div>}
      </div>
      <div className="duel-console">
        {phase==='move'?<>
          <button className={'duel-intent'+(enemy===2?' danger':'')} onClick={()=>speak(L.foe,foe.moves[enemy],enemy===2?L.warn:L.next)}>
            {L.foe}　{enemy===2?'⚠️':enemy===1?'🛡️':foe.element} {foe.moves[enemy]}　{'−'+incoming.power+(incoming.heal?' ♥+1':incoming.pierce?' '+L.pierce:'')}</button>
          <div className="duel-moves">
            {me.moves.map((name,i)=><button key={i} aria-label={name} aria-disabled={i===2&&score.energy<2} onClick={()=>{
              if(i===2&&score.energy<2){speak(L.locked);return}
              setMove(i);setPhase('word');tap();speak(q.word,q.sentence)
            }}><span>{[me.element,'🛡️',me.icon][i]}</span><strong>{name}</strong>
              <small>{[L.attack+' 2',L.guard+' 3 · '+L.attack+' 1',score.energy===2?L[ultimate.tag]+' '+ultimate.power+(ultimate.heal?' ♥+1':''):'⚡ '+score.energy+' / 2'][i]}</small>
            </button>)}
          </div>
        </>:phase==='word'?<>
          <div className="duel-prompt">
            <button onClick={()=>{setPhase('move');speak(L.next)}}>‹ {L.cancel}</button>
            <button className="duel-word" onClick={()=>speak(q.word,q.sentence)} aria-label={L.review}>🔊 {[...q.word].map((c,i)=>i===q.index?<b key={i}>{wrong.length?q.char:'?'}</b>:c)}</button>
            <span>{[me.element,'🛡️',me.icon][move]}</span>
          </div>
          <div className="duel-cards">{q.cards.map(c=><button disabled={wrong.includes(c)} key={c} onClick={()=>answer(c)}>{c}</button>)}</div>
        </>:action?<div className="duel-cast" aria-live="polite">
          <strong>{q.sentence.split(q.word)[0]}<mark>{q.word}</mark>{q.sentence.split(q.word)[1]}</strong><b>{phase==='cast'?me.moves[move]:foe.moves[enemy]}</b>
        </div>:<>
          <h3>{won?'🏆':'🌟'} {won?L.win:L.lose}</h3>
          <div className="duel-recap" aria-label={L.result}>{deck.slice(0,Math.min(score.turn,deck.length)).map(card=>
            <button className={misses.includes(card.word)?'retry':''} key={card.word} onClick={()=>speak(card.word,card.sentence)}>{card.word}</button>)}</div>
          <footer className="duel-actions"><button onClick={change}>{L.change}</button><button className="primary" onClick={start}>{L.again} ↻</button></footer>
        </>}
      </div>
    </>}
  </section>
}
