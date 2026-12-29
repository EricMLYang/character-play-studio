import type {ReactNode} from 'react'
import {At,Flame,ink,seq,sin,cos,PI,abs,timing,type Point} from './ReelKit'
import {swipe} from '../../anim/shape'
import {Img} from '../../anim/Tinted'
import {useGlyph} from './WriteFriend'

// 偷字怪系列五本共用的零件：會呼吸的角色、照時間表換姿勢、五種招式、墨水、鏡頭震動、缺一塊的字。
// 招式都吃 power（他把部件推回去的力氣 0～1，story/power.ts）：用力推，水柱就粗、火就大、踢得就遠。
export const GROUND=392
export const mix=(a:number,b:number,u:number)=>a+(b-a)*u
export const clamp=(u:number)=>Math.max(0,Math.min(1,u))

/** 數值照時間表走：[[0,100],[1.2,400],[2,400]]，兩點之間緩入緩出 */
export function track(t:number,keys:Point[]){
  if(t<=keys[0][0])return keys[0][1]
  for(let i=1;i<keys.length;i++)if(t<keys[i][0]){
    const u=(t-keys[i-1][0])/(keys[i][0]-keys[i-1][0])
    return mix(keys[i-1][1],keys[i][1],u*u*(3-2*u))
  }
  return keys[keys.length-1][1]
}
/** 姿勢照時間表換：[[0,'idle'],[1.2,'slash']]。since 是換到這個姿勢後過了幾秒，Crew 拿它做壓扁回彈 */
export function poses(t:number,keys:[number,string][]){
  let now=keys[0]
  for(const key of keys)if(t>=key[0])now=key
  return {pose:now[1],since:now===keys[0]?9:t-now[0]}
}
/** 打中的那一刻停一下（hit-stop）：把劇本時間在 at 卡住 dur 秒。招式要重就用它，全部的東西都吃同一個回傳值 */
export const stop=(t:number,at:number,dur=.11)=>t<at?t:t<at+dur?at:t-dur
/** 鏡頭震動：打中時整個場景包 <g transform={shake(t,2.2,power)}>。不會快速閃，只晃 .4 秒 */
export function shake(t:number,at:number,power=.5){
  const u=t-at
  if(u<0||u>.42)return undefined
  const a=(6+13*power)*(1-u/.42)
  return `translate(${a*sin(u*58)} ${a*.55*cos(u*47)})`
}
/**
 * 角色。(x,y) 是腳底；圖預設朝左，right 翻過來。自己會呼吸、換姿勢時會壓一下彈回來，所以永遠不會僵住。
 * act 給 poses() 的結果；squash 額外的壓扁（落地、被打）；hop 離地多高（影子會跟著變小）。
 */
export function Crew({who,act,x,y=GROUND,size=290,right=false,t,r=0,hop=0,squash=0,shadow=true}:{
  who:string;act:{pose:string;since:number};x:number;y?:number;size?:number;right?:boolean;t:number;r?:number;hop?:number;squash?:number;shadow?:boolean}){
  const u=clamp(act.since/.34),pop=act.since<.34?.15*sin(u*PI*2)*(1-u):0
  const v=.014*sin(t*4.6+x)-pop-squash
  return <>
    {shadow&&<ellipse cx={x} cy={y+3} rx={size*.29*(1-Math.min(.6,hop/420))} ry={size*.04} fill="#1d183844"/>}
    <g transform={`translate(${x} ${y-hop}) rotate(${r+1.1*sin(t*2.3+x)}) scale(${(right?-1:1)*(1-v)} ${1+v})`}>
      <Img href={`/hero/${who}/${act.pose}.png`} x={-size/2} y={-.953*size} size={size}/>
    </g>
  </>
}

/** 大浪象的水柱：k 0→1 是噴多遠。一整條會扭的水，頭是一團浪花 */
export function Water({from,to,k,t,power=.5,fade=0}:{from:Point;to:Point;k:number;t:number;power?:number;fade?:number}){
  if(k<=.02||fade>=1)return null
  const w=34+58*power,n=13,dx=to[0]-from[0],dy=to[1]-from[1],len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len
  const pts=seq(n).map(i=>{const u=i/(n-1)*k,b=sin(u*9-t*15)*(3+11*u)-46*sin(PI*u)*(abs(dx)>abs(dy)?1:0)*.5
    return {x:from[0]+dx*u+nx*b,y:from[1]+dy*u+ny*b}})
  const line=pts.map((p,i)=>`${i?'L':'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(''),tip=pts[n-1]
  return <g opacity={1-fade} fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={line} stroke="#1673c8" strokeWidth={w+10}/><path d={line} stroke="#3dbcf2" strokeWidth={w}/>
    <path d={line} stroke="#c9f5ff" strokeWidth={w*.36} strokeDasharray="64 38" strokeDashoffset={-t*620}/>
    {seq(9).map(i=>{const a=i*2.4+t*5,d=w*(.42+.25*sin(t*13+i*2))
      return <circle key={i} cx={tip.x+cos(a)*d} cy={tip.y+sin(a)*d*.8} r={w*(.2+i%3*.08)} fill={i%2?'#fff':'#9be8ff'} stroke="#3aa5e2" strokeWidth="3"/>})}
  </g>
}
/** 火牙狼的雙刃：k 0→1 斬過去，兩道彎彎的火弧往左飛 */
export function Slash({x,y,k,power=.5}:{x:number;y:number;k:number;power?:number}){
  if(k<=0||k>=1)return null
  const s=.7+.9*power,o=Math.min(1,(1-k)*2.6)
  return <g opacity={o}>{[-1,1].map(d=><At key={d} x={x-250*k*s} y={y} s={s*(.55+.75*k)} r={d*34}>
    <path d="M34 -118Q-92 0 34 118Q-34 0 34 -118Z" fill="#ff5a1f" stroke="#8d1d12" strokeWidth="6" strokeLinejoin="round"/>
    <path d="M22 -84Q-58 0 22 84Q-20 0 22 -84Z" fill="#ffe16b"/>
  </At>)}</g>
}
/** 飛腿鹿踢出的半月光：往左飛，越飛越大 */
export function Crescent({x,y,k,power=.5,reach=330}:{x:number;y:number;k:number;power?:number;reach?:number}){
  if(k<=0||k>=1)return null
  return <g opacity={Math.min(1,(1-k)*3)}>{seq(3).map(i=><At key={i} x={x-reach*k+i*44} y={y} s={(.5+.8*k)*(.75+.7*power)*(1-i*.2)}>
    <path d="M46 -112Q-86 0 46 112Q-22 0 46 -112Z" fill={['#fff','#d9b0ff','#9b4dff'][i]} stroke="#6a2bc4" strokeWidth="5" opacity={1-i*.27}/>
  </At>)}</g>
}
/** 鐵手猴的鐵拳：(x,y) 拳頭中心，後面拖著速度線 */
export function Fist({x,y,size=170,r=0,right=false,speed=0}:{x:number;y:number;size?:number;r?:number;right?:boolean;speed?:number}){
  return <At x={x} y={y} r={r} w={right?-1:1}>
    {speed>0&&seq(4).map(i=><path key={i} d={swipe([{x:size*.35,y:(i-1.5)*size*.2},{x:size*(.7+.5*speed),y:(i-1.5)*size*.23},{x:size*(1+.9*speed),y:(i-1.5)*size*.26}],10+i%2*7,true)} fill="#fff" opacity={.85*speed}/>)}
    <image href="/props/glove-fist.png" x={-size/2} y={-size/2} width={size} height={size}/>
  </At>
}
/** 火牙狼舉高的火、噴出去的火都用 ReelKit 的 Flame；這個是照亮四周的一圈光（不閃，慢慢呼吸） */
export const Glow=({x,y,r,t,k=1,color='#ffdf7a'}:{x:number;y:number;r:number;t:number;k?:number;color?:string})=>k<=0?null:
  <g fill={color}>{[1,.72,.46].map((s,i)=><circle key={i} cx={x} cy={y} r={r*s*k*(1+.03*sin(t*3+i))} opacity={.16+.09*i}/>)}</g>
/** 打中的那一刻：放射狀的尖角爆點，字和角色之間用它，比 Pop 重 */
export function Impact({x,y,k,power=.5,color='#fff'}:{x:number;y:number;k:number;power?:number;color?:string}){
  if(k<=0||k>=1)return null
  const R=(70+110*power)*(.45+.75*Math.sqrt(k)),n=12
  const star=(a:number,b:number)=>seq(n*2).map(i=>{const q=i*PI/n,d=(i%2?b:a)*(1+.18*sin(i*2.7));return `${i?'L':'M'}${(cos(q)*d).toFixed(1)} ${(sin(q)*d).toFixed(1)}`}).join('')+'Z'
  return <At x={x} y={y} r={k*16}><g opacity={Math.min(1,(1-k)*2.4)}><path d={star(R,R*.55)} fill={color} stroke={ink} strokeWidth="6" strokeLinejoin="round"/><path d={star(R*.62,R*.32)} fill="#ffd84a"/></g></At>
}
/** 墨水潑開：k 0→1，從 (x,y) 噴成一顆顆掉下來的墨水滴 */
export function Ink({x,y,k,n=12,reach=150}:{x:number;y:number;k:number;n?:number;reach?:number}){
  if(k<=0||k>=1)return null
  return <g fill="#241d49" stroke="#5a49a0" strokeWidth="3">{seq(n).map(i=>{const a=-PI*(.08+.84*((i*.618)%1)),d=reach*(.45+.55*((i*.37)%1))
    return <circle key={i} cx={x+cos(a)*d*k} cy={y+sin(a)*d*k+210*k*k} r={(7+i%4*4)*(1-k*.45)}/>})}</g>
}
/** 地上的墨水漬：k 0→1 攤開 */
export const Puddle=({x,y=GROUND+4,k,w=120}:{x:number;y?:number;k:number;w?:number})=>k<=0?null:
  <At x={x} y={y} s={k}><path d={`M${-w} 0Q${-w*.9} -17 ${-w*.45} -13Q${-w*.2} -27 ${w*.15} -16Q${w*.6} -25 ${w*.8} -8Q${w*1.12} 2 ${w*.7} 10Q0 20 ${-w*.6} 11Q${-w*1.05} 12 ${-w} 0Z`} fill="#241d49"/><path d={`M${-w*.5} -5q${w*.3} -9 ${w*.62} -2`} stroke="#8d7ad0" strokeWidth="5" strokeLinecap="round" fill="none"/></At>
/** 衝刺的速度線：整個畫面橫著掃過去（dir -1 往左跑） */
export const Speed=({t,k,dir=-1}:{t:number;k:number;dir?:number})=>k<=0?null:<g opacity={k*.8} stroke="#fff" strokeLinecap="round">{seq(12).map(i=>{
  const u=(t*1.9+i*.37)%1,x=dir<0?-160+1120*u:960-1120*u
  return <path key={i} d={`M${x} ${36+i*31}h${dir*-(90+i%4*40)}`} strokeWidth={3+i%3*3}/>})}</g>
/**
 * 半空中的一塊字：白底圓角方塊加楷書筆畫。hide 是還缺的那幾筆（畫成虛線空位），hot 是發亮的那幾筆。
 * 偷字怪偷走的、角色搶回來的都用這個；讓他一直看得到「缺哪一塊」。
 */
export function Tile({char,x,y,size=120,r=0,hide=[],hot=[],color='#ff6a2b',bare=false}:{
  char:string;x:number;y:number;size?:number;r?:number;hide?:number[]|'rad'|'body';hot?:number[]|'rad';color?:string;bare?:boolean}){
  const data=useGlyph(char),k=size*.86/1024
  const rad=data?.radStrokes??[]
  const gone=hide==='rad'?rad:hide==='body'?(data?.strokes.map((_,i)=>i).filter(i=>!rad.includes(i))??[]):hide
  const lit=hot==='rad'?rad:hot
  return <At x={x} y={y} r={r}>
    {!bare&&<rect x={-size/2} y={-size/2} width={size} height={size} rx={size*.17} fill="#fffbea" stroke={ink} strokeWidth={size*.04}/>}
    {data&&<g transform={`scale(${k} ${-k}) translate(-512 -388)`} strokeLinejoin="round">{data.strokes.map((d,i)=>gone.includes(i)
      ?(hide==='body'?null:<path key={i} d={d} fill="none" stroke={color} strokeWidth="20" strokeDasharray="38 30"/>)
      :<path key={i} d={d} fill={lit.includes(i)||hide==='body'?color:'#3a2440'} stroke={bare?'#fff':'none'} strokeWidth={bare?46:0} paintOrder="stroke"/>)}</g>}
  </At>
}
/** 小鎮的街：第一本、第五本共用。night 夜晚；lit 0～1 窗戶和街燈亮幾成（火被偷走就是 0） */
export function Street({t,night=true,lit=1,pan=0}:{t:number;night?:boolean;lit?:number;pan?:number}){
  const wall=night?['#54407f','#3f4a8c','#6a3f78','#38477c']:['#ffb48f','#ffe08a','#9fdcc4','#c6b4f2'],roof=night?['#2d2355','#252b5c','#412350','#20294f']:['#d9644a','#d98a35','#3f9a80','#7b62bd']
  return <>
    <rect width="800" height="450" fill={night?'#241a52':'#8fdcff'}/><path d="M0 170H800V340H0Z" fill={night?'#6b3f86':'#d6f5ff'} opacity=".55"/>
    {night?<>{seq(34).map(i=><circle key={i} cx={i*191%800} cy={i*67%180} r={1.6+i%3*.9} fill="#fff6cf" opacity={.65+.3*sin(t*1.6+i)}/>)}
      <circle cx="676" cy="76" r="46" fill="#fff3b8"/><circle cx="694" cy="66" r="38" fill="#241a52" opacity=".22"/></>
      :[120,470,700].map((x,i)=><path key={i} d="M-70 0Q-70 -30 -38 -26Q-24 -62 22 -40Q66 -44 68 0Z" transform={`translate(${x+18*sin(t*.4+i)} ${70+i*26})`} fill="#fff" opacity=".9"/>)}
    <g transform={`translate(${pan} 0)`}>{seq(9).map(i=>{const x=-190+i*132,h=128+i*47%74,c=i%4
      return <g key={i} stroke={night?'#1d1640':'#5a3d52'} strokeWidth="5" strokeLinejoin="round">
        <rect x={x} y={352-h} width="118" height={h} fill={wall[c]}/><path d={`M${x-12} ${354-h}L${x+59} ${304-h}L${x+130} ${354-h}Z`} fill={roof[c]}/>
        {seq(4).map(j=><rect key={j} x={x+17+j%2*50} y={372-h+(j>>1)*50} width="34" height="34" rx="5" fill={night?`rgb(${mix(38,255,lit)},${mix(32,214,lit)},${mix(74,106,lit)})`:'#dff7ff'}/>)}
      </g>})}</g>
    <path d="M0 348H800V450H0Z" fill={night?'#3d3266':'#e9c79a'}/><path d="M0 348H800V360H0Z" fill={night?'#574789':'#fff0d2'}/>
    {seq(9).map(i=><path key={i} d={`M${((i*100+pan)%900+900)%900-50} 408h46`} stroke={night?'#6a5aa3':'#cfa873'} strokeWidth="7" strokeLinecap="round"/>)}
  </>
}
export {Flame,timing}
