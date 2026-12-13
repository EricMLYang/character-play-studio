import {useEffect} from 'react'
import { TRAINS, FACTORY_SAY as V } from '../../../shared/factory.mjs'
import {sayAll} from '../../lib/audio'
import { toot, whoosh, boing, rumble } from '../../lib/sfx'
import {SubBar} from '../ui'
import {Engine, Prop, useFilm} from './Film'
import {clamp} from '../gag/gesture'

const {sin,cos,PI}=Math
export default function Rail({text,known,icon,onBack,onRide,replay}:{
  text:string;known:boolean;icon:string;onBack:()=>void;onRide:()=>void;replay:()=>void
}){
  const t=useFilm(4.9)
  const fly=text==='飛車', wind=text==='風車', gas=text==='屁車', cow=text==='牛車'
  const monster=text==='怪獸', rex=text==='恐龍'
  const p=clamp((t-.42)/.68), q=clamp((t-1.16)/1.37)
  const scale=text.length===4?.78:text.length===3?.9:1
  const x=435+40*(text.length-2)+113*q-280*(1-clamp(t/.88))
  const y=239-(fly||wind?p*98+14*sin(t*6):rex?Math.abs(28*sin(t*12))*p:gas?54*sin(q*PI):0)
  useEffect(()=>{
    const stop=sayAll(TRAINS[text]?[TRAINS[text][1]]:[known?V.known:V.made,...text,V.ride],.85,90)
    const timer=setTimeout(gas?toot:fly||wind?whoosh:monster||rex?rumble:boing,590)
    return ()=>{clearTimeout(timer);stop()}
  },[text,known])
  return <div className="wf rail-show">
    <SubBar title={text} stat={known?'📖 詞語':'💡 我的創作'} onBack={onBack} backLabel="← 再接"/>
    <div className="rail-content">
      <button className="wf-movie" aria-label="再看變身" onClick={replay}>
        <svg viewBox="0 0 800 360" className="wf-film" aria-hidden>
          <rect width="800" height="360" fill="#9edfff"/>
          <Prop x={91} y={57} size={89}>☁️</Prop><Prop x={709} y={65}>☀️</Prop>
          <path d="M0 225Q128 15 343 214Q532 23 800 193V360H0Z" fill="#83d79d"/>
          <path d="M0 268Q143 214 800 264V360H0Z" fill="#dded8d"/>
          <path d="M0 311H800" stroke="#976340" strokeWidth="23" strokeDasharray="16 20" strokeDashoffset={t*(gas?463:175)}/>
          <path d="M0 302H800M0 321H800" stroke="#404e65" strokeWidth="6"/>
          <g transform={`translate(${x} ${y}) scale(${scale})`}>
            {[...text].map((c,i)=>{
              const eat=monster?clamp((t-1-i*.41)/.65):0
              return <g key={i} transform={`translate(${(-177-113*(text.length-1-i))*(1-eat)} ${6*sin(t*11+i)}) scale(${1-eat})`}>
                <rect x="-54" y="-69" width="108" height="107" rx="21" fill={i%2?'#ffd15a':'#ff9783'} stroke="#43345a" strokeWidth="6"/>
                <text fontSize="70" fontWeight="bold" y="10" fill="#312047" textAnchor="middle">{c}</text>
                {[-32,32].map(n=><circle key={n} cx={n} cy="48" r="16" fill="#35547a"/>)}
              </g>
            })}
            {cow && <><path d="M96 18H180" stroke="#ad6942" strokeWidth="8"/><g transform="translate(163 0) scale(-1 1)"><Prop x={0} y={-11+sin(t*17)*9} size={134}>🐂</Prop></g></>}
            {gas && Array.from({length:6},(_,i)=><circle key={i} cx={-115-i*65} cy={52+sin(12*t+i)*19} r={p*(12+i*6)} fill="#faffdfba"/>)}
            <Engine t={t}/>
            {fly && <g transform={`translate(34 -38) rotate(${sin(t*14)*14}) scale(${p*.74})`}>
              <path d="M10 0Q-72 49 -188 -74Q-169 -81 -121 -62Q-192 -106 -147 -104L-29 -61Z" fill="white" stroke="#596cb5" strokeWidth="6"/>
            </g>}
            {wind && <g transform={`translate(-25 -46) scale(${p}) rotate(${t*305})`}>
              {[0,90,180,270].map(a=><path key={a} transform={`rotate(${a})`} d="M0 0L-28 -105L19 -90Z" fill={a%180?'#ff787e':'#ffd966'} stroke="#734363" strokeWidth="4"/>)}
              <circle r="12" fill="white"/>
            </g>}
            {rex && <>
              <Prop x={54} y={-69} size={117*p}>🦖</Prop>
              {[-1,1].map(s=><path key={s} d={`M${s*51} 13l${s*sin(t*12)*46} 49h29`} fill="none" stroke="#478b46" strokeWidth={p*29} strokeLinecap="round"/>)}
            </>}
            {monster && <g transform={`scale(${p})`}>
              <ellipse rx="126" ry="88" cy="-26" fill="#a575dc" stroke="#463057" strokeWidth="6"/>
              <ellipse rx="69" ry={24+22*sin(t*9)} cx="-59" fill="#522141"/>
              {[-36,30].map(n=><g key={n}><circle cx={n} cy="-85" r="31" fill="white"/><circle cx={n-9} cy="-83" r="13" fill="#251134"/></g>)}
            </g>}
            {!TRAINS[text] && <Prop x={-49} y={-116+sin(13*t)*13} size={103*p} a={360*p}>{icon||'✨'}</Prop>}
            {gas && <Prop x={-291} y={-116+sin(t*9)*11} size={101*p}>💨</Prop>}
          </g>
        </svg>
      </button>
      <div className="wf-nav">
        <button onClick={replay}>↻ 再變一次</button>
        <button onClick={onRide}>▶ 看字卡</button>
        <button onClick={onBack}>🚂 再接</button>
      </div>
    </div>
  </div>
}
