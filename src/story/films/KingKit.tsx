import {createContext,useContext,useId,type ComponentType,type ReactNode} from 'react'
import {At,PI,Pop,abs,cos,ink,seq,sides,sin,timing,type Point,type Reel,type Shot} from './ReelKit'
import {Crew,GROUND as G,Glow,Tile,clamp,mix} from './CrewKit'
import {swipe} from '../../anim/shape'
import {Cover,Img} from '../../anim/Tinted'
import {useGlyph} from './WriteFriend'

// 大魔王系列五本共用的零件：會被點到跳起來的角色、鏡頭、名字登場、選字飛出去、變身的煙、臭氣、各種場景。
// 招式、換姿勢、照時間表走（Crew、track、poses、Impact…）用 CrewKit 的，這裡只放魔王系列自己的。

// ── 小工具 ──
const Tap=createContext({pulse:0,hits:0})
export const still=(pose:string)=>({pose,since:9})
/** 輪流換姿勢：每 each 秒換下一個 */
export const cycle=(t:number,each:number,list:string[])=>({pose:list[Math.floor(Math.max(0,t)/each)%list.length],since:Math.max(0,t)%each})
export const lerp=(a:Point,b:Point,u:number):Point=>[mix(a[0],b[0],u),mix(a[1],b[1],u)]
/** 走路、跑步的一上一下 */
export const step=(t:number,by=14,speed=13)=>by*abs(sin(t*speed))
/** 落地後一下比一下低的彈跳 */
export const bounce=(u:number,high:number,speed=6.5,die=2.1)=>u<=0?0:high*abs(sin(u*speed))*Math.exp(-u*die)
/** 往上拋再掉下來：u 0～1，兩頭在 0、中間最高 high */
export const toss=(u:number,high:number)=>u<=0||u>=1?0:4*high*u*(1-u)
/** 繞著肚子翻跟斗（Crew 是繞腳底轉，直接轉會栽進地裡）：給 deg，算出腳底要放哪裡 */
export const roll=(x:number,hop:number,size:number,deg:number)=>{const a=deg*PI/180,R=.43*size;return {x:x-R*sin(a),hop:hop+R*(1-cos(a)),r:deg}}
/** 角色圖上的一點（0～1）在舞台的哪裡 */
export const on=(x:number,y:number,size:number,nx:number,ny:number,right=false):Point=>[x+(right?-1:1)*(nx-.5)*size,y+(ny-.953)*size]

/** 變黑（被燒焦、影子）、臭到發綠：裡面的角色圖、道具圖上面蓋一張單色剪影。tint 是線性的紅綠藍（0～1），k 0～1 */
export function Dark({k=1,tint=[.05,.04,.08],children}:{k?:number;tint?:[number,number,number];children:ReactNode}){
  const out=(v:number)=>v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055,to=tint.map(out)
  // 蓋多濃：讓白色的地方變成跟原本算的一樣深
  const thick=tint.reduce((sum,v,i)=>sum+(1-out(1-k+k*v))/(1-to[i])/3,0)
  return <Cover.Provider value={k>0?{ink:`paint(${to.map(v=>Math.round(v*255)).join(' ')})`,k:Math.min(1,thick)}:null}>{children}</Cover.Provider>
}

type CrewProps=Parameters<typeof Crew>[0]
/** 角色：點一下畫面，在場的都會跳一下。flip＝正在翻跟斗、轉到幾度；o 是淡入淡出 */
export function C({flip,o=1,...q}:CrewProps&{flip?:number;o?:number}){
  const {pulse,hits}=useContext(Tap),S=q.size??290,p=flip===undefined?q:{...q,...roll(q.x,q.hop??0,S,flip)}
  if(o<=0)return null
  const body=<Crew {...p} hop={(p.hop??0)+30*pulse} r={(p.r??0)+(hits%2?7:-7)*pulse}/>
  return o<1?<g opacity={o}>{body}</g>:body
}
const href=(name:string)=>name.startsWith('prop:')?'/props/'+name.slice(5)+'.png':name.includes('/')?'/hero/'+name+'.png':'/emoji3d/'+[...name.replace(/\ufe0f/g,'')].map(x=>x.codePointAt(0)!.toString(16)).join('-')+'.png'
/** 一張圖，(x,y) 是中心。w、h 是壓扁拉長（1 是原樣） */
export function Pic({name,x,y,size,r=0,flip=false,w=1,h=1,o=1}:{name:string;x:number;y:number;size:number;r?:number;flip?:boolean;w?:number;h?:number;o?:number}){
  if(size<=0||o<=0)return null
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${(flip?-1:1)*w} ${h})`} opacity={o<1?o:undefined}><Img href={href(name)} x={-size/2} y={-size/2} size={size}/></g>
}
/** 站在地上的道具或配角：(x,y) 是腳底，會呼吸、會被點到跳起來。foot 是圖的中心到腳底佔幾成 */
export function Stand({name,x,y=G,size,t,r=0,flip=false,hop=0,squash=0,shadow=true,foot=.46}:{
  name:string;x:number;y?:number;size:number;t:number;r?:number;flip?:boolean;hop?:number;squash?:number;shadow?:boolean;foot?:number}){
  const {pulse}=useContext(Tap),up=hop+24*pulse,v=.014*sin(t*4.4+x)-squash
  return <>{shadow&&<ellipse cx={x} cy={y+3} rx={size*.33*(1-Math.min(.6,up/420))} ry={size*.045} fill="#1d183844"/>}
    <g transform={`translate(${x} ${y-up}) rotate(${r}) scale(${(flip?-1:1)*(1-v)} ${1+v})`}><Img href={href(name)} x={-size/2} y={-(.5+foot)*size} size={size}/></g></>
}

/** 鏡頭：z 倍、看著 (x,y)。會自己夾住，不會照到場景外面；q 給 shake() 的結果 */
export function View({z=1,x=400,y=225,q,children}:{z?:number;x?:number;y?:number;q?:string;children:ReactNode}){
  const cx=Math.max(400/z,Math.min(800-400/z,x)),cy=Math.max(225/z,Math.min(450-225/z,y))
  return <g transform={q}><g transform={`translate(400 225) scale(${z}) translate(${-cx} ${-cy})`}>{children}</g></g>
}
/** 圓形換場：k 1 全開、0 全關 */
export function Iris({x=400,y=225,k,color='#1c1236'}:{x?:number;y?:number;k:number;color?:string}){
  if(k>=1)return null
  const r=Math.max(.01,620*k)
  return <path fillRule="evenodd" fill={color} d={`M-200 -200H1000V650H-200ZM${x+r} ${y}A${r} ${r} 0 1 0 ${x-r} ${y}A${r} ${r} 0 1 0 ${x+r} ${y}Z`}/>
}

// ── 特效 ──
/** 變身、落地的一團煙：k 0→1 往外滾開 */
export function Puff({x,y,k,s=1,color='#fff8e6',edge='#dcc9a8'}:{x:number;y:number;k:number;s?:number;color?:string;edge?:string}){
  if(k<=0||k>=1)return null
  const go=Math.sqrt(k)
  return <g fill={color} stroke={edge} strokeWidth="4" opacity={Math.min(1,(1-k)*2.2)}>{seq(14).map(i=>{const a=i*PI*2/14,d=(74+i%3*36)*go*s
    return <circle key={i} cx={x+cos(a)*d*1.25} cy={y+sin(a)*d*.9} r={(27+i%4*10)*s*(1.12-k*.6)}/>})}<circle cx={x} cy={y} r={52*s*(1-k)} stroke="none"/></g>
}
/** 碎石、碎片：往外噴再掉下來 */
export function Shards({x,y,k,n=12,reach=190,color='#8d94ab',size=16}:{x:number;y:number;k:number;n?:number;reach?:number;color?:string;size?:number}){
  if(k<=0||k>=1)return null
  return <g fill={color} stroke={ink} strokeWidth="4" strokeLinejoin="round">{seq(n).map(i=>{const a=-PI*(.06+.88*((i*.618)%1)),d=reach*(.45+.6*((i*.37)%1)),s=size*(.6+i%3*.35)*(1-k*.3)
    return <path key={i} transform={`translate(${x+cos(a)*d*k} ${y+sin(a)*d*k*1.1+300*k*k}) rotate(${i*50+k*420})`} d={`M${-s} ${-s*.3}L${-s*.2} ${-s}L${s} ${-s*.4}L${s*.6} ${s*.8}L${-s*.5} ${s*.7}Z`}/>})}</g>
}
const STAR='M0 -17L5 -5L17 0L5 5L0 17L-5 5L-17 0L-5 -5Z'
/** 頭上轉圈圈的星星 */
export const Dizzy=({x,y,t,r=62,k=1}:{x:number;y:number;t:number;r?:number;k?:number})=>k<=0?null:<g>{seq(4).map(i=><At key={i} x={x+r*cos(t*5+i*PI/2)} y={y+r*.3*sin(t*5+i*PI/2)} s={k*(.8+.25*sin(t*5+i*PI/2))} r={t*110}><path d={STAR} fill="#ffd84a" stroke={ink} strokeWidth="3" strokeLinejoin="round"/></At>)}</g>
/** 亮晶晶 */
export const Spark=({x,y,t,k=1,n=6,r=90,color='#fff'}:{x:number;y:number;t:number;k?:number;n?:number;r?:number;color?:string})=>k<=0?null:<g>{seq(n).map(i=>{const u=(t*.9+i*.37)%1
  return <At key={i} x={x+r*cos(i*2.4)*(.6+i%3*.25)} y={y+r*.8*sin(i*2.4)*(.6+i%2*.35)} s={k*1.3*sin(PI*u)} r={u*60}><path d={STAR} fill={color} stroke="#ffcf4a" strokeWidth="2.5" strokeLinejoin="round"/></At>})}</g>
export const Heart=({x,y,s,r=0,color='#ff6b86'}:{x:number;y:number;s:number;r?:number;color?:string})=>s<=0?null:<At x={x} y={y} s={s} r={r}><path d="M0 26C-52 -8 -34 -46 -12 -36C-4 -33 0 -26 0 -20C0 -26 4 -33 12 -36C34 -46 52 -8 0 26Z" fill={color} stroke={ink} strokeWidth="5" strokeLinejoin="round"/></At>
/** 一直往上飄的愛心 */
export const Hearts=({x,y,t,k=1,n=5,w=120}:{x:number;y:number;t:number;k?:number;n?:number;w?:number})=>k<=0?null:<>{seq(n).map(i=>{const u=(t*.55+i/n)%1;return <Heart key={i} x={x+(i-(n-1)/2)*w/n+10*sin(t*3+i)} y={y-120*u} s={k*.75*sin(PI*u)} r={14*sin(t*4+i)}/>})}</>
/** 熱氣：一條一條彎彎往上 */
export function Steam({x,y,t,n=3,s=1,o=1,color='#fff'}:{x:number;y:number;t:number;n?:number;s?:number;o?:number;color?:string}){
  if(o<=0)return null
  return <g fill={color} opacity={o}>{seq(n).map(i=>{const u=(t*.55+i/n)%1,cx=x+(i-(n-1)/2)*34*s
    return <path key={i} opacity={.85*sin(PI*u)} d={swipe(seq(9).map(j=>({x:cx+10*s*sin(j*.9+t*3+i),y:y-(70*u+j*9)*s})),13*s,true)}/>})}</g>
}
/** 吸氣：一條條風從旁邊收進嘴裡。dir 1＝從右邊吸進來 */
export function Suck({x,y,t,k,reach=560,dir=1,spread=190}:{x:number;y:number;t:number;k:number;reach?:number;dir?:number;spread?:number}){
  if(k<=0)return null
  const at=(u:number,lane:number)=>({x:x+dir*reach*(1-u),y:y+lane*spread*(1-u)**1.5+12*sin(u*8+lane*5)})
  return <g fill="#fff" stroke="#9fc6e4" strokeWidth="2" opacity={Math.min(1,k*1.2)}>{seq(16).map(i=>{const lane=((i*.618)%1)*2-1,u=(t*1.5+i*.37)%1,len=.2
    return <path key={i} opacity={sin(PI*u)} d={swipe(seq(7).map(j=>at(Math.max(0,u-len*(1-j/6)),lane)),11+i%3*5,true)}/>})}</g>
}
/** 臭氣：黃綠色、扭來扭去往上冒 */
export function Stink({x,y,t,k=1,n=5,w=200,h=130,s=1}:{x:number;y:number;t:number;k?:number;n?:number;w?:number;h?:number;s?:number}){
  if(k<=0)return null
  return <g opacity={.9*k}>{seq(n).map(i=>{const u=(t*.42+i*.31)%1,cx=x+((i+.5)/n-.5)*w,y0=y-h*u*.8
    return <path key={i} opacity={sin(PI*u)} d={swipe(seq(13).map(j=>({x:cx+15*s*sin(j*.75+t*4+i*2),y:y0-j*h*.055})),17*s,true)} fill={i%2?'#b9c934':'#d6e05a'} stroke="#6f7d1c" strokeWidth="2.5" strokeLinejoin="round"/>})}</g>
}
/** 臭到飛來的蒼蠅 */
export const Flies=({x,y,t,n=3,r=90,s=30}:{x:number;y:number;t:number;n?:number;r?:number;s?:number})=><>{seq(n).map(i=><Pic key={i} name="prop:fly" x={x+r*cos(t*(2.6+i*.5)+i*2.1)} y={y+r*.55*sin(t*(3.4+i*.4)+i*1.3)} size={s} flip={sin(t*(2.6+i*.5)+i*2.1)>0} r={16*sin(t*9+i)}/>)}</>
/** 一整片往外噴的臭氣（或別的顏色的氣）：k 0→1 是噴多遠，會一直滾 */
export function Fog({from,to,k,t,w=90,colors=['#c9d64a','#a9b92f','#e3eb86'],o=1}:{from:Point;to:Point;k:number;t:number;w?:number;colors?:string[];o?:number}){
  if(k<=.02||o<=0)return null
  const dx=to[0]-from[0],dy=to[1]-from[1],len=Math.hypot(dx,dy)||1
  return <g opacity={o}>{seq(26).map(i=>{const u=((i*.618+t*.55)%1)*k,side=(((i*.37)%1)*2-1)*w*(.25+u),r=w*(.2+.5*u)*(.7+i%3*.2)
    return <circle key={i} cx={from[0]+dx*u-dy/len*side} cy={from[1]+dy*u+dx/len*side} r={r} fill={colors[i%colors.length]} opacity={.62*Math.min(1,(k-u)*5+.25)}/>})}</g>
}
/** 閃電：一條折來折去的線，k 0→1 劈下來，之後慢慢淡掉（不閃整片） */
export function Bolt({from,to,k,w=16,color='#ffe64a',seed=1}:{from:Point;to:Point;k:number;w?:number;color?:string;seed?:number}){
  if(k<=0||k>=1)return null
  const n=7,u=Math.min(1,k*5),pts=seq(n+1).map(i=>{const v=Math.min(u,i/n),z=i===0||i===n?0:(i%2?1:-1)*(16+((i*seed*7)%5)*7);return [mix(from[0],to[0],v)+z*Math.min(1,u*2),mix(from[1],to[1],v)] as Point})
  const d=pts.map((p,i)=>`${i?'L':'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('')
  return <g fill="none" strokeLinejoin="round" strokeLinecap="round" opacity={Math.min(1,(1-k)*2.4)}><path d={d} stroke={ink} strokeWidth={w+9}/><path d={d} stroke={color} strokeWidth={w}/><path d={d} stroke="#fff" strokeWidth={w*.4}/></g>
}
export const Rain=({t,k,n=46,slant=60}:{t:number;k:number;n?:number;slant?:number})=>k<=0?null:<g stroke="#bfe9ff" strokeWidth="5" strokeLinecap="round" opacity={.85*k}>{seq(n).map(i=>{const u=(t*1.7+i*.618)%1,x=(i*137)%960-40
  return <path key={i} d={`M${x-slant*u} ${-60+560*u}l-6 34`}/>})}</g>
/** 泡泡：一直往上冒 */
export const Bubbles=({x,y,t,k=1,n=12,w=220,h=220,s=1}:{x:number;y:number;t:number;k?:number;n?:number;w?:number;h?:number;s?:number})=>k<=0?null:<g>{seq(n).map(i=>{const u=(t*.32+i*.29)%1,r=(8+i%4*7)*s*k*Math.min(1,u*6)*(u>.94?1.5:1)
  return <g key={i} opacity={u>.94?.4:.95} transform={`translate(${x+(((i*.618)%1)-.5)*w+14*sin(t*2+i)} ${y-h*u})`}><circle r={r} fill="#dff6ff" fillOpacity=".55" stroke="#7fc4e8" strokeWidth="3"/><circle cx={-r*.35} cy={-r*.35} r={r*.22} fill="#fff"/></g>})}</g>
/** 背後慢慢轉的光芒：大魔王登場、合體時墊在後面 */
export const Rays=({x,y,t,k=1,R=620,color='#fff',o=.2,n=12}:{x:number;y:number;t:number;k?:number;R?:number;color?:string;o?:number;n?:number})=>k<=0?null:<g fill={color} opacity={o*k} transform={`translate(${x} ${y}) rotate(${t*9})`}>{seq(n).map(i=><path key={i} d={`M0 0L${R*cos(i*2*PI/n)} ${R*sin(i*2*PI/n)}L${R*cos((i+.5)*2*PI/n)} ${R*sin((i+.5)*2*PI/n)}Z`}/>)}</g>
export const Confetti=({t,k=1,n=36}:{t:number;k?:number;n?:number})=>k<=0?null:<g opacity={k}>{seq(n).map(i=>{const u=(t*.3+i*.618)%1
  return <rect key={i} x="-7" y="-4" width="14" height="9" rx="2" fill={['#ff6b6b','#ffd84a','#4fc3f7','#7ed957','#c08bff'][i%5]} transform={`translate(${(i*97)%840-20+24*sin(t*2+i)} ${-20+500*u}) rotate(${t*160+i*40}) scale(1 ${cos(t*6+i)})`}/>})}</g>
/** 肚子裡的東西頂出來的一包：畫在角色後面，只露出身體外面那一半 */
export const Bulge=({x,y,r,color='#d3182f'}:{x:number;y:number;r:number;color?:string})=>r<=0?null:<circle cx={x} cy={y} r={r} fill={color} stroke="#2b0a18" strokeWidth="6"/>

/** 肚子裡有東西在動，畫在角色前面：紅毛頂起來一包，車燈從裡面透出來，照得到車子的影子。turn 是車子轉到幾度 */
export function Lump({x,y,r,turn=0}:{x:number;y:number;r:number;turn?:number}){
  const id=useId()
  if(r<=0)return null
  return <g transform={`translate(${x} ${y}) scale(${r/50})`}><defs><radialGradient id={id} cx=".5" cy=".45" r=".55"><stop stopColor="#fff3a0"/><stop offset=".45" stopColor="#ffb23e"/><stop offset=".8" stopColor="#e8283a"/><stop offset="1" stopColor="#cf172f"/></radialGradient></defs>
    <circle r="50" fill={`url(#${id})`} stroke="#7d0a1c" strokeWidth="5"/><g transform={`rotate(${turn})`} fill="#7a1420"><path d="M-27 10V-3Q-27 -8 -19 -9L-10 -10L-3 -21H12L19 -10Q27 -9 27 -2V10Z"/><circle cx="-14" cy="11" r="7"/><circle cx="14" cy="11" r="7"/></g><path d="M-34 -22Q-20 -40 2 -40" stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity=".7"/>
    <g stroke="#7d0a1c" strokeWidth="4" strokeLinecap="round" fill="none">{seq(7).map(i=>{const a=PI*(.12+i*.127);return <path key={i} d={`M${52*cos(a)-5} ${52*sin(a)-6}l5 11l6 -10`}/>})}</g></g>
}

/** 被燒得黑黑的，只剩眼睛一眨一眨。k 1 全黑；grin 露出一排白牙 */
const EYES:Record<string,number[]>={stinkking:[.45,.36,.53,.37,.49,.455,.032],yang:[.37,.345,.535,.35,.455,.475,.05],eric:[.37,.34,.505,.36,.44,.475,.046],bunny:[.365,.36,.485,.365,.44,.49,.044]}
export function Soot({who,x,y=G,size,right=false,t,k,hop=0,grin=0,act=still('surprised')}:{who:string;x:number;y?:number;size:number;right?:boolean;t:number;k:number;hop?:number;grin?:number;act?:{pose:string;since:number}}){
  const q=EYES[who],shut=sin(t*1.9+x)>.86,m=on(x,y-hop,size,q[4],q[5],right),look=3*sin(t*1.7+x*.3)
  return <><Dark k={.95*k}><C who={who} act={act} x={x} y={y} size={size} right={right} t={t} hop={hop}/></Dark>
    {k>.6&&act.pose==='surprised'&&<g>{[0,2].map(i=>{const p=on(x,y-hop,size,q[i],q[i+1],right),r=q[6]*size
      return <g key={i}><ellipse cx={p[0]} cy={p[1]} rx={r} ry={shut?r*.12:r*1.12} fill="#fff"/>{!shut&&<circle cx={p[0]+look} cy={p[1]} r={r*.42} fill="#1a1428"/>}</g>})}
      {grin>0&&<g transform={`translate(${m[0]} ${m[1]}) scale(${size/300*grin})`}><path d="M-40 -14Q0 2 40 -14Q34 24 0 26Q-34 24 -40 -14Z" fill="#fff"/><path d="M-24 -9V19M-8 -5V25M8 -5V25M24 -9V19" stroke="#1a1428" strokeWidth="3"/></g>}</g>}</>
}

// ── 字 ──
/** 大魔王登場：名字一個字一個字砸下來。at 是第一個字落下的時間，gone 之後收掉（給 eat 就被吸進那裡，faint 就臭昏了一個個掉下來） */
export function NameSlam({text,t,at,gone=99,x=400,y=84,size=104,each=.17,color='#e0263c',eat,faint}:{text:string;t:number;at:number;gone?:number;x?:number;y?:number;size?:number;each?:number;color?:string;eat?:Point;faint?:boolean}){
  const {k,ease:e}=timing(t),out=e(gone,.3),list=[...text],gap=size*1.1
  if(t<at||(eat||faint?t>gone+1.4+list.length*.16:out>=1))return null
  // eat：不是飛走，是一個字一個字被他自己吸進嘴裡
  if(eat&&t>=gone)return <g>{list.map((c,i)=>{const u=k(gone+i*.16,.3)**1.6,px=x+(i-(list.length-1)/2)*gap
    return u<1&&<Tile key={i} char={c} x={mix(px,eat[0],u)} y={mix(y,eat[1],u)-40*sin(PI*u)} size={size*(1-.72*u)} r={(i%2?4:-4)-420*u} color={color}/>})}</g>
  if(faint&&t>=gone)return <g>{list.map((c,i)=>{const u=k(gone+i*.14,.5)**2,px=x+(i-(list.length-1)/2)*gap,off=k(gone+i*.14+.75,.25)
    const q={x:px+(i%2?16:-16)*u,y:mix(y,G-size*.36,u)-bounce(t-gone-i*.14-.5,24),r:(i%2?4:-4)+(i%2?86:-86)*u},S=size*(1-off)
    return off<1&&<g key={i}><Tile char={c} {...q} size={S} color={color}/><At {...q}><rect x={-S/2} y={-S/2} width={S} height={S} rx={S*.17} fill="#a0b359" opacity={.4*k(gone-.3,.4)}/></At><Puff x={px} y={G-size*.3} k={off} s={.5}/></g>})}</g>
  return <g>{list.map((c,i)=>{const s0=at+i*each,u=k(s0,.14),px=x+(i-(list.length-1)/2)*gap
    return u>0&&<g key={i}><Tile char={c} x={px} y={y-out*220+3*sin(t*3+i)} size={size*(u<1?mix(2.2,1,u):1+.14*sin(PI*k(s0+.14,.22)))} r={(i%2?4:-4)+(u<1?0:2*sin(t*2.4+i))} hot={[]} color={color}/>
      <Pop x={px} y={y} k={k(s0+.12,.32)} color="#ffb02e"/></g>})}</g>
}
/**
 * 選字的頁開頭：他剛推好的字，從位子上飛進出招的人手裡，1 秒丟出去，1.5 秒打中後在那裡亮一下。
 * path 沒給就直直飛；eaten＝被吃掉了，打中以後不亮，直接縮進嘴裡。
 */
export const HIT=1.5
export function WordShot({c,t,slot=[400,110],hand,target,size=130,path,rise=60,eaten=false,big=1.2}:{c:string;t:number;slot?:Point;hand:Point;target:Point;size?:number;path?:(u:number)=>Point;rise?:number;eaten?:boolean;big?:number}){
  const {ease:e,k,arc:a}=timing(t),ink=useGlyph(c),hot=ink?.radStrokes?.length?'rad' as const:ink?.strokes.map((_,i)=>i)??[]
  if(t<.78){const u=e(.32,.46),p=lerp(slot,hand,u);return <><Glow x={p[0]} y={p[1]} r={size*1.05} t={t} k={1-u*.6}/><Tile char={c} x={p[0]} y={p[1]-50*sin(PI*u)} size={mix(size*(1+.16*a(0,.32)),size*.66,u)} r={-360*u} hot={hot}/></>}
  if(t<1)return <Tile char={c} x={hand[0]+4*sin(t*70)} y={hand[1]} size={size*.66} hot={hot}/>
  const at=path??((v:number)=>lerp(hand,target,v))
  if(t<HIT){const u=((t-1)/(HIT-1))**1.4
    return <>{[.16,.08].map(d=>{const p=at(Math.max(0,u-d));return <g key={d} opacity={.3}><Tile char={c} x={p[0]} y={p[1]} size={size*.8} r={-540*(u-d)} hot={hot} bare/></g>})}
      <Tile char={c} x={at(u)[0]} y={at(u)[1]} size={mix(size*.66,size*(eaten?.8:1.1),u)} r={-540*u} hot={hot} bare/></>}
  const v=t-HIT
  if(eaten)return v>.16?null:<Tile char={c} x={target[0]} y={target[1]} size={size*.8*(1-v/.16)} r={-90*v} hot={hot} bare/>
  if(v>1.15)return null
  const s=v<.16?mix(.8,1.35,v/.16):v<.3?mix(1.35,1.12,(v-.16)/.14):v<.82?1.12:1.12*(1-k(HIT+.82,.3))
  return s<.05?null:<Tile char={c} x={target[0]} y={mix(target[1]-rise,target[1],k(HIT+.82,.3))} size={size*big*s} r={6*sin(t*14)} hot={hot} bare/>
}

// ── 場景 ──
/** 一整片底色（上下漸層），比畫面大一圈，震動時不會露邊 */
export function Backdrop({stops}:{stops:string[]}){
  const id=useId()
  return <><defs><linearGradient id={id} x2="0" y2="1">{stops.map((c,i)=><stop key={i} offset={i/(stops.length-1)} stopColor={c}/>)}</linearGradient></defs><rect x="-120" y="-120" width="1040" height="690" fill={`url(#${id})`}/></>
}
/** 每 gap 一個、捲到哪裡都有的東西（山、草、樹）：draw 拿到畫面上的 x 和它是第幾個 */
export const repeat=(scroll:number,gap:number,draw:(x:number,i:number)=>ReactNode,pad=260)=>{
  const first=Math.floor((-pad-scroll)/gap),n=Math.ceil((800+2*pad)/gap)+1
  return seq(n).map(j=>{const i=first+j;return <g key={i}>{draw(i*gap+scroll,((i%60)+60)%60)}</g>})
}
export const Puffy=({x,y,s=1,color='#ffffffe6'}:{x:number;y:number;s?:number;color?:string})=><path transform={`translate(${x} ${y}) scale(${s})`} d="M-84 0Q-88 -34 -50 -30C-42 -78 32 -76 40 -32Q90 -42 90 0Z" fill={color}/>
/** 一座尖尖的雪山：(x,y) 是山腳中間 */
export const Peak=({x,y,w,h,color,snow='#fff',line=0,shade}:{x:number;y:number;w:number;h:number;color:string;snow?:string;line?:number;shade?:string})=><g transform={`translate(${x} ${y})`} strokeLinejoin="round">
  <path d={`M${-w/2} 0Q${-w*.3} ${-h*.36} ${-w*.13} ${-h*.86}Q0 ${-h*1.1} ${w*.12} ${-h*.84}Q${w*.27} ${-h*.42} ${w/2} 0Z`} fill={color} stroke={line?ink:'none'} strokeWidth={line}/>
  {shade&&<path d={`M${w*.02} ${-h*.98}Q${w*.1} ${-h*.92} ${w*.12} ${-h*.84}Q${w*.27} ${-h*.42} ${w*.49} ${-line/2}H${w*.08}Q${w*.16} ${-h*.4} ${w*.02} ${-h*.98}Z`} fill={shade}/>}
  <path d={`M${-w*.185} ${-h*.68}Q${-w*.16} ${-h*.78} ${-w*.13} ${-h*.86}Q0 ${-h*1.1} ${w*.12} ${-h*.84}Q${w*.15} ${-h*.76} ${w*.18} ${-h*.66}L${w*.1} ${-h*.72}L${w*.05} ${-h*.6}L${-w*.03} ${-h*.72}L${-w*.1} ${-h*.6}Z`} fill={snow} stroke={line?ink:'none'} strokeWidth={line*.7}/></g>

/** 第一本的山谷：白天、山路。scroll 往右捲多少（車子往左開），drop 鏡頭往上看時整片往下掉 */
export function Valley({t,scroll=0,drop=0,dusk=0}:{t:number;scroll?:number;drop?:number;dusk?:number}){
  const c=(a:string,b:string)=>dusk>.5?b:a
  return <>
    <Backdrop stops={dusk>.5?['#3a2a6b','#c65f8a','#ffcf8a']:['#36a9ea','#a7e4f7','#fff0bd']}/>
    {seq(4).map(i=><Puffy key={i} x={(((i*270+scroll*.05+t*7)%1100)+1100)%1100-140} y={66+i%2*52+drop*.25} s={.8+i%3*.22} color={c('#ffffffe0','#ffd9c4b0')}/>)}
    <g transform={`translate(0 ${drop*.4})`}>{repeat(scroll*.1,330,(x,i)=><Peak x={x} y={344} w={430} h={190+i%3*48} color={c('#86a9dc','#5a4a9a')} shade={c('#6f93cc','#4a3b86')} snow={c('#ffffff','#ffd9e6')}/>)}</g>
    <g transform={`translate(0 ${drop*.65})`}>{repeat(scroll*.28,410,(x,i)=><path d={`M${x-290} 360Q${x-60} ${190+i%3*22} ${x+70} ${250-i%2*20}T${x+330} 360Z`} fill={i%2?c('#62b98f','#6a4a96'):c('#4fa988','#5b3f8a')}/>)}</g>
    <g transform={`translate(0 ${drop})`}>
      <path d="M-120 330Q200 312 420 326T920 322V620H-120Z" fill={c('#8fd268','#7a5a9e')}/>
      {repeat(scroll*.8,176,(x,i)=><g fill={i%2?c('#3f9d5f','#4b3578'):c('#57b56c','#553d85')}><circle cx={x} cy={334} r={18+i%4*6}/><circle cx={x+26} cy={340} r={14+i%3*5}/><circle cx={x-24} cy={341} r={13+i%2*6}/></g>)}
      <path d="M-120 356Q300 346 920 354V620H-120Z" fill={c('#f0d49c','#a97b94')}/><path d="M-120 356Q300 346 920 354" stroke={c('#c79f62','#7d5479')} strokeWidth="8" fill="none"/>
      {repeat(scroll,132,x=><path d={`M${x} 416h58`} stroke={c('#fff4d6','#c49ab0')} strokeWidth="10" strokeLinecap="round"/>)}
      {repeat(scroll,210,(x,i)=><path d={`M${x} 444q-8 -22 -14 -26M${x+4} 444q0 -26 4 -34M${x+8} 444q8 -20 16 -22`} stroke={i%2?c('#3f9d5f','#4b3578'):c('#57b56c','#553d85')} strokeWidth="6" strokeLinecap="round" fill="none"/>)}
    </g>
  </>
}

const PETAL=['#ff7eb0','#ffd24a','#ff9150','#b78bff','#ff6b6b']
/** 一朵有臉的花：k 0 站得好好的，1 整朵垂下來、昏過去 */
export function Bloom({x,y,h,k,t,i=0}:{x:number;y:number;h:number;k:number;t:number;i?:number}){
  const d=i%2?1:-1,sway=5*sin(t*1.7+i*1.3)*(1-k*.6),hx=x+d*h*.42*k+sway,hy=y-h*(1-.5*k),c=PETAL[i%5]
  return <g strokeLinecap="round"><path d={`M${x} ${y}Q${x+d*k*h*.06} ${y-h*(1.02+.12*k)} ${hx} ${hy}`} stroke="#3f9d4f" strokeWidth={h*.075} fill="none"/><path d={`M${x} ${y-h*.3}q${h*.2} ${-h*.2+h*.26*k} ${h*.34} ${-h*.02+h*.16*k}q${-h*.2} ${h*.12} ${-h*.34} ${h*.02}`} fill="#57b56c"/>
    <g transform={`translate(${hx} ${hy}) rotate(${d*148*k+4*sway}) scale(${h/100})`}>{seq(6).map(j=><circle key={j} cx={21*cos(j*PI/3)} cy={21*sin(j*PI/3)} r="15" fill={c} stroke="#7a3a55" strokeWidth="3"/>)}<circle r="17" fill="#fff0a8" stroke="#7a3a55" strokeWidth="3"/>
      {k<.5?<g fill={ink}><circle cx="-6" cy="-3" r="2.6"/><circle cx="6" cy="-3" r="2.6"/><path d="M-6 4Q0 11 6 4" stroke={ink} strokeWidth="2.6" fill="none"/></g>:<g stroke={ink} strokeWidth="2.6" fill="none"><path d="M-9 -6l6 6m0 -6l-6 6M3 -6l6 6m0 -6l-6 6M-6 9Q-3 5 0 9T6 9"/></g>}</g></g>
}
// 花多半種在魔王跟大家中間的空地，才不會被人擋住
const BLOOMS=[18,68,158,372,420,470,566,664,784]
/** 第二本的草地：droop(i) 第幾朵花垂下來多少、gas 空氣多臭、sun 太陽的臉（'' 是躲在雲後面）、cover 那朵雲蓋過來多少 */
export function Meadow({t,droop=0,gas=0,sun='sun-happy',cover=0,dusk=0,blooms=BLOOMS}:{t:number;droop?:number|((i:number)=>number);gas?:number;sun?:string;cover?:number;dusk?:number;blooms?:number[]}){
  const at=(i:number)=>typeof droop==='number'?droop:droop(i)
  return <><Backdrop stops={dusk>.5?['#4a3b8f','#e07a7a','#ffd592']:['#3fb1ee','#b4e8f8','#fff5cc']}/>
    {sun&&<Pic name={'prop:'+sun} x={690} y={78+130*Math.max(0,cover-.55)} size={128} r={5*sin(t*2)}/>}
    {seq(4).map(i=><Puffy key={i} x={(i*260+t*8)%1060-120} y={70+i%2*46} s={.7+i%3*.2}/>)}
    {cover>0&&<Puffy x={mix(980,692,Math.min(1,cover*1.6))} y={126} s={1.5} color="#e9efe0"/>}
    <path d="M-120 330Q60 210 250 292T560 268Q700 214 920 310V620H-120Z" fill="#9adf8f"/><path d="M-120 344Q140 262 380 326T920 300V620H-120Z" fill="#7ccd77"/>
    <path d="M-120 352Q300 336 920 350V620H-120Z" fill="#92d86a"/><path d="M-120 352Q300 336 920 350" stroke="#5fae4b" strokeWidth="7" fill="none"/>
    {seq(22).map(i=><path key={i} d={`M${i*41-20} ${402+i*37%44}q-5 -15 -10 -18M${i*41-16} ${402+i*37%44}q2 -17 5 -22M${i*41-12} ${402+i*37%44}q7 -12 12 -14`} stroke="#5fae4b" strokeWidth="4" strokeLinecap="round" fill="none"/>)}
    {blooms.map((x,i)=><Bloom key={i} i={i} x={x} y={374+i%2*10} h={108+i*31%34} k={at(i)} t={t}/>)}
    {gas>0&&<rect x="-120" y="-120" width="1040" height="690" fill="#a9ac1f" opacity={.3*gas}/>}</>
}

/** 大嘴魔王的肚子裡：軟軟的粉紅色牆壁，跟著他呼吸；地上是他吃過的東西 */
export function Belly({t,squeeze=0,junk=true}:{t:number;squeeze?:number;junk?:boolean}){
  const id=useId(),b=9*sin(t*2.4)+46*squeeze
  return <>
    <defs><radialGradient id={id} cx=".5" cy=".46" r=".66"><stop stopColor="#ffa3a0"/><stop offset=".6" stopColor="#ee5a6c"/><stop offset="1" stopColor="#8f1531"/></radialGradient></defs>
    <rect x="-120" y="-120" width="1040" height="690" fill={`url(#${id})`}/>
    <g fill="none" stroke="#ffc2bb" strokeWidth="12" strokeLinecap="round" opacity=".55">{seq(5).map(i=><path key={i} d={`M${150-i*12+b*.4} ${100+i*62}q${34+6*sin(t*2+i)} 26 ${4} 58M${650+i*12-b*.4} ${94+i*62}q${-34-6*sin(t*2+i)} 26 ${-4} 58`}/>)}</g>
    <g fill="#a81c3a" stroke="#6a0f28" strokeWidth="6">
      <path d={`M-130 -130H930V${20+b}Q850 ${70+b} 772 ${36+b}T612 ${48+b}Q540 ${86+b} 470 ${30+b}Q400 ${-6+b} 330 ${30+b}Q262 ${86+b} 190 ${50+b}T36 ${40+b}Q-40 ${66+b} -130 ${20+b}Z`}/>
      <path d={`M-130 -130H${34+b}Q${92+b} 60 ${56+b} 140T${70+b} 292Q${34+b} 380 ${84+b} 470L-130 600Z`}/><path d={`M930 -130H${766-b}Q${708-b} 60 ${744-b} 140T${730-b} 292Q${766-b} 380 ${716-b} 470L930 600Z`}/></g>
    <path d={`M-130 ${412-b*.3}Q60 ${372-b*.5} 220 ${398-b*.3}T520 ${396-b*.3}T930 ${402-b*.3}V620H-130Z`} fill="#d8405a" stroke="#6a0f28" strokeWidth="6"/>
    {seq(6).map(i=><ellipse key={i} cx={90+i*132} cy={424+i%2*12} rx={30+i%3*9} ry="8" fill="#ff9aa4" opacity=".7"/>)}
    {junk&&<><Stand name="prop:fish-bone" x={196} y={418} size={104} t={t} r={-14} shadow={false} foot={.3}/><Stand name="prop:umbrella" x={618} y={420} size={118} t={t} r={18} shadow={false}/><Stand name="prop:chair" x={270} y={424} size={96} t={t} r={-24} shadow={false}/></>}
    <ellipse cx="400" cy={6+b*.5} rx={74+b*.3} ry="40" fill="#3d0718" stroke="#6a0f28" strokeWidth="7"/>
  </>
}

/** 爸爸的車：朝左的敞篷車，(x,y) 是輪子貼地的中間。人坐在裡面，腳被車身擋住 */
export function Car({x,y=G,s=1,r=0,t,spin=1,front,rear,lights=0,hop=0,shadow=true}:{x:number;y?:number;s?:number;r?:number;t:number;spin?:number;front?:[string,string];rear?:[string,string];lights?:number;hop?:number;shadow?:boolean}){
  const {pulse}=useContext(Tap),id=useId(),up=hop+20*pulse,sit=(who:[string,string],px:number,size:number)=><image href={`/hero/${who[0]}/${who[1]}.png`} x={px-size/2} y={-26-.953*size+3*sin(t*17+px)*Math.min(1,abs(spin))} width={size} height={size}/>
  return <>{shadow&&<ellipse cx={x} cy={y+4} rx={150*s*(1-Math.min(.6,up/420))} ry={11*s} fill="#1d183855"/>}
    <g transform={`translate(${x} ${y-up}) rotate(${r}) scale(${s})`} strokeLinejoin="round">
      {lights>0&&<><defs><linearGradient id={id}><stop stopColor="#fff6b0" stopOpacity="0"/><stop offset=".55" stopColor="#fff6b0" stopOpacity=".5"/><stop offset="1" stopColor="#fffbe0"/></linearGradient></defs><path d="M-146 -80L-430 -168Q-456 -70 -430 24L-146 -60Z" fill={`url(#${id})`} opacity={.85*lights}/></>}
      <path d="M62 -104L74 -150Q98 -156 122 -148L132 -104Z" fill="#c8382f" stroke={ink} strokeWidth="6"/>
      {rear&&sit(rear,66,176)}{front&&sit(front,-14,196)}
      <path d="M-62 -100L-44 -150" stroke={ink} strokeWidth="12" strokeLinecap="round"/><path d="M-62 -100L-44 -150" stroke="#cfeeff" strokeWidth="5" strokeLinecap="round"/>
      <path d="M-152 -52Q-156 -88 -120 -92L-68 -97L-58 -106H126Q152 -104 154 -72V-46Q154 -34 140 -34H-138Q-151 -36 -152 -52Z" fill="#ffc62e" stroke={ink} strokeWidth="7"/>
      <path d="M-150 -58H153V-46Q152 -36 140 -36H-138Q-150 -38 -150 -58Z" fill="#e8443a"/><path d="M-40 -100V-44M50 -102V-44" stroke="#c98b12" strokeWidth="4"/><path d="M30 -84h13" stroke={ink} strokeWidth="6" strokeLinecap="round"/>
      <circle cx="-141" cy="-74" r="11" fill="#fffbe0" stroke={ink} strokeWidth="5"/><path d="M-120 -86Q-90 -92 -72 -92" stroke="#ffe9a0" strokeWidth="6" strokeLinecap="round" fill="none"/>
      {[-92,92].map(w=><g key={w} transform={`translate(${w} -33) rotate(${-t*spin*620})`}><circle r="33" fill="#2f2a44" stroke={ink} strokeWidth="6"/><circle r="15" fill="#dfe6f2"/>{seq(4).map(i=><path key={i} d="M0 -13V13" stroke="#7a819c" strokeWidth="5" transform={`rotate(${45*i})`}/>)}</g>)}
    </g></>
}

/** 開頭那座「山洞」：其實是張大嘴的大嘴魔王。open 嘴巴張多開、eyes 眼睛睜多開、horn 角冒出來多少 */
export function MawHill({x,y=G+6,s=1,t,open=1,eyes=0,horn=0,look=0,glint=0}:{x:number;y?:number;s?:number;t:number;open?:number;eyes?:number;horn?:number;look?:number;glint?:number}){
  const n=30,fur=seq(n*2+1).map(i=>{const a=PI-i*PI/(n*2),j=i%2?1.07+.015*sin(t*3+i):.98;return `${i?'L':'M'}${(300*j*cos(a)).toFixed(1)} ${(-318*j*sin(a)).toFixed(1)}`}).join('')
  const H=190*open+10,top=-34-H,mouth=`M-186 -30Q-206 ${top+30} -112 ${top}Q0 ${top-26} 112 ${top}Q206 ${top+30} 186 -30Q0 14 -186 -30Z`,id=useId()
  return <g transform={`translate(${x} ${y}) scale(${s})`} strokeLinejoin="round">
    {horn>0&&sides.map(d=><path key={d} transform={`translate(${d*188} ${-236+150*(1-horn)}) scale(${d} 1)`} d="M-34 60Q-20 -40 34 -86Q86 -120 60 -172Q136 -112 100 -34Q76 30 34 74Z" fill="#2b2140" stroke={ink} strokeWidth="8"/>)}
    <path d={fur+'L300 40H-300Z'} fill="#cf172f" stroke="#2b0a18" strokeWidth="9"/>
    <g stroke="#ef4a5c" strokeWidth="7" strokeLinecap="round" fill="none">{seq(16).map(i=>{const a=PI*(.08+.84*((i*.618)%1)),d=.7+.22*((i*.37)%1);return <path key={i} d={`M${300*d*cos(a)-9} ${-318*d*sin(a)-6}l9 12l9 -12`}/>})}</g>
    <path d={mouth} fill="#2a0613" stroke="#2b0a18" strokeWidth="9"/><clipPath id={id}><path d={mouth}/></clipPath>
    <g clipPath={`url(#${id})`}><ellipse cx="0" cy={-40-H*.42} rx={96} ry={H*.36} fill="#12020a"/>
      <path d={`M-52 ${-30-H*.42}Q0 ${-58-H*.42} 52 ${-30-H*.42}Q104 -40 132 40H-132Q-104 -40 -52 ${-30-H*.42}Z`} fill="#2f6df0" stroke="#173a9c" strokeWidth="7"/><path d={`M0 ${-36-H*.4}Q8 -40 0 30`} stroke="#1f4fc4" strokeWidth="8" fill="none"/>
      {seq(6).map(i=><path key={i} d={`M${-150+i*51} ${top-34}h48v${66+i%2*8}q-24 16 -48 0z`} fill={i===1?'#ffc62e':'#fffaf0'} stroke="#2b0a18" strokeWidth="7"/>)}
      {seq(6).map(i=><path key={i} d={`M${-164+i*55} 20v${-46-i%2*6}q26 -16 52 0V20z`} fill="#fffaf0" stroke="#2b0a18" strokeWidth="7"/>)}</g>
    {glint>0&&glint<1&&<At x={-76} y={top+18} s={2.4*sin(PI*glint)} r={glint*90}><path d={STAR} fill="#fff"/></At>}
    {sides.map(d=><g key={d} transform={`translate(${d*76} ${top-40})`}>
      {eyes<=.03?<path d="M-32 0Q0 15 32 0" stroke="#5c0a1a" strokeWidth="11" fill="none" strokeLinecap="round"/>:<><ellipse rx="39" ry={39*eyes} fill="#ffd21f" stroke="#2b0a18" strokeWidth="8"/><circle cx={look*15} r={11*Math.min(1,eyes*1.4)} fill="#2b0a18"/></>}
      <path d={`M-46 ${-32-22*eyes}Q0 ${-62-22*eyes+d*0} 46 ${-32-22*eyes}`} transform={`rotate(${d*-13*eyes})`} stroke="#2b1020" strokeWidth="19" strokeLinecap="round" fill="none"/></g>)}
  </g>
}

/** 五本共用的外框：照頁 id 找那一段戲，連點時大家跳一下、第三下換顏色 */
export function kingReel(id:string,hero:string,pages:Record<string,ComponentType<Shot>>,thirdTap:()=>void):Reel{
  function Scene(shot:Shot){
    const Page=pages[shot.page]
    return <Tap.Provider value={{pulse:shot.pulse,hits:shot.hits}}><Page {...shot}/>
      {shot.hits>0&&shot.pulse>0&&<Pop x={400} y={210} k={shot.pulse} color={shot.hits%3?'#ffe64a':'#ff9ac2'}/>}</Tap.Provider>
  }
  return {id,Scene,hero,push:true,thirdTap}
}
