import {useId, type ComponentType, type ReactNode} from 'react'
import {flameJet,swipe} from '../../anim/shape'

export const ink='#442544'
export const {sin,cos,PI,abs}=Math
export const sides=[-1,1]
export const seq=(n:number)=>Array.from({length:n},(_,i)=>i)
export function timing(t:number){
  const k=(at:number,d=1)=>Math.max(0,Math.min(1,(t-at)/d))
  const ease=(a:number,d=1)=>{const f=k(a,d);return f*f*(3-2*f)}
  // 頭尾要剛好是 0：sin(PI) 是 1e-16，拿 >0 判斷要不要畫的特效會一直留在畫面上
  const arc=(a:number,d=1)=>{const u=k(a,d);return u>0&&u<1?sin(PI*u):0}
  const span=(a:number,b:number,d=.35)=>ease(a,d)-ease(b,d)
  return {k,ease,arc,span}
}
/** power 0～1：他把部件推回去的力氣（story/power.ts），推部件的書拿它放大招式；其他書不用理 */
export type Shot={page:string;c:string;t:number;pulse:number;hits:number;power?:number}

/** 舞台上的一點（800×450） */
export type Point = [number, number]

/**
 * 一本關節動畫故事。寫在那本的檔裡、匯出成 reels，load.ts 照檔名找到它（一個檔放兩本的要在那裡登記）。
 * 大部分的書只畫戲（Scene），點畫面的反應、運鏡和部件卡由 StoryReel 統一處理；
 * 《月餅》比 StoryReel 早做，部件卡和點畫面的反應都不一樣，所以自備播放器（Player）。
 */
export type Reel = { id: string } & ({
  /** 每一頁、每個選字的戲 */
  Scene: ComponentType<Shot>
  /** 主角的名字：點畫面的按鈕叫「點點○○」 */
  hero: string
  /** 連點第三下的音效（第一、二下大家都是 boing、clink） */
  thirdTap: () => void
  /**
   * 部件飛去的落點：整張字框的中心（部件偏在原字的哪一側，字框就往反方向偏，部件才剛好蓋在東西上）。
   * 拆成幾塊就給幾個點。沒寫的字照 StoryReel 的共用規則。
   */
  spots?: Record<string, Point | Point[]>
  /** 這本自己的拆法：每塊是一串筆畫序號（照 public/strokes 的筆順）。沒寫的照 StoryReel 共用的拆法 */
  pieces?: Record<string, number[][] | 'whole'>
  /** 推部件的書：部件是他親手推回去的（PushPart.tsx），戲從招式打中開始，不再飛一次部件卡 */
  push?: boolean
  /** 主角吃掉道具或跑離落點：部件碰到以後不多停，提早飛回字裡 */
  quickReturn?: boolean
} | {
  Player: ComponentType<{ beat: string; time: number; duration: number }>
})
export function At({x,y,s=1,r=0,w=1,h=1,children}:{x:number;y:number;s?:number;r?:number;w?:number;h?:number;children:ReactNode}){
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s*w} ${s*h})`}>{children}</g>
}
export function Art({name,x,y,size,r=0,flip=false}:{name:string;x:number;y:number;size:number;r?:number;flip?:boolean}){
  // 主角「id/姿勢」、道具「prop:名字」、其餘是 emoji
  const href=name.startsWith('prop:')?'/props/'+name.slice(5)+'.png':name.includes('/')?'/hero/'+name+'.png':'/emoji3d/'+name.codePointAt(0)!.toString(16)+'.png'
  return <At x={x} y={y} r={r} w={flip?-1:1}>
    <image href={href} x={-size/2} y={-size/2} width={size} height={size}/>
  </At>
}
export function Icon({x,y,s,r=0,children}:{x:number;y:number;s:number;r?:number;children:string}){
  return <At x={x} y={y} r={r}><text textAnchor="middle" y={s*.33} fontSize={s}>{children}</text></At>
}
/** 夜裡看得清楚的睡覺記號：三個由小到大往上飄的 Z（emoji 的 💤 是深藍色，在夜空上看不見） */
export function Zzz({x,y,s,t}:{x:number;y:number;s:number;t:number}){
  return <At x={x} y={y} s={s}>{seq(3).map(i=><text key={i} x={-26*i} y={-30*i+6*sin(3*t+i)} fontSize={26+11*i} fontWeight="900" fill="#fff6c9" stroke={ink} strokeWidth="6" paintOrder="stroke">Z</text>)}</At>
}
/** 噴火：一整片往外越噴越寬的火（跟其他故事同一種畫法）。reach 0→1 是噴多遠；不要用一串 🔥 排成一排 */
export function Flame({x,y,to,width,reach,t}:{x:number;y:number;to:Point;width:number;reach:number;t:number}){
  const s=5,fx=flameJet(-9,99,{x:x/s,y:y/s},{x:(x+(to[0]-x)*reach)/s,y:(y+(to[1]-y)*reach)/s},width*reach/s)
  if(reach<.05||!fx.draw)return null
  return <g transform={`scale(${s})`}>{fx.draw(t,()=>({x:0,y:0})).map((p,i)=><path key={i} d={p.d} fill={p.fill??'none'} stroke={p.stroke} strokeWidth={p.sw} strokeLinejoin="round" opacity={p.o}/>)}</g>
}
/** 打噴嚏、一口氣吹出去：幾股頭尖尾尖、會彎的風，夾著水珠。k 0→1 是吹出去多遠（不要畫成一根根白棍子） */
export function Gust({x,y,k,reach=260,spread=110,drops=10}:{x:number;y:number;k:number;reach?:number;spread?:number;drops?:number}){
  if(k<=0||k>=1)return null
  const at=(u:number,lane:number)=>({x:x-reach*u,y:y+lane*spread*u**.8+14*sin(u*7+lane*4)})
  return <g opacity={Math.min(1,(1-k)*2.5)}>
    {seq(5).map(i=>{const lane=(i-2)/2,head=Math.min(1,k*1.9+i%2*.12),tail=Math.max(0,head-.62)
      return <path key={i} d={swipe(seq(13).map(j=>at(tail+(head-tail)*j/12,lane)),i%2?15:22,true)} fill="#fff" stroke="#cfe9f7" strokeWidth="2" strokeLinejoin="round"/>})}
    {seq(drops).map(i=>{const p=at(Math.min(1.25,k*(.8+i%4*.17)),(i*7%11-5)/4.4);return <circle key={'d'+i} cx={p.x} cy={p.y} r={5+i%3*3} fill="#9fdcff" stroke="#5fb6e6" strokeWidth="2"/>})}
  </g>
}
export function Pop({x,y,k,color='#ffe64a'}:{x:number;y:number;k:number;color?:string}){
  if(k<=0||k>=1)return null
  return <At x={x} y={y} r={k*34}>{seq(12).map(i=><At key={i} x={0} y={0} r={30*i}>
    <path d={`M0 ${45+105*k}v${(1-k)*48}`} stroke={i%2?'white':color} strokeWidth={12*(1-k)} strokeLinecap="round"/>
  </At>)}</At>
}
export function World({night,t,water,hideSun=false}:{night:boolean;t:number;water:boolean;hideSun?:boolean}){
  const id=useId()
  return <>
    <defs><linearGradient id={id} x2="0" y2="1">
      <stop stopColor={night?'#251350':'#62ccf9'}/><stop offset="1" stopColor={night?'#ea89b4':'#fffbc0'}/>
    </linearGradient></defs>
    <rect width="800" height="450" fill={`url(#${id})`}/>
    {!hideSun&&<circle cx="699" cy="81" r="49" fill="#fff1a2" stroke="#fffbe455" strokeWidth="19"/>}
    {night?seq(43).map(i=><circle key={i} cx={i*183%800} cy={i*101%255} r={2+1.7*sin(i+t*3)} fill="#fffbd4"/>)
      :[65,420,714].map((x,i)=><At key={i} x={x+33*sin(t*.42+i)} y={64+i*33} s={.82}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#fff9"/></At>)}
    {[0,1].map(i=><At key={i} x={i*15*sin(t*.45)} y={60*i}><path d="M-50 299Q90 119 254 231T580 217T870 224V450H-50Z" fill={(night?['#6e4b94','#423477']:['#76bcb7','#5dba88'])[i]}/></At>)}
    <path d="M0 331Q190 287 410 327T800 307V450H0Z" fill={water?night?'#3055a2':'#3cbad5':night?'#5b9c78':'#a4df6a'}/>
    {water?seq(19).map(i=><path key={i} d={`M${i*117%812-32+sin(t*2+i)*19} ${350+i*43%93}q15 5 54 0`} stroke="#ffffff77" strokeWidth="4" fill="none"/>)
      :seq(17).map(i=><Icon key={i} x={i*143%799} y={384+i*29%64} s={20+i%4*5} r={sin(t+i)*13}>{i%3?'🌱':'🌼'}</Icon>)}
    {sides.map(s=><At key={s} x={400+s*388} y={466} w={s}>
      {seq(5).map(i=><ellipse key={i} cy={-69} rx="21" ry={90-i*7} fill={(night?['#134867','#177077']:['#3b9169','#238568'])[i%2]} transform={`rotate(${-19*i+4*sin(t+i)})`}/>)}
    </At>)}
  </>
}
