import {useEffect,useState} from 'react'
import {EXTRAS} from '../../../shared/story-extras.mjs'
import {say,stopSpeech,voiceDuration} from '../../lib/audio'
import {achoo,boing,cheer,drum,hic,magic,plop,toot} from '../../lib/sfx'
import {At,Icon,Pop,World,abs,ink,seq,sides,sin,timing} from '../../story/films/ReelKit'
import {Dumpling} from './shows/dumpling'
import {Pig} from './Pig'
import {Actor} from '../gag/Actor'
import {SubBar} from '../ui'

const sounds:Record<string,Array<()=>void>>={
  cold:[hic,plop,achoo],dumpling:[plop,boing,cheer],thunderdance:[drum,drum,toot],
  cake:[hic,boing,magic],thief:[magic,boing,plop],
}

// 每幕依語音長度伸縮，角色的呼吸和點擊反應仍用實際秒數。
export function SecretFrame({id,t,u,bump}:{id:string;t:number;u:number;bump:number}){
  const {ease:e,arc:a,k}=timing(u)
  const act=e(1,.26),end=e(2,.26)
  const dance=abs(sin(10*t))
  const bounce=44*bump
  const x=405+(id==='thief'?act*(1-end)*159*sin(t*3):0)
  const y=255-bounce-(id==='thunderdance'?act*dance*71:0)
  return <svg className="anim-stage" viewBox="0 0 800 450" data-secret={id} aria-hidden="true">
    <World t={t} night={id==='thunderdance'} water={false}/>
    <ellipse cx={x} cy="370" rx={137-26*bump} ry="18" fill="#46285d30"/>
    {id==='cold'&&<>
      <At x={x} y={y} s={1.18} r={-11*a(1.84,.4)}>
        <Pig t={t} hits={2} tapAge={u<2?1-act*.58:2} char="" acting={{gasp:act>.2,stride:0,look:-3,lift:end+bump}}/>
      </At>
      <Icon x={207+196*e(.36,.5)} y={224-72*a(.36,.5)} s={80*(1-e(.76,.2))}>🌽</Icon>
      {seq(28).map(i=>{
        const f=(t*1.12+i*.173)%1,s=i%2?1:-1
        return <At key={i} x={x+s*(17+f*(191+(i%7)*26))} y={y-8-(202+i%3*23)*sin(f*3.14)+154*f*f} r={f*386} s={act*(1+.5*bump)}>
          <path d="M-14 1Q-25 -16 -6 -15Q9 -30 14 -8Q31 4 13 10Q8 24 -5 15Q-24 19 -14 1Z" fill="#fff6c0" stroke="#c57c27" strokeWidth="3"/><circle r="6" fill="#ffb538"/>
        </At>
      })}
      {sides.map(s=><Icon key={s} x={x+s*193} y={317} s={136*end}>🍿</Icon>)}
    </>}
    {id==='dumpling'&&<>
      <At x={299+41*act} y={249-70*dance*act-bounce} r={10*sin(t*7)}>
        <Dumpling size={223} t={t} small/>
      </At>
      <At x={472+56*act} y={260-act*dance*38} s={.43+.54*act}>
        <At x={0} y={-131*end} s={end} r={7*sin(5*t)}><Dumpling size={238} t={t} small/>
          <path d="M-57 6Q-27 -17 0 3Q27 -17 57 6Q24 27 0 11Q-24 27 -57 6" fill={ink}/></At>
        <rect x="-108" y="-49" width="216" height="151" rx="33" fill="#3577d9" stroke={ink} strokeWidth="8"/>
        <rect x="-77" y="5" width="154" height="73" rx="20" fill="#86caff" stroke={ink} strokeWidth="6"/>
        <Icon x={0} y={37} s={53}>⭐</Icon>
        <rect x="-113" y={-83-24*end} width="226" height="69" rx="33" fill="#579afa" stroke={ink} strokeWidth="7"/>
      </At>
    </>}
    {id==='thunderdance'&&<>
      {sides.map(s=><At key={s} x={400+s*227} y={282-abs(sin(9*t+s))*76*act} r={s*16*sin(t*9)*act}>
        <Icon x={0} y={0} s={154}>🥁</Icon>
        <Icon x={0} y={-117} s={64*act}>🎶</Icon>
      </At>)}
      <At x={x} y={y} r={-28+act*28+sin(t*9)*14*act} s={1.17}>
        <Actor name="frog" t={t} energy={bump+act*dance}/>
        <Icon x={-116} y={-92} s={70*(1-act)}>💤</Icon>
        {sides.map(s=><At key={s} x={s*56} y={74} r={s*(sin(t*11)*32+60)} s={end}>
          <path d="M0 0V-133" stroke={ink} strokeWidth="8" strokeLinecap="round"/><circle cy="-135" r="15" fill="#ffce43"/>
        </At>)}
      </At>
      <Icon x={241} y={315} s={119*end}>💨</Icon>
    </>}
    {id==='cake'&&<>
      <Icon x={171} y={301} s={167}>🎂</Icon>
      <At x={450} y={y} s={1.19}><Actor name="mouse" t={t} energy={bump+.34*dance}/>
        {sides.map(s=><At key={s} x={s*4} y={10} w={s} r={4*sin(t*7)}>
          <path d={`M0 0 Q${40+112*act} ${-34-28*end} ${26+128*act-61*end} ${7+21*end} Q${36+96*act} ${22+38*end} 0 12Z`} fill="#fff3d8" stroke={ink} strokeWidth="4"/>
        </At>)}
        <circle cy="12" r={18*end} fill="#f94267" stroke={ink} strokeWidth={3*end}/>
      </At>
    </>}
    {id==='thief'&&<>
      <At x={x} y={y-16*act*dance} r={-11*act*sin(t*7)}>
        <Pig char="" t={t} hits={0} tapAge={9} acting={{lift:bump+end,gasp:act>.1,look:-6,stride:act*sin(t*16)}}/>
        <At x={0} y={-86-78*end} r={end*23}><path d="M-86 0Q-72 -85 0 -76Q84 -75 85 0Z" fill="#c58d59" stroke={ink} strokeWidth="6"/>
          <rect x="-104" y="-12" width="208" height="24" rx="12" fill="#f9ce78" stroke={ink} strokeWidth="6"/></At>
      </At>
      <At x={x-202+202*end} y={291-49*dance*act-144*end} s={.66-.22*end}>
        <Dumpling size={210} t={t} small/>
      </At>
      <Icon x={x+127} y={y-51} s={94*end}>🔍</Icon>
    </>}
    <Pop x={x} y={y} k={k(2,.34)}/>
  </svg>
}

export default function SecretShow({id,back}:{id:string;back:()=>void}){
  const [title,...lines]=EXTRAS[id]
  const [time,setTime]=useState(0)
  const [poke,setPoke]=useState(-2)
  const [run,setRun]=useState(0)
  const lengths=lines.map(l=>Math.max(3.2,(voiceDuration(l)??l.length*.3)+.8))
  const starts=[0,lengths[0],lengths[0]+lengths[1]]
  const total=starts[2]+lengths[2]
  useEffect(()=>{
    let raf=0,last=0
    const start=performance.now()
    const timers=starts.map((s,i)=>window.setTimeout(()=>{sounds[id][i]();say(lines[i],.85)},s*1000+100))
    const tick=(now:number)=>{
      const t=(now-start)/1000
      if(now-last>=32||t>=total){setTime(Math.min(total,t));last=now}
      if(t<total)raf=requestAnimationFrame(tick)
    }
    raf=requestAnimationFrame(tick)
    return ()=>{cancelAnimationFrame(raf);timers.forEach(clearTimeout);stopSpeech()}
  },[id,run])
  const i=time>=starts[2]?2:time>=starts[1]?1:0
  const again=()=>{setPoke(-2);setTime(0);setRun(r=>r+1)}
  return <div className="story secret-show">
    <SubBar title={'🎁 '+title} onBack={back} backLabel="← 回去"/>
    <main><button aria-label="戳戳看" onClick={()=>{if(time>=total)again();else{boing();setPoke(time)}}}>
      <SecretFrame id={id} t={time} u={i+(time-starts[i])/lengths[i]} bump={time>=total?0:timing(time-poke).arc(0,.68)}/>
    </button><p>{lines[i]}</p><button className="story-btn go" onClick={again}>🔁 再看一次</button></main>
  </div>
}
