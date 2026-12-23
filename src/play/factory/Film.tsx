import { useEffect, useId, useState } from 'react'
import { Actor } from '../gag/Actor'
import { clamp } from '../gag/gesture'
import type { Theme } from '../../../shared/factory.mjs'

const {sin,cos,PI}=Math
const ink='#392d49'

// 每次換詞重掛場景，從零秒演起。停在最後一格，讓他有時間看清楚結果。
export function useFilm(length=3.6) {
  const [time,setTime]=useState(0)
  useEffect(()=>{
    const start=performance.now()
    let frame=0, last=-40
    const run=(now:number)=>{
      if(now-last>=30){setTime(Math.min(length,(now-start)/1000));last=now}
      if(now-start<length*1000) frame=requestAnimationFrame(run)
    }
    frame=requestAnimationFrame(run)
    return ()=>cancelAnimationFrame(frame)
  },[length])
  return time
}

// 這幾隻動物有自製的圖（跟角色同樣的粗框），畫出來時換掉系統 emoji
const ART:Record<string,string>={'🐙':'octopus','🦐':'shrimp','🐂':'cow','🐴':'horse','🐢':'turtle','🐠':'fish'}

export function Prop({x,y,a=0,size=70,children}:{x:number;y:number;a?:number;size?:number;children:string}){
  const art=ART[children]
  if(art)return <image href={`/props/${art}.png`} transform={`translate(${x} ${y}) rotate(${a})`} x={-size*.6} y={-size*.6} width={size*1.2} height={size*1.2}/>
  return <text transform={`translate(${x} ${y}) rotate(${a})`} y={size*.33} fontSize={size} textAnchor="middle">{children}</text>
}

export function Engine({t}:{t:number}){
  return <g stroke={ink} strokeWidth="6" strokeLinejoin="round">
    <path d="M-98 24V-82H-13V-39H89V23Z" fill="#f55843"/>
    <path d="M31 -39V-76H22V-90H68V-76H58V-39M-109 -82V-99H-3V-82Z" fill="#395887"/>
    <rect x="-79" y="-65" width="46" height="45" rx="9" fill="#a5ecff"/>
    <path d="M-112 8H98L116 37H-112Z" fill="#ffd451"/>
    {[-67,12,73].map(x=><g key={x} transform={`translate(${x} 39) rotate(${t*365})`}>
      <circle r="25" fill="#275a80"/><path d="M-17 0H17M0 -17V17" stroke="#cfe3ed"/><circle r="7" fill="#ffcf4d"/>
    </g>)}
    {[0,1,2].map(i=>{
      const u=(i/3+t*.95)%1
      return <circle key={i} cx={45-u*114} cy={-104-u*61} r={9+u*19} fill="white" opacity={1-u} stroke="none"/>
    })}
  </g>
}

export function Film({theme,word}:{theme:Theme;word:string}){
  return <FilmFrame theme={theme} word={word} t={useFilm()}/>
}

/** 一格畫面，只由 t 決定（npm run snap 拿它逐格比對） */
export function FilmFrame({theme,word,t}:{theme:Theme;word:string;t:number}){
  const id=useId()
  const b=(start=0,d=.7)=>word?clamp((t-start)/d):0
  const p=b(.15,.94), q=b(1.06,.86), u=b(1.91,.88), jump=sin(PI*q)
  // 臉跟著那句話：屁股卡住擠眼、飛上天張嘴、變黑炭難過、發現褲子沒跟上嚇一跳、蛋捲跑掉也嚇一跳
  const mood=word==='火車'?(q>.4?'ouch':undefined):word==='火山'?(u>.3?'sad':p>.1?'gasp':undefined):word==='火箭'?(q>.3?'gasp':'smile')
    :word==='蛋捲'?(q>.05?'gasp':undefined):word==='蛋餅'?(q>.05&&u<.6?'ouch':undefined):undefined
  const hero=(x:number,y:number,a=0,s=.86,energy=jump)=> <g transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}><Actor name={theme.hero} t={t} energy={energy} mood={mood}/></g>
  const {sky,snow}=theme
  const content=()=>{
    switch(word){
      case '火車':return <>
        <path d="M0 302H800" stroke="#705265" strokeWidth="13" strokeDasharray="22 9"/>
        <g transform={`translate(${934-478*p} 229)`}>
          <Engine t={t}/>
          <rect x="-328" y="-126" width="213" height="164" rx="12" fill="#2b5375" stroke={ink} strokeWidth="6"/>
          <path d="M-326 48h204" stroke={ink} strokeWidth="19" strokeDasharray="45 32"/>
        </g>
        {hero(211+23*p,219-32*jump,10*sin(t*26)*q,.86+.14*q)}
        {[-1,1].map(s=><rect key={s} x={234+s*(149-77*q)-31} y="102" width="62" height="163" rx="10" fill="#ffc548" stroke={ink} strokeWidth="6" opacity={p}/>)}
        <Prop x={665} y={143-47*u} size={82*u}>😳</Prop>
      </>
      case '火山':return <>
        <path d="M114 332L285 158H452L663 332Z" fill="#835467" stroke={ink} strokeWidth="7"/>
        <path d="M249 199L285 158H452L512 208Q471 176 450 234Q385 162 350 217T249 199" fill="#ff743e"/>
        {Array.from({length:15},(_,i)=><circle key={i} cx={366+sin(i*8)*p*139} cy={149-p*68+cos(i)*65+q*125} r={p*(9+i%5)} fill={i%2?'#ff5839':'#ffe350'}/>)}
        <g style={{filter:`grayscale(${q}) brightness(${1-.61*q})`}}>{hero(362+256*q,154-131*sin(PI*p)+87*q,360*p,.72)}</g>
        <Prop x={622} y={127} size={53*u}>💨</Prop>
      </>
      case '火箭':return <>
        <rect width="800" height="360" fill="#393372" opacity={p}/>
        {Array.from({length:20},(_,i)=><circle key={i} cx={i*237%800} cy={(i*47+160*p)%360} r={2+i%4} fill="#fff"/>)}
        <circle cx="675" cy="97" r="73" fill="#ffdf93"/><circle cx="648" cy="66" r="19" fill="#edc679"/>
        <g transform={`translate(${233+260*p} ${250-124*p}) rotate(${23*p})`}>
          <path d="M-52 58Q-81 -68 0 -132Q82 -68 52 58L89 105L33 85H-33L-89 105Z" fill="#ef5355" stroke={ink} strokeWidth="7"/>
          <path d="M-34 88L0 166L34 88" fill="#ffb22a"/>
          {hero(0,0,0,.58)}
        </g>
        <Prop x={177} y={258+19*q} size={107*p} a={-24}>🩳</Prop>
      </>
      case '蛋糕':return <>
        {hero(391,244+18*jump)}
        <g transform={`translate(391 ${-119+293*p-53*jump})`}>
          <rect x="-125" y="-68" width="250" height="82" rx="24" fill="#ffae57" stroke={ink} strokeWidth="6"/>
          <path d="M-126 -54Q-126 -80 -94 -80H99Q132 -75 125 -44Q96 -5 65 -40Q34 -1 0 -39Q-29 -7 -59 -37Q-109 -11 -126 -54" fill="#fff7eb" stroke={ink} strokeWidth="5"/>
          {[-1,0,1].map(i=><Prop key={i} x={i*75} y={-87} size={46}>🍓</Prop>)}
        </g>
        {[-1,1].map(s=><circle key={s} cx={391+s*122} cy={148+142*q} r={21*q} fill="white"/>)}
      </>
      case '蛋餅':return <>
        <ellipse cx="396" cy="309" rx="291" ry="36" fill="#648298" stroke={ink} strokeWidth="7"/>
        <ellipse cx="396" cy="292" rx={247-118*p} ry="29" fill="#ffe28a"/>
        <g transform={`rotate(${360*q} 400 202)`}>
          {hero(400,192,0,.88)}
          {[-1,1].map(s=><g key={s} transform={`translate(${400+s*(189-144*p)} ${283-50*p}) rotate(${s*(80-103*p)})`}>
            <rect x="-62" y="-64" width="124" height="142" rx="36" fill="#ffdb81" stroke="#ac622a" strokeWidth="6"/>
            <path d="M-30 -32l25 12m17 43l26 -7" stroke="#63964e" strokeWidth="11"/>
          </g>)}
        </g>
      </>
      case '蛋捲':return <g transform={`translate(${255+326*q} ${198-22*Math.abs(sin(q*16))})`}>
        {[-1,1].map(s=><path key={s} d={`M${34*s} 52l${s*53*sin(t*14)} 51h24`} stroke={ink} strokeWidth="16" fill="none" strokeLinecap="round"/>)}
        {hero(0,-39,0,.68)}
        <g transform={`translate(0 ${157*(1-p)})`}>
          <rect x="-127" y="-20" width="254" height="95" rx="42" fill="#ffbd48" stroke="#944b2d" strokeWidth="6"/>
          {[-84,-39,6,51].map(x=><path key={x} d={`M${x} 65l31 -76`} stroke="#ffe59a" strokeWidth="13"/>)}
          <ellipse cx="107" cy="28" rx="24" ry="42" fill="#99502f" stroke="#ffe190" strokeWidth="9"/>
        </g>
      </g>
      case '雪人':return <>
        <g transform={`translate(${79+p*157+q*155} ${213-32*Math.abs(sin(t*9))}) rotate(14)`}>
          <circle cy="34" r="79" fill="white"/><circle cy="-70" r="60" fill="white"/>
          <path d="M-16 -88v5M17 -88v5M-8 -48h22" stroke={ink} strokeWidth="10" strokeLinecap="round"/>
          <path d="M-3 -79L89 -60L-3 -58Z" fill="#ff8734"/>
          {[-1,1].map(s=><path key={s} d={`M${s*53} 3l${s*78} -66`} stroke="#895447" strokeWidth="12"/>)}
        </g>
        {hero(348+265*b(.2,2),232-28*Math.abs(sin(t*13)),19)}
      </>
      case '雪花':return <>
        {hero(400,212,17*sin(t*28)*jump,1)}
        {Array.from({length:13},(_,i)=><Prop key={i} x={402+cos(i*4)*(1-p)*282+sin(i*13)*q*346} y={17+194*p-q*(114+sin(i)*79)} size={44} a={t*102}>❄️</Prop>)}
      </>
      case '雪糕':return <>
        {hero(304-53*q,225,-13*q,1)}
        <path d={`M${332-53*q} 243L${332+147*p+83*q} 191`} stroke="#fb6086" strokeWidth="26" strokeLinecap="round"/>
        <Prop x={538+80*q} y={195} size={202} a={20*sin(q*PI)}>🍦</Prop>
      </>
      case '足球':return <>
        <path d="M553 308V85H766V308" stroke="white" strokeWidth="14" fill="none"/>
        {[0,1,2,3,4].map(i=><path key={i} d={`M560 ${112+42*i}h201M${575+i*42} 89v220`} stroke="#ffffffab" strokeWidth="3"/>)}
        {hero(335+312*q,240-117*jump,720*q,.74)}
        <Prop x={45+217*p-76*q} y={247-74*sin(p*PI)} size={115} a={p*359}>⚽</Prop>
      </>
      case '氣球':return <g transform={`translate(${317+143*p} ${316-128*p+10*sin(t*6)}) rotate(${7*sin(t*5)})`}>
        <path d="M0 -77V-124" stroke={ink} strokeWidth="4"/>
        <Prop x={0} y={-126} size={132}>🎈</Prop>
        {hero(0,36,0,.84)}
      </g>
      case '地球':return <>
        <Prop x={68+309*b(.1,2.3)} y={179} size={334} a={t*101}>🌏</Prop>
        {hero(353+316*b(.15,2.35),216-24*Math.abs(sin(t*14)),19)}
      </>
      default:return <>
        <ellipse cx="396" cy="306" rx="156" ry="20" fill="#22556c30"/>
        {hero(393,203-14*sin(t*5),4*sin(t*4),1)}
        <text x="507" y="102" fontSize="82" fontWeight="bold" fill={ink}>?</text>
      </>
    }
  }
  return <svg className="wf-film" viewBox="0 0 800 360" aria-hidden="true">
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor={sky}/><stop offset="1" stopColor="#fff9ce"/></linearGradient></defs>
    <rect width="800" height="360" fill={`url(#${id})`}/>
    <path d="M0 242Q103 25 328 271Q590 90 800 215V360H0Z" fill={snow?'#dcf6ff':'#91d5b0'}/>
    <path d="M0 283Q291 232 800 276V360H0Z" fill={snow?'white':'#ceed9d'}/>
    <Prop x={105} y={66} size={99}>☁️</Prop><Prop x={685} y={68} size={72}>{snow?'❄️':'☀️'}</Prop>
    {content()}
  </svg>
}
