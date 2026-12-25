import {useEffect,useId,useState,type ReactNode} from 'react'
import {loadChar} from '../../play/Strokes'
import type {StrokeData} from '../../play/building'
import {Art,At,Pop,ink,seq,sides,sin,cos,abs,PI,timing,type Point,type Reel,type Shot} from './ReelKit'
import {Actor,Bitten,Puff,Shadow,Sweat} from './PullDoor'
import {Sun} from './Comet'
import {poof} from '../../lib/sfx'

// 《寫一個朋友》：寫什麼就來什麼。字一筆一筆照真的筆順寫在半空中，多出來的那一點、那一筆從字卡飛過來，
// 落下去的那一刻字才變（大→犬、日→目、水→冰）。選字的頁都從同一個站位開始：他在左、字在中間。
const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const clamp=(u:number)=>Math.max(0,Math.min(1,u))
const HOME=290, FOOT=392, SIZE=230
/** 半空中那個字的中心與大小 */
const SPOT:Point=[500,205], BIG=170
/** 世界座標：樹、河的兩岸（鏡頭往右跟，cam 是鏡頭左邊在哪） */
const TREE=636, NEAR=704, FAR=944
/** 字卡上會飛過來的那幾筆（沒寫的是整個字一起來） */
const PART:Record<string,number[]>={犬:[3],目:[3],冰:[0,1],友:[2,3],餅:seq(8),球:seq(4)}
/** 每個姿勢握筆的那隻手在圖上的位置（圖朝左） */
const GRIP:Record<string,Point>={idle:[.25,.73],point:[.2,.36],reach:[.16,.52],know:[.25,.23],happy:[.18,.41],wave:[.24,.34],
  walk:[.22,.54],dash:[.17,.64],surprised:[.2,.72],tired:[.28,.79],laugh:[.27,.63],scared:[.42,.66],listen:[.42,.7],ponder:[.4,.6],smug:[.23,.74],throw:[.1,.48],slip:[.23,.36],sneak:[.2,.58]}

/** 筆順資料：換字才重抓 */
export function useGlyph(char:string){
  const [data,set]=useState<StrokeData>()
  useEffect(()=>{let on=true;if(char)loadChar(char).then(d=>{if(on)set(d)}).catch(()=>{});return()=>{on=false}},[char])
  return char?data:undefined
}
/** 中線走到 u（0～1）的那一點，照長度算 */
function along(line:number[][],u:number):Point{
  const seg=line.slice(1).map((p,i)=>Math.hypot(p[0]-line[i][0],p[1]-line[i][1])),all=seg.reduce((a,b)=>a+b,0)
  let left=all*u
  for(let i=0;i<seg.length;i++){if(left<=seg[i])return [mix(line[i][0],line[i+1][0],left/(seg[i]||1)),mix(line[i][1],line[i+1][1],left/(seg[i]||1))];left-=seg[i]}
  return line[line.length-1] as Point
}
const toStage=([x,y]:Point|number[],at:Point=SPOT):Point=>[at[0]+(x-512)*BIG/1024,at[1]-(y-388)*BIG/1024]
/** 寫字的進度：list 是要自己寫的那幾筆，從 at 開始，全部寫完要 dur 秒 */
function writing(list:number[],t:number,at:number,dur:number){
  const each=dur/Math.max(1,list.length)
  return {each,of:(n:number)=>clamp((t-at-n*each)/(each*.8))}
}
function penTip(data:StrokeData,list:number[],t:number,at:number,dur:number):Point{
  const {each}=writing(list,t,at,dur),n=Math.max(0,Math.min(list.length-1,Math.floor((t-at)/each))),u=clamp((t-at-n*each)/(each*.8))
  const here=toStage(along(data.medians[list[n]],u)),next=list[n+1]===undefined?here:toStage(data.medians[list[n+1]][0]),gap=clamp((t-at-n*each-each*.8)/(each*.2))
  return [mix(here[0],next[0],gap),mix(here[1],next[1],gap)]
}
/** 半空中的字：自己寫的筆畫慢慢長出來，飛過來的那一塊落下時彈一下 */
function InkChar({data,list,part,t,at,dur,glow,s=1,o=1,r=0,rise=0}:{data?:StrokeData;list:number[];part:number[];t:number;at:number;dur:number;glow:number;s?:number;o?:number;r?:number;rise?:number}){
  const id=useId(),{of}=writing(list,t,at,dur),k=BIG/1024,fill=`rgb(${mix(43,255,glow)},${mix(35,106,glow)},${mix(64,40,glow)})`
  const land=clamp((t-1.86)/.3),pop=1+.5*(1-land)
  if(!data||t<at)return null
  const whole=`scale(${k} ${-k}) translate(-512 -388)`
  const mid=part.length?part.flatMap(i=>data.medians[i]).reduce((a,p,_,all)=>[a[0]+p[0]/all.length,a[1]+p[1]/all.length],[0,0]):[512,388]
  return <g transform={`translate(${SPOT[0]} ${SPOT[1]-rise}) rotate(${r}) scale(${s})`} opacity={o}>
    <circle r="124" fill="#fff" opacity={.34*Math.min(1,(t-at)*4)}/><circle r="104" fill="#fffdf2" opacity={.86*Math.min(1,(t-at)*4)}/>
    <g transform={whole} fill={fill}>
      {list.map((i,n)=>{const u=of(n),line=data.medians[i],len=line.slice(1).reduce((a,p,j)=>a+Math.hypot(p[0]-line[j][0],p[1]-line[j][1]),0)+90
        return u<=0?null:u>=1?<path key={i} d={data.strokes[i]}/>:<g key={i}><clipPath id={id+i}><path d={data.strokes[i]}/></clipPath>
          <path d={'M'+line.map(p=>p.join(' ')).join('L')} clipPath={`url(#${id+i})`} fill="none" stroke={fill} strokeWidth="190" strokeLinecap="round" strokeDasharray={`${len} ${len*2}`} strokeDashoffset={len*(1-u)}/></g>})}
      {t>=1.86&&part.length>0&&<g transform={`translate(${mid[0]} ${mid[1]}) scale(${pop}) translate(${-mid[0]} ${-mid[1]})`} fill="#ff5a2e">{part.map(i=><path key={i} d={data.strokes[i]}/>)}</g>}
    </g>
  </g>
}
/** 大毛筆：(x,y) 是筆尖；r=0 時筆桿往正上方，180 是筆尖朝上拿著 */
function Brush({x,y,r=0,len=238}:{x:number;y:number;r?:number;len?:number}){
  return <At x={x} y={y} r={r}><g stroke={ink} strokeWidth="5" strokeLinejoin="round">
    <path d={`M0 ${-len+2}q-15 -14 0 -27q15 13 0 27`} fill="none" stroke="#d8383f" strokeWidth="5"/>
    <path d={`M-10 -72L-8 ${-len+6}Q0 ${-len-5} 8 ${-len+6}L10 -72Z`} fill="#eebc66"/><path d={`M-3 -84V${-len+16}`} stroke="#fff0c4" strokeWidth="4" strokeLinecap="round"/>
    <path d="M-13 -62Q-25 -32 0 0Q25 -32 13 -62Z" fill="#fff8ea"/><path d="M-19 -35Q-15 -14 0 0Q15 -14 19 -35Q9 -27 0 -33Q-9 -27 -19 -35Z" fill="#2b2340"/>
    <rect x="-15" y="-80" width="30" height="20" rx="7" fill="#e24b4b"/>
  </g></At>
}
/** 樹不要跟小恐龍一樣綠，不然他站在樹前面就看不見了：這岸開粉紅花，對岸是橘子色 */
const Tree=({x,y=352,s=1,r=0,leaf='#ff9fbe',lit='#ffd3e0'}:{x:number;y?:number;s?:number;r?:number;leaf?:string;lit?:string})=><At x={x} y={y} s={s} r={r}><g stroke={ink} strokeWidth="6" strokeLinejoin="round">
  <path d="M-20 0Q-10 -60 -16 -118H18Q12 -60 24 0Q2 9 -20 0Z" fill="#b4713f"/>
  <path d="M-88 -120Q-112 -166 -70 -190Q-66 -240 -14 -240Q30 -262 58 -222Q104 -212 92 -164Q104 -118 58 -108Q8 -86 -36 -106Q-74 -98 -88 -120Z" fill={leaf}/>
  <path d="M-58 -186Q-46 -218 -12 -218M20 -196Q44 -206 58 -186M-52 -134Q-34 -124 -18 -130" fill="none" stroke={lit} strokeWidth="7" strokeLinecap="round"/></g></At>
/** 拉遠鏡頭也蓋得住的一大塊 */
const ALL={x:-420,y:-420,width:1700,height:950}
const HILL='M-44 372Q60 226 150 268Q214 176 300 262Q360 226 444 372Z'

/** 草地、河、對岸。ice 0→1 結冰，night 0→1 天黑，水淹上來另外畫在最前面（Flood） */
function Place({cam,t,night,ice,sun}:{cam:number;t:number;night:number;ice:number;sun?:Point}){
  const id=useId(),a=NEAR-cam,b=FAR-cam
  return <>
    <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="-60" x2="0" y2="510"><stop stopColor="#5cc6f7"/><stop offset=".8" stopColor="#f3fbd0"/></linearGradient></defs>
    <rect {...ALL} fill={`url(#${id})`}/>
    <rect {...ALL} fill="#1a1850" opacity={night}/>
    {seq(4).map(i=><At key={i} x={((i*263-cam*.14+14*sin(t*.5+i))%1050+1050)%1050-120} y={62+i%3*31} s={.78}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill={night>.5?'#4b4a8c':'#fffd'}/></At>)}
    {sun&&<Sun x={sun[0]} y={sun[1]} r={7*sin(t*1.7)}/>}
    {[0,1].map(l=><g key={l} fill={(night>.5?['#34306e','#2b3a63']:['#9fd8b4','#7cc98a'])[l]}>{seq(7).map(i=><path key={i} d={HILL} transform={`translate(${i*400-cam*(.25+.2*l)-(l?590:460)} ${l*30}) scale(1 ${1-l*.18})`}/>)}</g>)}
    <path d={`M-420 326Q${a-300} 312 ${a+18} 326L${a-34} 512H-420ZM${b-14} 326Q${b+400} 312 ${b+1300} 326V512H${b+44}Z`} fill={night>.5?'#3d6b57':'#a9df6d'} stroke={night>.5?'#29503f':'#74b34a'} strokeWidth="6"/>
    <path d={`M${a+18} 326H${b-14}L${b+44} 512H${a-34}Z`} fill={night>.5?'#26477f':ice>0?`rgb(${mix(62,205,ice)},${mix(182,240,ice)},${mix(226,255,ice)})`:'#3eb6e2'}/>
    <path d={`M${a+18} 326L${a-34} 512M${b-14} 326L${b+44} 512`} stroke="#8a6238" strokeWidth="11" strokeLinecap="round"/>
    {ice<.5?seq(8).map(i=><path key={i} d={`M${a+22+(i*67+t*26)%176} ${346+i*14}q11 -8 22 0t22 0`} stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".75"/>)
      :seq(6).map(i=><path key={i} d={`M${a+34+i*37} ${360+i%3*26}l${20+i%2*12} -16`} stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity={ice}/>)}
    {[[-1120,.6],[-560,.72],[TREE,1],[1190,.84],[1404,.66],[1690,.9]].map(([w,s],i)=>w>0&&w-cam>-320&&w-cam<1100&&<Tree key={i} x={w-cam} y={i===2?354:340} s={s} {...(i>2?{leaf:'#ffb45c',lit:'#ffe0a8'}:{})}/>)}
    {seq(34).map(i=>{const w=(i*149)%1980-40,x=w-cam,y=346+(i*53)%92;return (w>NEAR-90&&w<FAR+80)||x<-220||x>1000?null:<g key={i} transform={`translate(${x} ${y}) rotate(${6*sin(t*2+i)})`}>
      {i%3?<path d="M-9 0q-3 -13 -9 -17M0 0V-21M9 0q3 -13 9 -17" stroke={night>.5?'#2f5a49':'#6fb84c'} strokeWidth="5" fill="none" strokeLinecap="round"/>:<><path d="M0 0V-20" stroke="#5aa845" strokeWidth="5"/><circle cy="-24" r="8" fill={i%2?'#ff9ac2':'#ffd44c'}/><circle cy="-24" r="3.4" fill="#fff"/></>}</g>})}
  </>
}
/** 從天上踩下來的大腳：(x,y) 是腳底中央 */
function BigFoot({x,y,t,sq=1}:{x:number;y:number;t:number;sq?:number}){
  return <g transform={`translate(${x} ${y}) scale(${2-sq} ${sq})`} stroke={ink} strokeWidth="7" strokeLinejoin="round">
    <path d="M-76 -760V-152Q-152 -128 -154 -50Q-156 2 -98 4H102Q158 2 154 -50Q150 -126 80 -152V-760Z" fill="#a9582c"/>
    <path d="M-62 -188l12 22l14 -20l12 22l14 -21l12 22l14 -21l12 21l13 -21l12 20M-112 -92l10 16M-62 -104l8 18M60 -104l-8 18M112 -92l-10 16" fill="none" stroke="#7c3a19" strokeWidth="6" strokeLinecap="round"/>
    {[[-108,31],[-54,28],[-4,26],[44,24],[89,22]].map(([tx,r],i)=><g key={i} transform={`translate(${tx} ${-r+4-7*abs(sin(t*7+i*.7))})`}><ellipse rx={r} ry={r+2} fill="#ffc48f"/><path d={`M${-r*.5} ${-r*.42}Q0 ${-r*.86} ${r*.5} ${-r*.42}`} fill="none" stroke="#e08a55" strokeWidth="5" strokeLinecap="round"/></g>)}
  </g>
}
/** 亂畫：一圈一圈繞成一團 */
const KNOT:Point[]=seq(110).map(i=>{const a=i*.4,r=33+27*sin(i*.27);return [r*1.16*cos(a),r*.9*sin(a+.3*sin(i*.11))]})
/** 不會寫的字：一團墨，長出眼睛和腳 */
function Scrawl({x,y,t,u,alive,r=0,s=1,tongue=0}:{x:number;y:number;t:number;u:number;alive:number;r?:number;s?:number;tongue?:number}){
  return <At x={x} y={y} r={r} s={s}>
    {alive>0&&sides.map(d=><path key={d} d={`M${d*24} 46q${d*4+10*sin(t*16+d)} 22 ${d*2} ${34*alive}h${d*18}`} stroke="#2b2340" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round"/>)}
    <circle r="66" fill="#fffdf2" opacity={.7*u*(1-alive*.5)}/>
    <path d={`M${KNOT.map(q=>q.map(v=>v.toFixed(1)).join(' ')).join('L')}`} pathLength="100" strokeDasharray="100 200" strokeDashoffset={100*(1-u)} fill="none" stroke="#2b2340" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round"/>
    {alive>0&&<g transform={`scale(${alive})`}>{sides.map(d=><g key={d}><ellipse cx={d*20} cy="-14" rx="17" ry={sin(t*2.1)>.95?3:20} fill="#fff" stroke="#2b2340" strokeWidth="5"/><circle cx={d*20-6} cy="-10" r="7" fill="#2b2340"/></g>)}
      <path d="M-22 20Q0 40 22 20Z" fill="#ff6f7d" stroke="#2b2340" strokeWidth="5" strokeLinejoin="round"/>{tongue>0&&<path d={`M-9 27Q-12 ${40+22*tongue} 1 ${42+22*tongue}Q12 ${40+22*tongue} 9 27Z`} fill="#ff6f7d" stroke="#2b2340" strokeWidth="4"/>}</g>}
  </At>
}
/** 黑暗裡的一雙眼睛，一直看著 (lx,ly) */
function Peepers({x,y,s,open,lx,ly,color='#fff7b8'}:{x:number;y:number;s:number;open:number;lx:number;ly:number;color?:string}){
  if(open<=.02)return null
  const d=Math.hypot(lx-x,ly-y)||1,px=7*(lx-x)/d,py=8*(ly-y)/d
  return <At x={x} y={y} s={s}>{sides.map(i=><g key={i} transform={`translate(${i*24} 0)`}><ellipse rx="20" ry={24*open} fill={color} stroke={ink} strokeWidth="5"/>{open>.4&&<><circle cx={px} cy={py*open} r="10" fill={ink}/><circle cx={px-3} cy={py*open-4} r="3.4" fill="#fff"/></>}</g>)}</At>
}
const EYES:[number,number,number,string][]=[[664,150,1.1,'#fff7b8'],[690,226,.8,'#ffd9a0'],[430,300,.72,'#d8ffb0'],[742,322,1,'#fff7b8'],[590,352,.86,'#ffc9d6'],[404,92,.95,'#fff7b8'],[706,84,1.25,'#fff7b8'],[510,52,.66,'#d8f1ff'],[470,404,.9,'#d8ffb0'],[676,412,.74,'#ffd9a0'],[352,432,.6,'#ffc9d6'],[118,318,.95,'#fff7b8'],[96,226,.6,'#d8f1ff'],[212,414,.62,'#ffd9a0']]
function Fish({x,y,r=0,s=70,flip=false}:{x:number;y:number;r?:number;s?:number;flip?:boolean}){return <Art name="prop:fish" x={x} y={y} r={r} size={s} flip={flip}/>}
const Splash=({x,y,k,n=9,s=1}:{x:number;y:number;k:number;n?:number;s?:number})=>k<=0||k>=1?null:<>{seq(n).map(i=>{const d=(i-(n-1)/2)/n*2;return <ellipse key={i} cx={x+d*96*s*k} cy={y-150*s*(1-abs(d)*.5)*sin(PI*k)} rx={9*(1-k*.4)} ry={12*(1-k*.4)} fill="#bdeeff" stroke="#3a9fd4" strokeWidth="3"/>})}</>
const Heart=({x,y,s,r=0}:{x:number;y:number;s:number;r?:number})=><At x={x} y={y} s={s} r={r}><path d="M0 26C-52 -8 -34 -46 -12 -36C-4 -33 0 -26 0 -20C0 -26 4 -33 12 -36C34 -46 52 -8 0 26Z" fill="#ff6b86" stroke={ink} strokeWidth="5" strokeLinejoin="round"/></At>
/** 想事情的泡泡：(x,y) 是中心，(tx,ty) 是頭上 */
function Thought({x,y,s,tx,ty,children}:{x:number;y:number;s:number;tx:number;ty:number;children:ReactNode}){
  return s<=0?null:<><g fill="#fff" stroke={ink} strokeWidth="5">{[.12,.34,.56].map((u,i)=><circle key={i} cx={mix(tx,x,u)} cy={mix(ty,y,u)} r={(6+i*4)*s}/>)}</g>
    <At x={x} y={y} s={s}><path d="M-104 34Q-146 10 -112 -26Q-106 -74 -48 -62Q-8 -96 42 -66Q104 -78 112 -28Q148 4 104 36Q64 72 10 54Q-54 74 -104 34Z" fill="#fff" stroke={ink} strokeWidth="6" strokeLinejoin="round"/>{children}</At></>
}
const COOKIE=[[-92,-150],[-104,-104],[-84,-62],[-52,-186],[92,-160],[104,-110],[86,-66],[48,-196],[-46,-104],[-40,-54],[50,-112],[46,-56],[-10,-196],[0,-24]].map(([x,y])=>[x,y,34])
const Cookie=()=><g><circle cy="-116" r="116" fill="#e9a94f" stroke="#8a4b22" strokeWidth="7"/><circle cy="-116" r="97" fill="none" stroke="#f9cf83" strokeWidth="6" strokeDasharray="4 15" strokeLinecap="round"/>
  {[[-58,-160],[14,-182],[62,-138],[-20,-122],[-72,-96],[38,-86],[-24,-62],[20,-38],[78,-92],[-44,-196]].map(([x,y],i)=><ellipse key={i} cx={x} cy={y} rx="14" ry="11" fill="#6b341c" transform={`rotate(${i*37} ${x} ${y})`}/>)}</g>

type Guest={who:string;pose:string;x:number;y?:number;size?:number;right?:boolean;r?:number;h?:number;w?:number}
const PALS=['bunny','mouse','pig'] as const
/** 朋友在對岸玩球的位置（世界座標）；撞過來的那一刻，鏡頭在 HITCAM */
const CAMP=[1064,1156,1246], HITCAM=690
/** 撞完以後的鏡頭與大家站的位置（畫面座標） */
const LASTCAM=840, LINE=[628,694,752], PALSIZE=[162,148,160]
/** 筆平常立在他右手邊：筆尖朝上，筆桿剛好碰地 */
const PEN:Point=[HOME+66,FOOT-252]
/** 躺在草地上的筆 */
const LYING:Point=[424,388]

export function WriteFriend({page:p,c,t,hits,pulse}:Shot){
  const {ease:e,arc:a,k,span}=timing(t)
  const word=c||(p==='fire'?'火':''),data=useGlyph(word)
  const part=PART[word]??[],list=data?seq(data.strokes.length).filter(i=>!part.includes(i)):[]
  let cam=0,zoom=1,night=p==='look'?1:0,ice=['slide','crash','last'].includes(p)?1:0
  let sun:Point|undefined=[694,78]
  let x=HOME,y=FOOT,pose='idle',right=true,r=0,h=1+.014*sin(t*5),w=1-.01*sin(t*5),size=SIZE
  /** hold 拿著、write 在寫、plant 插在原地、none 沒有；給一個點就是筆尖在那裡（沒給角度的，筆桿朝著手） */
  let hold:'hold'|'write'|'plant'|'none'|{x:number;y:number;r?:number;u?:number}='hold'
  let shake=0,dim=night*.16
  const back:ReactNode[]=[],front:ReactNode[]=[],guests:Guest[]=[]
  const step=(speed=13,by=12)=>by*abs(sin(t*speed))
  // 選字的頁：先寫自己會寫的那幾筆，1.86 秒字卡的部件剛好飛到
  const W0=.32,W1=p==='fire'?1.3:1.36,isWriting=Boolean(word)&&t<W0+W1+.12
  if(word){hold='write';pose=t<W0?'idle':isWriting?(sin(t*6)>-.35?'reach':'point'):'know';if(isWriting){r=2.4*sin(t*8);y-=3*abs(sin(t*8))}}
  const glow=e(1.86,.12)
  /** 字變成東西的那一刻 */
  const change=2.14
  let inkS=1+.16*a(1.86,.3),inkO=1,inkR=0,rise=0
  if(word){inkR=9*sin(t*40)*span(1.95,change+.1,.1);inkS+=.5*e(change,.24);inkO=1-e(change+.04,.22)}
  const stars=(cx:number,cy:number,from:number,to:number)=>{if(t>from&&t<to)front.push(...seq(3).map(i=><Art key={'st'+i} name="⭐" x={cx+64*cos(t*5+i*2.1)} y={cy+14*sin(t*5+i*2.1)} size={30}/>))}

  if(p==='alone'){
    // 自己丟、自己跑過去接，球還是打在頭上，滾進河裡漂走了。地上那枝筆他沒看到
    hold={x:LYING[0],y:LYING[1],r:90}
    x=mix(96,336,e(.5,1.15));pose=t<.45?'throw':t<1.66?'dash':t<2.5?'dizzy':t<4.1?'ponder':t<5.15?'listen':'tired';right=t<4.55||t>5.15
    if(t>.45&&t<1.66)y-=step();r=t<.45?-8*a(0,.45):t>2.5&&t<4.1?4*sin(t*4):t>1.66&&t<2.5?5*sin(t*9):0
    if(t>=5.15){h=1-.06*abs(sin((t-5.15)*3));y+=2}
    let bx=188,by=283,br=0
    if(t>=.38&&t<1.66){const u=(t-.38)/1.28;bx=mix(188,354,u);by=mix(283,184,u)-150*sin(PI*u);br=u*500}
    else if(t>=1.66){const v=t-1.66;bx=354+212*v;by=v<.42?mix(184,376,(v/.42)**2):376-84*abs(sin((v-.42)*5))*Math.exp(-(v-.42)*1.1);br=500+v*420;if(bx>712)by=400+5*sin(t*6)}
    if(bx<900)front.push(<Art key="b" name="⚽" x={bx} y={by} r={br} size={62}/>,<Splash key="bs" x={722} y={392} k={k(3.36,.6)}/>)
    front.push(<Pop key="p" x={356} y={190} k={k(1.66,.5)}/>)
    const open=e(2.35,.4)*(1-e(5.02,.14)),toss=(t*1.25)%2,to=toss<1?toss:2-toss
    front.push(<Thought key="th" x={512} y={104} s={open} tx={394} ty={186}>
      <Actor who="bunny" pose={toss>1.7||toss<.3?'throw':'happy'} right x={-62} y={48-8*abs(sin(t*6))} size={104}/><Actor who="mouse" pose={toss>.7&&toss<1.3?'throw':'jump'} x={64} y={48-8*abs(sin(t*6+1))} size={96}/>
      <Art name="⚽" x={mix(-30,34,to)} y={-22-34*sin(PI*to)} size={26} r={t*300}/></Thought>,<Pop key="q" x={512} y={104} k={k(5.02,.42)} color="#fff"/>)
  }
  if(p==='pen'){
    // 踩到筆毛，整枝筆彈起來打在臉上
    const hit=1.36,fly=e(hit,.62),stand=e(2.86,.56)
    x=t<hit?mix(336,382,e(0,.95)):t<2.9?mix(382,206,fly):mix(206,HOME,e(2.9,.5))
    pose=t<.95?'walk':t<hit?'surprised':t<2.75?'fall':t<3.35?'reach':t<5.7?(sin(t*5)>0?'know':'happy'):'idle'
    y-=t<.95?step(10,8):74*a(hit,.62)+(t>3.5&&t<5.7?20*abs(sin(t*5)):0);r=t<hit?0:t<2?-14*a(hit,.62):0
    if(t<2.86){const up=k(1.02,hit-1.02),wob=t>hit?-24*Math.exp(-(t-hit)*1.5)*cos((t-hit)*9):0;hold={x:LYING[0],y:LYING[1],r:t<1.02?90:t<hit?mix(90,-24,up*up):wob}}
    else if(t<3.42)hold={x:mix(LYING[0],PEN[0],stand),y:mix(LYING[1],PEN[1],stand)-46*sin(PI*stand),r:-180*stand}
    front.push(<Pop key="p" x={396} y={214} k={k(hit,.5)}/>)
    stars(x,186,hit+.2,2.8)
    if(t>3.4)front.push(...seq(7).map(i=>{const u=(t*.8+i/7)%1;return <path key={'g'+i} d="M0 -13L4 -4L13 0L4 4L0 13L-4 4L-13 0L-4 -4Z" transform={`translate(${x+66+(i-3)*30*u} ${110+90*u*u-50*u}) scale(${1.3*(1-u)*e(3.4,.3)})`} fill="#fff288" stroke="#e8a22c" strokeWidth="3"/>}))
  }
  if(p==='fire'){
    const on=t>=change&&t<5.15,hop=e(2.6,.42),run=t>=3.3&&t<4.95,v=(t-3.3)/1.65
    if(t>=1.8)pose=t<2.6?'happy':t<3.02?'surprised':t<3.3?'back':run?'dash':t<5.7?'tired':'idle'
    if(t>=1.8)hold=t<5.7?'plant':'hold'
    if(t>=1.8&&t<2.6)y-=30*abs(sin(t*6))
    if(run){x=HOME+372*sin(PI*v);right=v<.5;y-=step(15,14)}
    if(t>=4.95&&t<5.7){h=1-.05*abs(sin(t*8))}
    // 火先在字的位置，跳到尾巴上，一路跟著跑
    const tail:Point=[x+(right?-1:1)*.34*SIZE,y-.24*SIZE],f:Point=[mix(SPOT[0],tail[0],hop),mix(SPOT[1]+30,tail[1]-20,hop)-80*sin(PI*hop)]
    if(on)front.push(<Art key="f" name="🔥" x={f[0]} y={f[1]} size={(mix(176,92,hop)+12*sin(t*21))*e(change,.18)} r={5*sin(t*13)+(run?(right?24:-24):0)}/>)
    if(run)front.push(...seq(5).map(i=>{const u=(t*2.2+i/5)%1,d=right?-1:1;return <circle key={'s'+i} cx={f[0]+d*(20+110*u)} cy={f[1]-20-44*u} r={8+15*u} fill="#6c6480" opacity={.55*(1-u)}/>}))
    front.push(<Puff key="u" x={tail[0]} y={tail[1]+6} k={k(5.12,.75)} n={6}/>)
    if(t>5.2)front.push(<Sweat key="w" x={x+20} y={176} t={t}/>)
  }
  if(p==='try'){
    if(c==='大'){
      // 大字往上飛走，影子越來越大，一隻大腳踩下來；抬起來，他變成一塊餅
      inkO=1-e(2.3,.12);inkS=1+.16*a(1.86,.3)+.2*e(change,.2);rise=560*k(change,.3)**2
      const down=k(2.36,.24),up=e(3.9,.5),foot=mix(mix(-140,FOOT+6,down*down),-420,up),stomp=t>=2.6
      const flat=t>=2.55&&t<6.6,puffUp=e(6.05,.6),wob=span(4.2,5.6,.3)
      pose=t<1.86?pose:t<2.56?'surprised':flat?(t<5.95?'flat':'blow'):t<7.2?'happy':'idle'
      if(flat){h=t<5.95?.6+.1*wob*sin(t*17):mix(.42,1.12,puffUp);w=t<5.95?1.46-.1*wob*sin(t*17):mix(1.35,1.05,puffUp);r=0;x+=wob*5*sin(t*11)
        if(t<5.95)y+=.172*SIZE*h}
      if(t>=6.6)y-=54*a(6.62,.5)
      // 筆被踩得飛上天，等他變成餅了才掉回來插好
      if(t>=1.86){const v=k(2.6,2.3);hold=t<2.6||v>=1?(t<7.2?'plant':'hold'):{x:PEN[0]+30*sin(PI*v),y:PEN[1]-640*sin(PI*v),r:180+1080*v}}
      shake=stomp?13*(1-k(2.6,.5)):0
      if(t>2.1&&t<2.62)back.push(<ellipse key="s" cx={HOME} cy={FOOT+3} rx={160*k(2.1,.5)} ry={22*k(2.1,.5)} fill="#27324388"/>)
      if(t>2.36&&up<1)front.push(<BigFoot key="f" x={HOME+4+(stomp?5*sin(t*9):0)} y={foot-9*abs(sin(t*5))*span(2.9,3.8,.1)} t={t} sq={stomp?1-.12*a(2.6,.3):1.08}/>)
      front.push(<Puff key="a" x={HOME-120} y={FOOT} k={k(2.6,.8)} n={6}/>,<Puff key="b" x={HOME+130} y={FOOT} k={k(2.6,.8)} n={6}/>,<Puff key="c" x={PEN[0]} y={FOOT} k={k(4.88,.5)} n={4}/>)
      stars(HOME-46,274,4.3,5.95)
      if(t>6.6)front.push(<Pop key="p" x={HOME} y={290} k={k(6.6,.5)}/>)
    }else{
      // 警犬把筆當成大骨頭叼了就跑；從右邊出去、左邊回來，變成警犬追他。他撐竿一跳，警犬從底下衝過去
      const lick=t<3.25
      let dx=mix(SPOT[0],HOME+128,e(2.55,.5)),dpose=t<2.5?'happy':t<2.95?'run':lick?'drool':'run',dright=false,dy=FOOT-(t<2.95?step(12,10):0)
      if(t>=1.9){pose=t<2.9?'surprised':'laugh';hold=t<3.3?'plant':'none'}
      if(!lick&&t<4.55){dx=mix(HOME+128,1010,k(3.3,.95));dright=true;dy=FOOT-step(16,13);x=mix(HOME,900,k(3.5,1));pose=t<3.5?'surprised':'dash';if(t>=3.5)y-=step(15,12)
        if(t>=3.3)front.push(<Brush key="b" x={dx+128} y={dy-94} r={-90}/>)}
      if(t>=4.55){
        const back1=k(4.5,1),jump=a(5.5,1.05)
        x=mix(-120,HOME,back1);pose=t<5.5?'dash':t<6.55?'jump':t<7.4?'laugh':'idle';hold=t<5.5?'hold':t<6.75?'plant':'hold'
        if(t<5.5)y-=step(15,12);y-=176*jump;r=8*jump
        dx=t<5.6?mix(-420,HOME-176,k(4.7,.9)):mix(HOME-176,990,k(5.6,1.3));dright=true;dpose='run';dy=FOOT-step(16,9)}
      if(t>=change+.06&&dx<960&&dx>-130)guests.push({who:'sheriff',pose:dpose,x:dx,y:dy,size:210,right:dright})
      front.push(<Puff key="u" x={SPOT[0]} y={280} k={k(change,.6)} n={9}/>)
      const windy=dright&&dx>150&&dx<900;if(windy)front.push(...seq(4).map(i=><path key={'v'+i} d={`M${dx-116-i*16} ${280+i*26}h-74`} stroke="#fff" strokeWidth="7" strokeLinecap="round"/>))
      if(t>6.6&&t<7.3)front.push(<Pop key="p" x={HOME} y={286} k={k(6.6,.5)}/>)
    }
  }
  if(p==='cannot'){
    // 想寫「友」，卻亂畫成一團；那團墨自己站起來，還塗了他一臉
    const u=e(.42,1.6),alive=e(2.2,.35),go=k(4.5,1.35),near=e(2.75,.62),at=KNOT[Math.min(KNOT.length-1,Math.floor(u*KNOT.length))]
    hold=t<2.3?{x:SPOT[0]+at[0],y:SPOT[1]+at[1],u:e(.12,.28)*(1-e(2.06,.22))}:t<4.4?'plant':'hold'
    pose=t<.3?'idle':t<2.1?(sin(t*7)>0?'reach':'point'):t<3.4?'surprised':t<4.5?'fall':t<5.2?'angry':'tired'
    r=t<2.1?4*sin(t*7):t>3.4&&t<4.5?3*sin(t*10):0;if(t>=4.5&&t<5.2)y-=14*abs(sin(t*9))
    const sx=t<4.5?mix(SPOT[0],HOME+142,near):mix(HOME+142,990,go*go*.4+go*.6),sy=t<2.2?SPOT[1]:mix(SPOT[1],FOOT-104,e(2.4,.4))-(t>2.7&&t<3.4?52*abs(sin((t-2.75)*5)):0)-(t>=4.5?46*abs(sin(t*9)):0)
    const wish=e(.05,.3)*(1-e(2.2,.14))
    front.push(<Thought key="th" x={150} y={100} s={.92*wish} tx={250} ty={196}><text textAnchor="middle" y="30" fontSize="96" fontWeight="700" fill={ink} style={{fontFamily:'var(--kai)'}}>友</text></Thought>,<Pop key="tp" x={150} y={100} k={k(2.2,.42)} color="#fff"/>)
    front.push(<Scrawl key="s" x={sx} y={sy} t={t} u={u} alive={alive} r={t<2.2?0:12*sin(t*(t<4.5?7:14))} s={1.12+.14*a(2.2,.35)} tongue={span(3.5,4.5,.2)}/>)
    if(t>3.35)front.push(<g key="m" transform={`translate(${x+34} ${y-128}) rotate(${r})`} opacity={1-e(5.7,.4)}>{[[0,0,15],[-16,12,8],[14,-13,7],[18,10,6]].map(([cx,cy,q],i)=><circle key={i} cx={cx} cy={cy} r={q*e(3.35,.15)} fill="#2b2340"/>)}</g>)
    front.push(<Pop key="p" x={HOME+44} y={262} k={k(3.35,.45)} color="#2b2340"/>)
    if(t>4.6)front.push(...seq(6).map(i=>{const fx=HOME+170+i*92;return fx<sx-20&&<ellipse key={'f'+i} cx={fx} cy={FOOT+6+i%2*12} rx="13" ry="7" fill="#2b2340" opacity=".8"/>}))
  }
  if(p==='night'){
    night=e(.25,1.5);dim=night*.16
    const fall=k(.1,1.35);sun=[694-30*fall,mix(78,390,fall*fall)]
    const walk=e(1.75,1.45),hit=3.2,homeward=e(4.7,1.05)
    hold=t<1.75||t>5.75?'hold':'plant'
    x=t<4.7?mix(HOME,TREE-104,walk)-(t>hit?26*e(hit,.3):0):mix(TREE-130,HOME,homeward);right=t<4.7||t>5.75
    pose=t<1.75?(t<.7?'surprised':'scared'):t<hit?'reach':t<4.7?'dizzy':t<5.75?'walk':'idle'
    if(t>1.75&&t<hit)y-=step(8,7);if(t>4.7&&t<5.75)y-=step(11,8);if(t>=hit&&t<4.7)r=6*sin(t*8);else if(t>1.75&&t<hit)r=4*sin(t*4)
    front.push(<Pop key="p" x={TREE-46} y={270} k={k(hit,.5)}/>)
    // 樹一震，掉下來一個鳥巢，剛好戴在頭上；走回去時小鳥帶著巢飛走
    if(t>hit){const d=k(hit+.1,.42),on=t>hit+.52,f=k(5.72,.44),wing=f>0?f*sin(t*30):0
      const nx=on?x+16*(right?1:-1):mix(TREE-64,x+16,d),ny=on?y-(pose==='dizzy'?168:196)-6*abs(sin(t*9)):mix(150,y-168,d*d)
      front.push(<At key="n" x={nx-150*f} y={ny-150*f} r={on?r+5*sin(t*6)-30*f:d*30} s={1-.25*f}>
        <path d="M-44 -8Q-38 30 0 30Q38 30 44 -8Q0 8 -44 -8Z" fill="#b98147" stroke={ink} strokeWidth="5" strokeLinejoin="round"/><path d="M-32 6l18 10M-6 10l20 10M18 4l16 10" stroke="#7c4f26" strokeWidth="4" strokeLinecap="round"/>
        <g transform={`translate(0 ${-10-7*abs(sin(t*7))})`}>{f>0&&sides.map(d=><path key={d} d={`M${d*14} -12q${d*30} ${-22-20*wing} ${d*34} ${8+10*wing}Z`} fill="#ffe58a" stroke={ink} strokeWidth="4" strokeLinejoin="round"/>)}
          <circle cy="-10" r="19" fill="#ffd44c" stroke={ink} strokeWidth="5"/><path d="M-5 -6L-20 -1L-6 5Z" fill="#ff9040" stroke={ink} strokeWidth="3"/>{sides.map(d=><circle key={d} cx={d*7-3} cy="-14" r="3.4" fill={ink}/>)}</g></At>)}
  }
  if(p==='look'){
    sun=undefined
    if(c==='目'){
      if(t>=1.95){pose=t<2.9?'surprised':t<6.9?'scared':t<7.5?'tired':'idle';hold=t<7.5?'plant':'hold';if(t>6.9&&t<7.5)h=1-.05*abs(sin(t*9))}
      const shy=span(3,6.6,.4);x=HOME-14*shy+16*sin(t*2.6)*shy;if(t>3&&t<6.9)r=2.4*sin(t*27)
      // 字變成眼睛，接著整片黑裡一雙一雙睜開
      const big=span(change,6.9,.24)
      front.push(<Peepers key="big" x={SPOT[0]} y={SPOT[1]} s={2.1*big+.12*sin(t*5)} open={big*(1-a(4.6,.22))} lx={x+20} ly={250}/>)
      EYES.forEach(([ex,ey,s,color],i)=>{const o=span(2.5+i*.12,6.7-i*.07,.16),wink=sin(t*1.9+i*2.3)>.94?.1:1;back.push(<Peepers key={'e'+i} x={ex} y={ey} s={s} open={o*wink} lx={x+20} ly={250} color={color}/>)})
      if(t>3&&t<6.9)front.push(<Sweat key="w" x={x+24} y={176} t={t}/>)
    }else{
      const up=e(2.5,1.7),day=e(2.6,1.5);night=1-day;dim=night*.16
      if(t>=change){inkO=1-e(change,.3)
        const sx=mix(SPOT[0],694,up),sy=mix(SPOT[1],78,up)-40*a(2.5,1.7),s=mix(1.35,1,up)*e(change,.25)
        back.push(<g key="ray" opacity={span(2.5,5.6,.5)*.6}>{seq(12).map(i=><path key={i} d="M-16 -80L0 -330L16 -80Z" fill="#fff2a0" transform={`translate(${sx} ${sy}) rotate(${i*30+t*22})`}/>)}</g>,<At key="sun" x={sx} y={sy} s={s}><Sun x={0} y={0} r={7*sin(t*1.7)+360*(up-1)}/></At>)}
      if(t>=1.95){pose=t<2.8?'surprised':t<7.45?(sin(t*5)>0?'happy':'jump'):'idle';hold=t<7.45?'plant':'hold'}
      if(t>=2.8&&t<7.45)y-=40*abs(sin(t*5))
      if(t>3.6)front.push(...seq(9).map(i=>{const u=e(3.6+i*.16,.4);return <At key={'f'+i} x={[430,476,548,596,650,206,164,386,690][i]} y={[424,374,414,374,422,426,386,434,386][i]} s={u*(1+.1*sin(t*5+i))}><path d="M0 18V0" stroke="#4fa84a" strokeWidth="6"/>{seq(5).map(j=><circle key={j} cx={11*cos(j*1.26)} cy={-8+11*sin(j*1.26)} r="8" fill={['#ff8fb8','#ffb13d','#b98cff'][i%3]}/>)}<circle cy="-8" r="6" fill="#fff3a0"/></At>}))
    }
  }
  /** 對岸玩球：球在三個人頭上輪流彈 */
  const playing=(alarm=false)=>{
    const beat=.62,n=Math.floor(t/beat),u=t/beat-n,order=[0,1,2,1],from=order[n%4],to=order[(n+1)%4]
    PALS.forEach((who,i)=>{const near=i===from&&u<.45||i===to&&u>.55;guests.push({who,pose:alarm?(sin(t*4+i*2)>0?'scared':'surprised'):near?(i===2?'happy':'jump'):'laugh',x:CAMP[i]-cam,y:374-(alarm?10*abs(sin(t*11+i)):near?26*abs(sin(t*8)):6*abs(sin(t*6+i))),size:[176,158,172][i],right:!alarm&&i===0})})
    if(!alarm)front.push(<Art key="ball" name="⚽" x={mix(CAMP[from],CAMP[to],u)-cam} y={198-54*sin(PI*u)} size={48} r={t*260}/>)
  }
  if(p==='river'){
    // 聽到對岸有聲音，跑到河邊去看
    const run=e(1,1.35);cam=520*e(1.05,1.45);x=mix(HOME,628,run)-cam;size=mix(SIZE,210,run)
    pose=t<1?'listen':t<2.35?'dash':t<4.4?(sin(t*4.4)>0?'wave':'happy'):t<5.2?'throw':'reach';if(t>1&&t<2.35)y-=step(15,11);if(t>=2.35)y-=(t<4.4?30:12)*abs(sin(t*4.4))
    if(t<1.7)front.push(...seq(4).map(i=>{const u=(t*.75+i/4)%1;return <text key={'n'+i} x={800-420*u} y={214-30*sin(u*8+i)-i*10} fontSize="46" fontWeight="900" fill="#7a4bd0" stroke="#fff" strokeWidth="7" paintOrder="stroke" opacity={Math.min(1,(1-u)*3)}>{i%2?'♪':'♫'}</text>}))
    playing()
  }
  if(p==='noboat'){
    const walk=e(4.35,1.35);cam=520*(1-walk);size=mix(210,SIZE,walk)
    x=mix(628,HOME,walk)-cam;right=t<4.35||t>5.72
    // 想到一艘船，泡泡破了；伸腳試試水，被魚咬住
    const boat=e(.9,.35)*(1-e(2.02,.12)),toe=span(2.35,2.8,.2),bite=t>=2.8&&t<3.9
    pose=t<1?'reach':t<2.05?'happy':t<2.35?'surprised':t<2.8?'sneak':bite?'kick':t<4.35?'cry':t<5.72?'walk':'idle'
    if(t<1)x+=6*sin(t*9);if(t>1&&t<2.05)y-=14*abs(sin(t*6));if(bite){y-=40*abs(sin((t-2.8)*8));r=9*sin(t*16)}
    if(t>4.35&&t<5.72)y-=step(11,8);r+=8*toe
    front.push(<Thought key="th" x={x+190} y={88} s={.94*boat} tx={x+52} ty={196}><At x={8*sin(t*3)} y={6} r={5*sin(t*4)}><path d="M-6 -46V14" stroke={ink} strokeWidth="6"/><path d="M0 -48Q46 -28 44 4H0Z" fill="#fff" stroke={ink} strokeWidth="5"/><path d="M-62 12H62Q50 44 32 44H-34Q-52 44 -62 12Z" fill="#e2703a" stroke={ink} strokeWidth="5" strokeLinejoin="round"/></At><path d="M-84 50q14 -10 28 0t28 0t28 0t28 0t28 0" stroke="#3eb6e2" strokeWidth="6" fill="none" strokeLinecap="round"/></Thought>,
      <Pop key="p" x={x+190} y={88} k={k(2.02,.45)} color="#fff"/>)
    if(t>=2.62&&t<4.5){const jump=k(2.62,.18),off=k(3.9,.55),fx=x+82,fy=y-58
      front.push(<Fish key="f" x={off>0?mix(fx,800-cam,off):mix(NEAR-cam+20,fx,jump)} y={off>0?mix(fy,380,off)-150*sin(PI*off):mix(372,fy,jump)} r={off>0?-420*off:20*sin(t*24)} s={90}/>,<Splash key="s1" x={NEAR-cam+24} y={360} k={k(2.6,.5)}/>,<Splash key="s2" x={800-cam} y={384} k={k(4.42,.6)}/>)}
    if(t<5)playing()
  }
  let flood=0
  if(p==='cross'){
    if(c==='水'){
      // 水一直來：把他抬到樹上，鏡頭拉遠；退了才掉下來，頭上還多一條魚
      zoom=1-.3*span(2.3,6.35,.8)
      const up=e(2.2,1.15),down=e(4.35,1.05);flood=up*(1-down)
      const level=mix(470,176,flood),ride=t>=2.42&&t<3.6,on=t>=3.6&&t<6.3,drop=k(6.3,.42)
      if(t>=1.95)hold=t<7.5?'plant':'hold'
      if(t>=2.2){pose=t<2.42?'surprised':ride?'slip':on?(t<4.6?'surprised':'scared'):t<7.1?'fall':t<7.5?'walk':'idle'
        const tx=TREE+4,ty=148
        if(t<3.6){const m=e(2.55,.95);x=mix(HOME,tx,m);y=Math.min(FOOT,mix(level+44,ty,k(3.2,.4)));r=9*sin(t*7)*(1-k(3.4,.2))}
        else if(on){x=tx+5*sin(t*3);y=ty+4*sin(t*6);r=5*sin(t*3)}
        else if(t<7.1){x=mix(tx,HOME+70,drop);y=mix(ty,FOOT,drop*drop)-60*sin(PI*drop);r=-20*sin(PI*drop)}
        else{x=mix(HOME+70,HOME,e(7.1,.4));right=t>=7.5;y-=t<7.5?step(12,8):0}}
      if(on)front.push(<Fish key="hat" x={x+10+4*sin(t*9)} y={y-196} r={16*sin(t*11)} s={78}/>)
      if(drop>0&&drop<1)front.push(<Fish key="hat" x={mix(TREE+14,NEAR+70,drop)} y={mix(-40,392,drop*drop)-70*sin(PI*drop)} r={300*drop} s={78}/>)
      if(t>=2.2&&t<3)front.push(<Splash key="s0" x={SPOT[0]} y={250} k={k(2.16,.7)} n={13} s={1.4}/>)
      front.push(<Puff key="u" x={HOME+70} y={FOOT} k={k(6.7,.6)}/>,<Splash key="s" x={NEAR+70} y={384} k={k(6.7,.6)}/>)
    }else{
      // 兩點落下，字變成雪花往河裡飄；跟過去看：河從近到遠結冰，跳起來的魚也凍住了
      const out=span(2.35,6.25,.95);ice=e(3.15,1.3);cam=300*out
      const wx=mix(HOME,664,out);x=wx-cam
      if(t>=1.95){hold=t<7.25?'plant':'hold';right=!(t>6.25&&t<7.2)
        pose=t<2.35?'surprised':t<3.3?'dash':t<4.3?'surprised':t<5.5?'kick':t<6.25?'happy':t<7.2?'dash':'idle'
        if(pose==='dash')y-=step(14,10);if(pose==='kick'){y-=8*abs(sin(t*10));front.push(<Pop key="k" x={x+92} y={388} k={((t-4.3)*2)%1} color="#7fd0f2"/>)}if(t>5.5&&t<6.25)y-=34*abs(sin((t-5.5)*8.4))}
      const cloud=span(change,4.1,.3);front.push(<g key="c" opacity={cloud}>{seq(16).map(i=>{const u=(t*.95+i/16)%1;return <At key={i} x={mix(SPOT[0]+16,820-cam,u)+30*sin(i*3)} y={mix(SPOT[1]-56,380,u*u)+30*cos(i*5)} r={t*90+i*30} s={.7+.5*(i%3)/2}><path d="M0 -15V15M-13 -7.5L13 7.5M-13 7.5L13 -7.5" stroke="#fff" strokeWidth="8" strokeLinecap="round"/><path d="M0 -15V15M-13 -7.5L13 7.5M-13 7.5L13 -7.5" stroke="#5fb6e6" strokeWidth="3" strokeLinecap="round"/></At>})}</g>)
      const jump=k(3,.62);if(t>=3)back.push(<Frozen key="f" x={828-cam} up={sin(PI/2*jump)} k={e(3.6,.25)} t={t}/>)
      if(t>2.3)back.push(<Splash key="s" x={828-cam} y={350} k={k(3,.6)}/>)
    }
  }
  if(p==='slide'){
    // 助跑、踩上冰、轉圈、一路滑到對岸，煞不住
    cam=HITCAM*e(.7,4.3);x=HOME-cam+(t<.9?300*k(0,.9)**2:300+336*(1-(1-k(.9,4.9))**1.35))
    pose=t<.95?'dash':t<2?'slip':t<3?'surprised':t<4.2?'slip':sin(t*3)>0?'scared':'surprised';if(t<.95)y-=step(15,12)
    const spin=t>2&&t<4.2?sin((t-2)*8.57+PI/2):1;w=t>2&&t<4.2?Math.max(.3,abs(spin)):w;right=spin>=0
    r=t>=.95?9*sin(t*7):0;y-=t>.95?6*abs(sin(t*9)):0
    front.push(...seq(5).map(i=>{const u=(t*2.4+i/5)%1;return t>.95&&<path key={'i'+i} d={`M${x-60-90*u} ${FOOT-4-i*3}l-20 ${-12-10*u}`} stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity={1-u}/>}),...seq(4).map(i=>t>1&&<path key={'v'+i} d={`M${x-128-i*13} ${236+i*36}h${-64-20*sin(t*9+i)}`} stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".9"/>))
    if(t>2)front.push(<Sweat key="w" x={x} y={170} t={t}/>)
    back.push(<Frozen key="f" x={828-cam} up={1} k={1} t={t}/>);playing(t>3.6)
  }
  if(p==='crash'){
    const hit=.52,upTo=e(hit,1),down=(i:number)=>k(3.3+i*.16,.6)
    cam=mix(HITCAM,LASTCAM,e(1,1.6))
    // 飛在天上時各佔一塊，誰的臉都不擋
    const start=HOME+636-HITCAM,sky:Point[]=[[160,268],[352,196],[520,272],[676,214]]
    const place=(i:number,from:number,to:number,ground:number):[number,number,number]=>{
      if(t<hit)return [from,ground,0]
      const [sx0,sy]=sky[i],d=down(i),fx=sx0+22*sin(t*2+i*2),fy=sy+18*sin(t*3+i)
      return d<=0?[mix(from,fx,upTo),mix(ground,fy,upTo)-60*sin(PI*upTo),(i%2?-1:1)*360*upTo+16*sin(t*3+i)*upTo]:[mix(fx,to,d),mix(fy,ground,d*d),16*sin(t*3+i)*(1-d)]
    }
    // 翻跟斗以肚子為軸，不然會一頭鑽進地裡
    const tumble=([px,py,q]:[number,number,number],s:number):[number,number,number]=>[px-.45*s*sin(q*PI/180),py-.45*s*(1-cos(q*PI/180)),q]
    const me=tumble(place(0,start+68*k(0,hit)**1.4,HOME,FOOT),SIZE);[x,y]=me;r=t<hit?8*sin(t*9):me[2]
    const air=(i:number)=>t>=hit&&down(i)<1
    pose=t<hit?'scared':air(0)?(sin(t*3)>0?'slip':'surprised'):t<4.7?'dizzy':t<5.6?'scared':'idle'
    const v=k(hit,3.2);hold=t<hit?'hold':t<5.6?(v<1?{x:mix(start+60,PEN[0],v)+90*sin(PI*v),y:mix(260,PEN[1],v)-170*sin(PI*v),r:180-(1-v)*1080}:'plant'):'hold'
    PALS.forEach((who,i)=>{const g=air(i+1),big=mix([176,158,172][i],PALSIZE[i],e(3.3+i*.16,.6)),pos=tumble(place(i+1,CAMP[i]-HITCAM,LINE[i],374),big)
      guests.push({who,pose:t<hit?(i%2?'scared':'surprised'):g?(sin(t*3+i*2)>0?'slip':'surprised'):t<4.8+i*.14?'dizzy':'angry',x:pos[0],y:pos[1]-(t>5&&!g?7*abs(sin(t*9+i)):0),size:big,r:t<hit?0:pos[2],right:t<hit?false:undefined})})
    front.push(<Pop key="p" x={start+120} y={280} k={k(hit,.6)}/>,...[HOME,...LINE].map((px,i)=><Puff key={'u'+i} x={px} y={i?378:FOOT} k={k(3.88+i*.16,.6)}/>))
    shake=10*span(hit,hit+.35,.1)+6*span(3.9,4.4,.1)
    if(t>4.8)front.push(<Sweat key="w" x={x+18} y={172} t={t}/>)
  }
  if(p==='last'){
    cam=LASTCAM
    const mad=t<change
    let pals:Guest[]=PALS.map((who,i)=>({who,pose:mad?'angry':'surprised',x:LINE[i],y:374-(mad?7*abs(sin(t*9+i)):0),size:PALSIZE[i]}))
    if(t>=1.95)hold='plant'
    if(c==='友'){
      // 又落下來，字長出兩隻大手，把大家抱成一團
      const reach=e(change,.7),pull=e(2.7,.8),tight=t>3.4?1:0,bob=8*abs(sin(t*4.6))
      inkO=1;inkS=1+.12*a(1.86,.3)+.06*sin(t*5)*tight-.24*pull;inkR=0;rise=86*pull
      x=mix(HOME,372,pull);if(t>=1.95){pose=t<2.6?'surprised':t<3.3?'reach':sin(t*3)>0?'hug':'laugh';y-=tight*bob;r=tight*4*sin(t*4.6)}
      const spots:Point[]=[[486,392],[590,392],[668,384]]
      pals=pals.map((g,i)=>({...g,pose:mad?g.pose:t<2.7?'surprised':t<3.5?'slip':(sin(t*3+i*1.4)>-.2?['laugh','happy','laugh']:['hug','hug','hug'])[i],x:mix(LINE[i],spots[i][0],pull),y:(mad?g.y!:mix(374,spots[i][1],pull))-tight*8*abs(sin(t*4.6+i+1)),size:mix(PALSIZE[i],[190,176,206][i],pull),r:tight*4*sin(t*4.6+i)}))
      const arm=(d:number)=>{const ex=mix(SPOT[0]+d*60,d<0?mix(210,320,pull):mix(790,706,pull),reach),ey=mix(230,326,reach),path=`M${SPOT[0]+d*46} ${190-rise*.7}Q${ex+d*70} ${200-rise*.3} ${ex} ${ey}`;return <g key={'a'+d}>
        <path d={path} fill="none" stroke="#fff" strokeWidth="34" strokeLinecap="round"/><path d={path} fill="none" stroke="#ff6a28" strokeWidth="23" strokeLinecap="round"/>
        <g transform={`translate(${ex} ${ey}) rotate(${-d*30}) scale(${-d} 1)`}><path d="M-20 -22Q10 -36 26 -18Q36 -16 34 -6Q42 0 34 8Q34 18 22 18Q4 32 -18 18Z" fill="#fff" stroke={ink} strokeWidth="5" strokeLinejoin="round"/><path d="M12 -8h22M12 6h20" stroke={ink} strokeWidth="4" strokeLinecap="round"/></g></g>}
      if(reach>0)front.push(...sides.map(arm))
      // 愛心從後面冒上來，不蓋到臉
      if(t>3.5)back.push(...seq(10).map(i=>{const u=(t*.42+i/10)%1;return <Heart key={'h'+i} x={190+(i*83)%620+18*sin(t*3+i)} y={350-330*u} s={(.8+.4*(i%3)/2)*sin(PI*u)} r={14*sin(t*4+i)}/>}))
      if(t>3.35)front.push(<Pop key="p" x={510} y={290} k={k(3.35,.6)} color="#ff9ab0"/>)
    }
    if(c==='餅'){
      const down=k(2.2,.36),land=t>=2.56,n=t<3.3?0:Math.min(14,1+Math.floor((t-3.3)/.25)),done=t>6.75,m=abs(sin(t*10))
      const CX=536
      front.push(<g key="c" transform={`translate(${CX} ${mix(-60,FOOT+6,down*down)}) rotate(${land?3*sin(t*12)*(1-k(2.56,.7)):0}) scale(${land?1+.1*a(2.56,.3):1} ${land?1-.1*a(2.56,.3):1})`}>{t>=2.2&&n<14&&<Bitten spots={COOKIE} n={n}><Cookie/></Bitten>}</g>,<Puff key="u" x={CX} y={FOOT} k={k(2.56,.7)} n={9}/>)
      shake=land?9*(1-k(2.56,.4)):0
      if(t>=1.95){x=mix(HOME,done?300:372,e(2.7,.5));pose=t<2.7?'surprised':t<3.3?'drool':done?'full':m>.45?'eat':'happy';y=FOOT-(land&&!done&&t>3.3?9*m:0);r=t>3.3&&!done?6*m:0}
      const at:Point[]=[[done?480:470,done?392:168],[done?590:600,done?392:170],[done?706:716,384]]
      pals=pals.map((g,i)=>{const hop=k(2.6+i*.1,.55),fall=k(6.1+i*.1,.45),air=i<2;return {...g,who:PALS[i],pose:t<2.56?g.pose:t<3.3?'drool':done?'full':m>.45===(i%2===0)?'eat':'happy',size:mix(PALSIZE[i],[164,150,196][i],hop),right:i===0&&!done&&t>2.56,
        x:mix(LINE[i],at[i][0],hop),y:mix(g.y!,air?mix(168,FOOT,fall*fall):384,hop)-110*sin(PI*hop)*(air?1:.2)-(t>3.3&&!done?8*m:0),r:done?3*sin(t*4+i):t>3.3?5*sin(t*10+i):0}})
      if(t>3.3&&n<14)front.push(...seq(9).map(i=>{const u=(t*1.5+i/9)%1;return <circle key={'k'+i} cx={CX+(i-4)*30*(1+.5*u)} cy={250-36*sin(u*3)+150*u*u} r={8*(1-u*.6)} fill="#e9a94f" stroke="#8a4b22" strokeWidth="3"/>}))
      if(done)front.push(...seq(9).map(i=><circle key={'k'+i} cx={372+i*40} cy={418+i%3*8} r={5+i%3} fill="#e9a94f" stroke="#8a4b22" strokeWidth="2.5"/>))
    }
    if(c==='球'){
      // 開頭是自己丟、自己接；這次丟出去，有人接了
      const begin=2.75,beat=.72,n=Math.floor((t-begin)/beat),u=clamp((t-begin)/beat-n),order=[0,1,2,3,2,1],px=[372,500,612,716]
      const from=order[((n%6)+6)%6],to=order[(((n+1)%6)+6)%6],grow=e(change,.35),play=t>=begin,big=Math.max(0,sin(PI*u))
      const top=190,bx=play?mix(px[from],px[to],u):mix(SPOT[0],px[0],e(2.35,.4)),by=play?top-118*big:mix(SPOT[1],top,e(2.35,.4))
      front.push(<At key="b" x={bx} y={by} w={play?1+.16*(1-Math.min(1,big*4)):1} h={play?1-.16*(1-Math.min(1,big*4)):1}><Art name="⚽" x={0} y={0} r={t*200} size={150*grow}/></At>)
      const near=(i:number)=>play&&(i===from&&u<.4||i===to&&u>.62),come=e(2.2,.5)
      if(t>=1.95){x=mix(HOME,px[0]-28,come);pose=t<2.6?'surprised':near(0)?'jump':sin(t*4)>0?'laugh':'happy';y=FOOT-(near(0)?30*abs(sin(t*9)):t>2.6?10*abs(sin(t*6)):0);size=mix(SIZE,214,come)}
      pals=pals.map((g,i)=>({...g,pose:t<2.3?g.pose:near(i+1)?'jump':sin(t*4+i*2)>0?'laugh':'happy',x:mix(LINE[i],px[i+1],come),y:mix(g.y!,384-(near(i+1)?32*abs(sin(t*9)):8*abs(sin(t*6+i))),come),size:mix(PALSIZE[i],[184,166,188][i],come),right:i===0&&!mad}))
    }
    guests.push(...pals)
  }

  const dir=right?1:-1,g=GRIP[pose]??[.25,.6],hand:Point=[x-dir*(g[0]-.5)*size,y+(g[1]-.953)*size]
  let brush:ReactNode=null
  /** 筆尖在 tip、筆桿朝著手；u 0→1 從立在手邊移過去 */
  const aimed=(tip:Point,u:number)=>{const bx=mix(PEN[0],tip[0],u),by=mix(PEN[1],tip[1],u),ang=Math.atan2(hand[0]-bx,-(hand[1]-by))*180/PI;return <Brush x={bx} y={by} r={mix(180,ang<0?ang+360:ang,u)}/>}
  if(hold==='plant')brush=<Brush x={PEN[0]-cam*(p==='cross'?1:0)} y={PEN[1]} r={180}/>
  else if(hold==='hold'){
    // 站著時立在手邊；跑起來扛在肩上往後斜。筆桿不插進地裡
    const lean=(pose==='idle'?0:pose==='dash'?-30:pose==='walk'?-12:-8)*dir*PI/180,low=(y+6-hand[1])/cos(lean),grab=Math.max(134,238-low)
    brush=<Brush x={hand[0]+8*dir+grab*sin(lean)} y={pose==='idle'?y-252:hand[1]-grab*cos(lean)} r={180+lean*180/PI}/>
  }else if(hold==='write')brush=aimed(data&&list.length?penTip(data,list,Math.max(W0,t),W0,W1):SPOT,e(.06,.26)*(1-e(W0+W1+.06,.22)))
  else if(typeof hold==='object')brush=hold.r===undefined?aimed([hold.x,hold.y],hold.u??1):<Brush x={hold.x} y={hold.y} r={hold.r}/>
  return <g transform={`translate(${400+shake*sin(t*53)} ${450+shake*cos(t*47)}) scale(${zoom}) translate(-400 -450)`}>
    <Place cam={cam} t={t} night={night} ice={ice} sun={sun}/>
    {back}
    {word&&inkO>0&&<InkChar data={data} list={list} part={part} t={t} at={W0} dur={W1} glow={part.length?0:glow} s={inkS} o={inkO} r={inkR} rise={rise}/>}
    {guests.map((q,i)=><Shadow key={'s'+i} x={q.x} rx={48*clamp(1-(374-(q.y??FOOT))/260)} y={['river','noboat','slide','crash','last'].includes(p)?379:FOOT+3}/>)}
    {guests.map(q=><Actor key={q.who} {...q}/>)}
    <Shadow x={x} rx={62*clamp(1-(FOOT-y)/260)*(size/SIZE)} y={FOOT+3}/>
    {brush}
    <Actor who="rex" pose={pose} x={x} y={y-24*pulse} r={r+7*pulse} h={h} w={w} size={size} right={right}/>
    {flood>0&&<Flood t={t} k={flood}/>}
    {front}
    {dim>0&&<rect {...ALL} fill="#120f3a" opacity={dim}/>}
    {pulse>0&&<Pop x={x} y={250} k={pulse}/>}
    {hits>0&&hits%3===0&&pulse>0&&seq(7).map(i=><circle key={'h'+i} cx={x+150*pulse*cos(i*.9)} cy={240+130*pulse*sin(i*.9)} r={(12+i%3*6)*pulse} fill="#2b2340"/>)}
  </g>
}
/** 跳出水面的魚，結冰時連水花一起凍住：up 是跳多高，k 是凍住了沒 */
function Frozen({x,up,k,t}:{x:number;up:number;k:number;t:number}){
  const y=mix(392,268,up)
  return <g><path d={`M${x-34} 372Q${x-16} ${mix(372,330,up)} ${x-26} ${y+34}Q${x} ${y+14} ${x+26} ${y+34}Q${x+16} ${mix(372,330,up)} ${x+34} 372Z`} fill={k>0?'#c9f2ff':'#8fdcf5'} stroke="#5fb6e6" strokeWidth="5" strokeLinejoin="round" opacity={up}/>
    <Fish x={x} y={y} r={k>0?20:-30+50*up+10*sin(t*20)} s={92}/>
    {k>0&&<g transform={`translate(${x} ${y}) scale(${k})`}><rect x="-58" y="-50" width="116" height="104" rx="20" fill="#c9f2ff" opacity=".5"/><rect x="-58" y="-50" width="116" height="104" rx="20" fill="none" stroke="#5fb6e6" strokeWidth="6"/><path d="M-40 -30l24 -10M-42 -8l10 -5" stroke="#fff" strokeWidth="7" strokeLinecap="round"/></g>}
  </g>
}
/** 淹上來的水：k 0→1 是淹多高 */
function Flood({t,k}:{t:number;k:number}){
  const y=mix(476,196,k),wave=(d:number)=>'M-420 '+(y+d)+seq(17).map(i=>`q48 ${-26+10*sin(t*6+i+d)} 96 0`).join('')
  return <g><path d={wave(0)+'V620H-420Z'} fill="#3eb6e2" opacity=".86"/><path d={wave(0)} fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round"/><path d={wave(34)} fill="none" stroke="#a9e6ff" strokeWidth="6" strokeLinecap="round" transform={`translate(${-20*sin(t*3)} 0)`}/></g>
}

export const reels:Reel[]=[{
  id:'writefriend',Scene:WriteFriend,hero:'小恐龍',thirdTap:poof,quickReturn:true,
  spots:{大:SPOT,犬:[517,183],目:[496,207],日:SPOT,水:SPOT,冰:[476,206],友:[508,217],餅:[481,197],球:[479,203]},
  pieces:{目:[[3]],犬:[[3]]},
}]
