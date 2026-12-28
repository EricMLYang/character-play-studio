import {useId,type ReactNode} from 'react'
import {Art,At,Gust,Pop,ink,seq,sin,cos,PI,abs,timing,type Point,type Reel,type Shot} from './ReelKit'
import {Crew,Glow,Impact,Ink,Speed,Tile,Water,GROUND,clamp,mix,poses,shake,stop,track} from './CrewKit'
import {swipe} from '../../anim/shape'
import {splash} from '../../lib/sfx'

// 《海不見了》：大場面的水。整片海由一個數值 sea 控制（1 滿、0 乾掉露出海底），
// 海在後面、沙灘在前面；大浪象站右邊往左噴，魚在左邊，偷字怪的石頭也在左邊。
/** 大浪象、偷字怪平常的大小；大浪象每一段開頭結尾都站在 EX */
const EL=310,TH=300,EX=620
/** 停在天上的那團水 */
const MASS={x:330,y:94,rx:222,ry:86}
/** 石頭（偷字怪站的）、石頭前面的水池、裝著海的布袋 */
const ROCK={x:205,top:300},POOL={x:325,y:410,rx:220,ry:33},SACK={x:84,y:442,size:178}
/** 偷字怪化到最小、像一顆球 */
const TINY=172
/** 大浪剛退、海還沒回來的時候，後面只剩一小片水 */
const LAKE=.3
type Act={pose:string;since:number}
type P={t:number;power:number;pulse:number;hits:number}
const still=(pose:string):Act=>({pose,since:9})

function Cam({z=1,x=400,y=225,r=0,children}:{z?:number;x?:number;y?:number;r?:number;children:ReactNode}){
  return <g transform={`translate(400 225) rotate(${r}) scale(${z}) translate(${-x} ${-y})`}>{children}</g>
}
const rgb=(a:string,b:string,u:number)=>{const p=(s:string,i:number)=>parseInt(s.slice(i,i+2),16),k=clamp(u);return `rgb(${[1,3,5].map(i=>Math.round(mix(p(a,i),p(b,i),k))).join(',')})`}
/** 鼻口在哪裡（腳底在 x、y）：每個姿勢的鼻子不一樣長 */
const NOSE:Record<string,Point>={idle:[-.27,-.51],blast:[-.41,-.455],spout:[-.12,-.79],frozen:[-.32,-.47],inhale:[-.32,-.55],reach:[-.27,-.5]}
const nose=(pose:string,x:number,y=GROUND,s=EL):Point=>{const n=NOSE[pose]??NOSE.idle;return [x+n[0]*s,y+n[1]*s]}

// ── 海 ───────────────────────────────────────────────
/** 一條起伏的水面 */
const crest=(y:number,a:number,t:number,q:number)=>'M'+seq(54).map(i=>{const x=-900+i*50;return `${x} ${(y+a*sin(x*.013+t*1.7+q)+a*.5*sin(x*.031-t*2.3+q*2)).toFixed(1)}`}).join('L')
/** 後面那片海：sea 1 滿到地平線、0 全乾。glow 是海剛回來時一圈一圈的亮光 */
function Sea({t,k,glow=0,dusk=0}:{t:number;k:number;glow?:number;dusk?:number}){
  const id=useId()
  if(k<=.01)return null
  const top=mix(300,204,k),low=mix(304,352,Math.min(1,k*1.25)),cy=(top+low)/2,rx=130+1900*k**1.8,cx=mix(330,400,k)
  const deep=['#1550a8','#1c6cc8','#2387dc','#2fa3e8','#48c0ee','#7fdfec'],warm=['#5b3a94','#9a4a9c','#d9627f','#f08a62','#f8b06a','#ffd890']
  return <g><clipPath id={id}><ellipse cx={cx} cy={cy} rx={rx} ry={(low-top)/2}/></clipPath>
    <g clipPath={`url(#${id})`}>
      <rect x="-900" y={top-4} width="2600" height={low-top+8} fill={rgb(deep[0],warm[0],dusk)}/>
      {deep.slice(1).map((c,i)=>{const u=((i+1)/6)**1.35,y=mix(top,low,u),a=1.5+i*1.5
        return <g key={i}><path d={crest(y,a,t,i*1.9)+`L1750 ${low+20}L-900 ${low+20}Z`} fill={rgb(c,warm[i+1],dusk)}/>
          {seq(13).map(j=>{const w=(20+i*15)*(.7+j*.37%.6),x=((j*211+i*97+t*(9+i*7)*(i%2?1:-1))%2400+2400)%2400-800,yy=y+5+i*1.8+a*sin(x*.013+t*1.7+i*1.9)
            return <path key={j} d={`M${x-w} ${yy}q${w*.5} ${-3-i*1.6} ${w} 0t${w} 0`} fill="none" stroke="#fff" strokeWidth={1.8+i*.95} strokeLinecap="round" opacity={.55+.08*i}/>})}</g>})}
      {glow>0&&seq(16).map(i=><At key={i} x={i*131%840-20} y={mix(top+6,low-8,(i*.37)%1)} s={glow*(.5+.5*sin(t*4+i*1.9))*(.5+(i*.37)%1*.7)} r={t*30}><path d="M0 -20L5 -5L20 0L5 5L0 20L-5 5L-20 0L-5 -5Z" fill="#fff"/></At>)}
    </g>
    <ellipse cx={cx} cy={cy} rx={rx} ry={(low-top)/2} fill="none" stroke="#fff" strokeWidth={k>.96?0:5} opacity=".85"/>
  </g>
}
/** 沖上沙灘的那一片薄水：k 0→1 沖到多前面，邊邊一串白泡泡 */
function Wash({t,k}:{t:number;k:number}){
  if(k<=.01)return null
  const edge=(x:number)=>344+k*66+7*sin(x*.02+t*1.4)+5*sin(x*.047-t)
  const pts=seq(41).map(i=>-300+i*35)
  return <g><path d={`M-300 338H1100V${edge(1100)}${pts.slice().reverse().map(x=>`L${x} ${edge(x).toFixed(1)}`).join('')}Z`} fill="#8fe6ee" opacity=".88"/>
    <path d={`M${pts.map(x=>`${x} ${(edge(x)-16*k).toFixed(1)}`).join('L')}`} stroke="#dffbff" strokeWidth="4" fill="none" strokeDasharray="60 46"/>
    {pts.map((x,i)=><circle key={i} cx={x} cy={edge(x)} r={(7+i*7%5*2)*Math.min(1,k*2)} fill="#fff" stroke="#bfeaf4" strokeWidth="2"/>)}</g>
}
/** 沉船：半截埋在沙裡，圓窗後來有魚住 */
const Ship=({x,y,s=1,r=-9}:{x:number;y:number;s?:number;r?:number})=><At x={x} y={y} s={s} r={r}><g stroke="#4c2f28" strokeWidth="5" strokeLinejoin="round">
  <path d="M4 -52L12 -150" strokeWidth="11" strokeLinecap="round"/><path d="M14 -142Q62 -128 58 -74L34 -84L12 -66Z" fill="#efe3c4"/>
  <path d="M-104 -56Q-60 -40 0 -44T96 -70Q92 -8 52 12H-62Q-96 -10 -104 -56Z" fill="#a8693f"/><path d="M-100 -38Q-50 -22 6 -26T92 -48M-88 -16Q-40 -4 10 -8T76 -22" fill="none" stroke="#7a4730"/>
  {[-56,-8,42].map((a,i)=><circle key={a} cx={a} cy={-20-(i===2?5:0)} r="11" fill="#3b2a4a" stroke="#e8b45a"/>)}</g></At>
/** 海草：乾掉的時候垂下來 */
const Weed=({x,y,s=1,t,dry=0,c='#2f9e6b'}:{x:number;y:number;s?:number;t:number;dry?:number;c?:string})=><At x={x} y={y} s={s}>{[-1,0,1].map(d=>{const w=10*sin(t*2+x+d),h=mix(86-abs(d)*18,34,dry),b=d*18+dry*(d<0?-34:36)
  return <path key={d} d={swipe([{x:d*8,y:4},{x:d*10-w,y:-h*.4},{x:d*13+w+b*.5,y:-h*(1+.2*dry)},{x:d*14-w*.5+b,y:-h*(1-.3*dry)}],19,true)} fill={c} stroke="#1f6b4a" strokeWidth="3"/>})}</At>
const Coral=({x,y,s=1,c='#ff7d8e'}:{x:number;y:number;s?:number;c?:string})=><At x={x} y={y} s={s}><g fill="none" strokeLinecap="round" strokeLinejoin="round">{([['#8f3352',21],[c,13]] as [string,number][]).map(([k,w])=><path key={k} d="M0 0V-54M0 -18Q-30 -20 -30 -48M0 -28Q28 -30 26 -62M-30 -40Q-44 -44 -44 -60M26 -48Q42 -50 42 -66" stroke={k} strokeWidth={w}/>)}</g></At>
const Star5=({x,y,s=1,r=0}:{x:number;y:number;s?:number;r?:number})=><At x={x} y={y} s={s} r={r} h={.62}><path d="M0 -24L7 -8L24 -7L11 5L15 22L0 12L-15 22L-11 5L-24 -7L-7 -8Z" fill="#ff9a4a" stroke="#b5541e" strokeWidth="4" strokeLinejoin="round"/></At>
/**
 * 整個海邊：天、雲、遠山、海、海底（沉船、珊瑚、海草、貝殼）、前面的沙灘。
 * bed 是走到海底上（前面的地也是海底的沙）；pan 是鏡頭往左跑了多少（大浪那一段）；sun=false 不畫太陽
 */
function Shore({t,sea=1,wash=0,glow=0,bed=false,pan=0,sun=true,dusk=0,home=0,worry=false}:{t:number;sea?:number;wash?:number;glow?:number;bed?:boolean;pan?:number;sun?:boolean;dusk?:number;home?:number;worry?:boolean}){
  const id=useId(),dry=clamp(1-sea*1.6),near=(w:number,span:number,v:number)=>((w+pan*v)%span+span)%span
  const sandA=bed?'#e7c485':'#ffe3a6',sandB=bed?'#cfa262':'#f6c878'
  return <>
    <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="-900" x2="0" y2="215"><stop stopColor="#1d2f86"/><stop offset=".5" stopColor={rgb('#2f7ddd','#6a3f9c',dusk)}/><stop offset=".82" stopColor={rgb('#69cdfa','#f0708a',dusk)}/><stop offset="1" stopColor={rgb('#e6faff','#ffd27a',dusk)}/></linearGradient>
      <linearGradient id={id+'b'} x2="0" y2="1"><stop stopColor="#b98a58"/><stop offset=".45" stopColor="#d0a066"/><stop offset="1" stopColor="#e7c485"/></linearGradient></defs>
    <rect x="-900" y="-1500" width="2600" height="1800" fill={`url(#${id})`}/>
    {sun&&<><circle cx="706" cy="66" r="62" fill="#fff6c4" opacity=".45"/><circle cx="706" cy="66" r="44" fill="#fff0a0"/></>}
    {seq(7).map(i=><At key={i} x={near(i*300,2100,.15)-600+16*sin(t*.4+i)} y={44+i*41%92} s={.55+.13*(i%3)}><path d="M-84 0Q-85 -34 -50 -28C-40 -77 32 -74 39 -29Q90 -41 89 0Z" fill="#fff" opacity=".92"/></At>)}
    <path d="M-900 208Q-560 176 -300 200T60 194T330 205T640 190T960 202T1700 196V240H-900Z" fill={rgb('#8fd3c4','#a0588c',dusk)} transform={`translate(${pan*.05%200} 0)`}/>
    <path d="M-900 206H1700V372H-900Z" fill={`url(#${id}b)`}/>
    <path d="M-900 206H1700V214H-900Z" fill="#efd6a0"/>
    {[[232,120],[256,300],[286,80],[312,420],[330,200]].map(([y,x],i)=><path key={i} d={seq(8).map(j=>`M${near(x+j*330,2640,.8)-900} ${y}q34 ${-5-i} 68 0t68 0`).join('')} stroke="#a87a4a" strokeWidth={2.5+i*.8} fill="none" strokeLinecap="round" opacity=".6"/>)}
    {seq(3).map(n=>{const o=near((n-1)*1500+600,4500,1)-600;return <g key={n} transform={`translate(${o} 0)`}>
      <Ship x={176} y={286} s={.92}/><Coral x={330} y={262} s={.62}/><Coral x={736} y={318} s={.9} c="#ffa24d"/><Weed x={392} y={300} s={.85} t={t} dry={dry}/><Weed x={52} y={318} s={1} t={t} dry={dry} c="#45b36b"/><Weed x={642} y={276} s={.7} t={t} dry={dry}/>
      <Art name="🐚" x={474} y={306} size={36} r={-12}/><Star5 x={566} y={326} s={.8} r={12}/><Star5 x={262} y={330} s={.62}/><Art name="prop:chest" x={540} y={258} size={54}/><Weed x={960} y={300} s={.9} t={t} dry={dry}/><Coral x={1100} y={300} s={.9}/><Art name="prop:rock" x={1260} y={284} size={110}/>
    </g>})}
    <Sea t={t} k={sea} glow={glow} dusk={dusk}/>
    {home>0&&<Homes t={t} k={home} worry={worry}/>}
    <path d="M-900 352Q-500 340 -100 351T400 346T900 352T1700 348V900H-900Z" fill={sandA}/>
    <path d="M-900 416Q-400 398 0 414T520 404T1100 418T1700 410V900H-900Z" fill={sandB} opacity=".55"/>
    {!bed&&<path d="M-900 352Q-500 340 -100 351T400 346T900 352T1700 348" fill="none" stroke={sea>.5?'#fff':'#fff3cf'} strokeWidth="7"/>}
    {seq(26).map(i=>{const x=near(i*137,2600,1)-900;return <ellipse key={i} cx={x} cy={364+i*29%80} rx={3+i%3*2} ry={2+i%2} fill={bed?'#a87a4a':'#d9a45a'} opacity=".7"/>})}
    {bed&&<><path d={seq(9).map(i=>`M${near(i*300,2700,1)-900} ${372+i*31%64}q30 -9 60 0t60 0`).join('')} stroke="#b88a52" strokeWidth="5" fill="none" strokeLinecap="round"/>{seq(4).map(i=><Star5 key={i} x={near(i*650+540,2600,1)-900+0} y={434} s={.95} r={i*20}/>)}</>}
    <Wash t={t} k={wash}/>
  </>
}
/** 回到家的魚：沉船的窗戶、桅杆旁邊、水面上探出頭 */
function Homes({t,k,worry}:{t:number;k:number;worry:boolean}){
  return <g opacity={k}>{([['yellow',196,258,.42],['pink',398,276,.46],['big',470,300,.68],['orange',536,284,.5]] as [Kind,number,number,number][]).map(([kind,x,y,s],i)=>{const up=26*abs(sin(t*2.2+i*1.7))
    return <g key={kind}><Fish kind={kind} x={x} y={y+30-up} s={s} mood={worry?'o':'joy'} arm={.6+.4*sin(t*9+i)} t={t+i} seat={false}/><ellipse cx={x} cy={y+26} rx={58*s+12} ry={26*s+5} fill="#2f9fe4"/><path d={`M${x-54*s-10} ${y+14}q${27*s+5} -9 ${54*s+10} 0t${54*s+10} 0`} stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round"/></g>})}</g>
}

// ── 魚 ───────────────────────────────────────────────
type Kind='pink'|'orange'|'big'|'yellow'
type Mood='daze'|'o'|'joy'|'sad'|'shut'
const SKIN:Record<Kind,[string,string,string]>={pink:['#ff9ec2','#ffe3ee','#e8619a'],orange:['#ff9233','#ffe2b0','#e0601c'],big:['#35c3b0','#d8fbe6','#138a86'],yellow:['#ffd23e','#fff6c8','#e79a1c']}
/** 坐著的魚：身體往下收窄，分叉的尾巴攤在前面當腳。(x,y) 是屁股；arm 鰭舉多高（-1 垂著～1 舉高）；高大約 112×s */
function Fish({kind,x,y,s=1,mood='daze',arm=-.6,look=0,r=0,t,seat=true,kick=0,squash=0,wet=0,fan=false}:{kind:Kind;x:number;y:number;s?:number;mood?:Mood;arm?:number;look?:number;r?:number;t:number;seat?:boolean;kick?:number;squash?:number;wet?:number;fan?:boolean}){
  const [body,belly,fin]=SKIN[kind],b=.025*sin(t*3.6+x*.05)-squash,wide=mood==='o'||mood==='sad',blink=mood==='daze'&&(t*.55+x*.013)%1<.06,w=1/Math.max(.8,s)
  const lip=mix(0,1,kind==='yellow'?.3:kind==='pink'?.2:0),lips=rgb('#ff8a9a','#ffb35c',lip)
  return <><At x={x} y={y} s={s} r={r} w={1-b} h={1+b}><g stroke={ink} strokeWidth={4*w} strokeLinejoin="round" strokeLinecap="round">
    {/* 背鰭：從頭頂往後翹，一根一根的骨 */}
    <path d={`M-22 -94Q-20 -126 4 -${133+2*sin(t*4)}Q2 -122 15 -127Q14 -116 26 -116Q22 -106 30 -98L8 -88Z`} fill={fin}/><path d="M-10 -100L-2 -120M4 -100L12 -117M16 -98L22 -110" strokeWidth={2.5*w} fill="none" opacity=".55"/>
    <path d="M0 -108C28 -108 45 -88 45 -60C45 -34 26 -18 15 -4H-15C-26 -18 -45 -34 -45 -60C-45 -88 -28 -108 0 -108Z" fill={body}/>
    <path d="M0 -50C20 -50 30 -42 29 -34C26 -22 15 -12 11 -5H-11C-15 -12 -26 -22 -29 -34C-30 -42 -20 -50 0 -50Z" fill={belly} stroke="none"/>
    <path d="M-16 -31q5 7 10 0q5 7 10 0q5 7 10 0M-10 -20q5 6 10 0q5 6 10 0" stroke={fin} strokeWidth={2.6*w} fill="none" opacity=".7"/>
    {kind==='yellow'&&<path d="M-43 -72Q-32 -66 -29 -78M43 -72Q32 -66 29 -78M-43 -50Q-34 -46 -31 -54M43 -50Q34 -46 31 -54" stroke={fin} strokeWidth={6*w} fill="none"/>}
    {kind==='big'&&[[-30,-90],[29,-93],[-37,-46],[38,-44],[20,-101]].map(([a,c],i)=><circle key={i} cx={a} cy={c} r={3.5+i%2*2} fill={fin} stroke="none"/>)}
    {kind==='orange'&&<path d="M-15 -106Q0 -92 15 -106Q0 -110 -15 -106Z" fill="#fff" stroke="none"/>}
    {[-1,1].map(d=><At key={d} x={d*41} y={-50} r={d*(-64*arm+12*sin(t*(kick?20:3)+d))}><path d={`M0 -8Q${d*14} -22 ${d*30} -17Q${d*25} -9 ${d*34} -4Q${d*26} 2 ${d*31} 11Q${d*14} 14 0 8Z`} fill={fin}/><path d={`M${d*5} -3L${d*23} -11M${d*6} 1L${d*25} -3M${d*5} 4L${d*21} 6`} strokeWidth={2.4*w} opacity=".5"/>{fan&&d>0&&<image href="/props/palm-fan.png" x="4" y="-78" width="84" height="84"/>}</At>)}
    {/* 尾巴：一整片分兩叉 */}
    <At x={0} y={-4} r={kick*26*sin(t*22)} h={seat?1:1.5}><path d={`M-15 -3Q0 -9 15 -3Q34 -10 53 ${-3+3*sin(t*3)}Q44 4 49 15Q22 18 0 8Q-22 18 -49 15Q-44 4 -53 ${-3-3*sin(t*3)}Q-34 -10 -15 -3Z`} fill={fin}/><path d="M-20 4L-40 8M-22 0L-43 1M20 4L40 8M22 0L43 1" strokeWidth={2.4*w} opacity=".5"/></At>
    {[-1,1].map(d=>mood==='joy'||mood==='shut'||blink?<path key={'e'+d} d={mood==='joy'?`M${d*19-10} -78q10 -14 20 0`:`M${d*19-10} -81q10 9 20 0`} fill="none" strokeWidth={5*w}/>
      :<g key={'e'+d}><circle cx={d*19} cy="-81" r={wide?16:14} fill="#fff"/><circle cx={d*19+look*6+(mood==='daze'?d*2.5:0)} cy={mood==='daze'?-77:-81} r={wide?5.5:6.5} fill={ink} stroke="none"/>
        {mood==='daze'&&<path d={`M${d*19-14} -81a14 14 0 0 1 28 0Z`} fill={body}/>}{mood==='sad'&&<path d={`M${d*19-d*13} -103L${d*19+d*9} -96`} strokeWidth={5*w}/>}</g>)}
    {/* 魚嘴：厚厚的兩片嘴唇 */}
    {mood==='o'?<><ellipse cy="-57" rx="12" ry="11" fill={lips}/><ellipse cy="-57" rx="6" ry="6.5" fill="#7a1f3c" strokeWidth={2.5*w}/></>:mood==='joy'?<path d="M-15 -64Q0 -58 15 -64Q12 -43 0 -43T-15 -64Z" fill="#8d2446"/>:mood==='sad'?<path d="M-14 -51Q-7 -63 0 -58Q7 -63 14 -51Q0 -56 -14 -51Z" fill={lips}/>:<><ellipse cy="-55" rx="12" ry="5" fill={lips}/><ellipse cy="-61" rx="10" ry="4.5" fill={lips}/></>}
    {[-1,1].map(d=><ellipse key={'c'+d} cx={d*33} cy="-64" rx="6" ry="4.5" fill="#ff6f86" opacity=".6" stroke="none"/>)}
    {mood==='sad'&&<path d={`M34 ${-70+18*((t*.8)%1)}q7 10 0 13q-7 -3 0 -13Z`} fill="#8fdcff" strokeWidth={2*w}/>}
  </g>{wet>0&&seq(6).map(i=>{const u=(t*.9+i/6)%1;return <circle key={i} cx={(i-2.5)*15+4*sin(t*4+i)} cy={-100+70*u*(i%2?1:.6)} r={(6+i%3*3)*wet} fill="#fff" stroke="#9adcf2" strokeWidth="2" opacity=".95"/>})}</At></>
}
/** 卡住的大魚：只看得到圓圓的屁股和一直甩的尾巴。(x,y) 是洞口 */
function Butt({x,y,s=1,t,push=0}:{x:number;y:number;s?:number;t:number;push?:number}){
  const [body,belly,fin]=SKIN.big,a=16*sin(t*(t<5?13:6))
  return <At x={x} y={y} s={s} r={5*sin(t*9)} w={1+.1*push} h={1-.14*push}><g stroke={ink} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
    {[-1,1].map(d=><At key={d} x={d*52} y={-14} r={d*(-18+22*sin(t*16+d))}><path d={`M0 -9Q${d*16} -24 ${d*34} -18Q${d*28} -8 ${d*37} -2Q${d*28} 4 ${d*32} 13Q${d*14} 15 0 8Z`} fill={fin}/></At>)}
    <At x={0} y={-92} r={a}><path d={`M-13 16Q-9 -8 -16 -22Q-52 -26 -58 -52Q-30 -56 0 -34Q30 -56 58 -52Q52 -26 16 -22Q9 -8 13 16Z`} fill={fin}/><path d="M-14 -30L-40 -43M-8 -26L-30 -34M14 -30L40 -43M8 -26L30 -34" strokeWidth="2" opacity=".5" fill="none"/></At>
    <path d="M-58 4C-64 -40 -44 -76 -16 -88Q0 -94 16 -88C44 -76 64 -40 58 4Z" fill={body}/><path d="M0 -84Q-3 -62 1 -44" fill="none"/>
    {[[-36,-46],[-42,-22],[35,-50],[43,-20],[26,-28]].map(([c,d],i)=><circle key={i} cx={c} cy={d} r={4+i%2*3} fill={fin} stroke="none"/>)}<path d="M-28 -66Q-40 -54 -44 -38" stroke={belly} strokeWidth="6" fill="none"/>
  </g></At>
}
/** 游水的魚：側面，朝左 */
function Swim({kind,x,y,s=1,t,r=0,right=false,mood='joy'}:{kind:Kind;x:number;y:number;s?:number;t:number;r?:number;right?:boolean;mood?:'joy'|'o'}){
  const [body,belly,fin]=SKIN[kind],w=sin(t*9+x*.02)
  return <At x={x} y={y} s={s} r={r} w={right?-1:1}><g stroke={ink} strokeWidth={4.5/Math.max(.8,s)} strokeLinejoin="round" strokeLinecap="round">
    <path d={`M44 0Q66 ${-8+8*w} 88 ${-32+12*w}Q82 ${-6+12*w} 92 ${26+12*w}Q66 ${16+8*w} 44 6Z`} fill={fin}/><path d="M-12 -34Q6 -62 36 -48Q28 -36 32 -24Z" fill={fin}/>
    <path d="M-62 2C-58 -30 -28 -42 0 -40S50 -20 56 0C48 26 24 40 -6 40S-60 32 -62 2Z" fill={body}/><path d="M-56 14Q-20 26 30 20Q14 38 -8 38Q-46 36 -56 14Z" fill={belly} stroke="none"/>
    <path d={`M4 6Q26 ${4+8*w} 34 ${20+10*w}Q16 ${24+4*w} 2 18Z`} fill={fin}/>
    <circle cx="-30" cy="-10" r="12" fill="#fff"/><circle cx="-34" cy="-10" r="6" fill={ink} stroke="none"/>{mood==='joy'?<path d="M-58 10Q-46 20 -36 11" fill="none"/>:<circle cx="-54" cy="10" r="6" fill="#8d2446"/>}<ellipse cx="-20" cy="8" rx="7" ry="4.5" fill="#ff6f86" opacity=".6" stroke="none"/>
  </g></At>
}
/** 站在地上的道具：(x,y) 是底 */
const Prop=({name,x,y,size,r=0,w=1,h=1}:{name:string;x:number;y:number;size:number;r?:number;w?:number;h?:number})=><g transform={`translate(${x} ${y}) rotate(${r}) scale(${w} ${h})`}><image href={`/props/${name}.png`} x={-size/2} y={-size*.955} width={size} height={size}/></g>
type Who=Kind|'octo'|'crab'
/** 海乾掉以後大家坐的位子：x、y、大小 */
const SEAT:Record<Who,[number,number,number]>={octo:[250,372,128],pink:[62,402,.98],orange:[152,398,1.2],yellow:[478,402,1.02],big:[366,408,1.68],crab:[262,438,86]}
type Do=Partial<{x:number;y:number;s:number;mood:Mood;arm:number;look:number;r:number;hop:number;kick:number;squash:number;gone:boolean;fan:boolean;wet:number;z:number}>
/** 坐在沙上的那一排。of 給每一位現在在做什麼，沒給就是坐著發呆 */
function Row({t,of=()=>({}),skip=[]}:{t:number;of?:(who:Who)=>Do;skip?:Who[]}){
  const all=(['octo','pink','orange','yellow','big','crab'] as Who[]).filter(w=>!skip.includes(w)).map(who=>({who,d:of(who)})).sort((a,b)=>(a.d.z??a.d.y??SEAT[a.who][1])-(b.d.z??b.d.y??SEAT[b.who][1]))
  return <>{all.map(({who,d})=>{
    const [sx,sy,ss]=SEAT[who],x=d.x??sx,y=d.y??sy,s=d.s??ss,hop=d.hop??0,unit=who==='octo'||who==='crab'?s*.42:s*42
    if(d.gone)return null
    return <g key={who}><ellipse cx={x} cy={y+3} rx={unit*(1-Math.min(.6,hop/300))} ry={unit*.16} fill="#1d183833"/>
      {who==='octo'?<Prop name="octopus" x={x} y={y-hop} size={s} r={(d.r??0)+4*sin(t*1.9)} h={1+.035*sin(t*3)-(d.squash??0)}/>:who==='crab'?<Prop name={hop>6||d.kick?'crab':'crab-walk'} x={x} y={y-hop} size={s} r={(d.r??0)+3*sin(t*4)} h={1-(d.squash??0)}/>
        :<Fish kind={who} t={t+sx*.01} x={x} y={y-hop} s={s} mood={d.mood} arm={d.arm} look={d.look} r={d.r} kick={d.kick} squash={d.squash} fan={d.fan} wet={d.wet} seat={hop<12}/>}</g>})}</>
}
/** 從 a 跳到 b：u 0→1 */
const leap=(a:[number,number],b:[number,number],u:number,h=90)=>({x:mix(a[0],b[0],u),y:mix(a[1],b[1],u),hop:h*sin(PI*clamp(u))})

// ── 水的招式 ──────────────────────────────────────────
/** 水花的一圈水柱：腳寬、往外甩、越上面越細，頂上掛一顆水珠；谷底連在一起 */
const jets=(n:number,h:number,w:number,k:number,q:number)=>seq(n).map(i=>{const u=n>1?i/(n-1)*2-1:0;return {u,bx:u*w*(.4+.2*k),x:u*w*(.6+.75*k)*(1+.08*sin(i*4+q)),y:-h*(1-.45*u*u)*(.86+.24*sin(i*2.6+q)),r:5+3*(1-abs(u))}})
function Crown({n,h,w,k,q,fill,edge}:{n:number;h:number;w:number;k:number;q:number;fill:string;edge?:string}){
  const all=jets(n,h,w,k,q),b=w*(.5+.2*k)
  let d=`M${-b} 8`
  all.forEach((p,i)=>{const a=i?(all[i-1].bx+p.bx)/2:-b,c=i<n-1?(all[i+1].bx+p.bx)/2:b,v=i<n-1?-h*.33:8,lean=p.u*w*.12
    d+=`C${mix(a,p.bx,.45)-lean} ${p.y*.5} ${p.x-p.r*1.9-lean} ${p.y*.7} ${p.x-p.r} ${p.y}A${p.r} ${p.r} 0 0 1 ${p.x+p.r} ${p.y+p.r*.4}C${p.x+p.r*2.1-lean} ${p.y*.66} ${mix(c,p.bx,.45)-lean*.4} ${p.y*.46} ${c} ${v}`})
  return <path d={d+`Q0 26 ${-b} 8Z`} fill={fill} stroke={edge??'none'} strokeWidth="5"/>
}
/** 大水花：k 0→1，衝上去再落下來。後面一圈深、前面一圈淺，頂上甩出水珠，腳邊一圈白泡沫（跟大浪的浪頭同一種畫法） */
function Splash({x,y,k,s=1,dark=0}:{x:number;y:number;k:number;s?:number;dark?:number}){
  if(k<=0||k>=1)return null
  const h=sin(PI*Math.min(1,k**.7*1.04)),e=rgb('#1673c8','#130d2c',dark),foam=rgb('#ffffff','#8d7bd6',dark),rim=rgb('#8fd3f2','#3a2e74',dark),b=150*(.52+.24*k)
  return <At x={x} y={y} s={s}><g opacity={Math.min(1,(1-k)*3.4)} strokeLinejoin="round">
    <ellipse rx={50+130*k} ry={10+14*k} fill={rgb('#9be8ff','#3a2e74',dark)} stroke="#fff" strokeWidth={9*(1-k)+2}/>
    {h>.04&&<><Crown n={7} h={190*h} w={150} k={k} q={1} fill={rgb('#2f9fe8','#241b4a',dark)} edge={e}/>
      {jets(7,190*h,150,k,1).map((p,i)=><circle key={i} cx={p.x+p.u*(6+40*k)} cy={p.y-12-60*k*(1-k)*(1+i%3)} r={(i%2?9:14)*(.4+.6*h)} fill={foam} stroke={rim} strokeWidth="4"/>)}
      <Crown n={5} h={122*h} w={122} k={k} q={3} fill={rgb('#7fdcfa','#46378a',dark)}/><Crown n={4} h={62*h} w={96} k={k} q={5} fill={rgb('#dcf8ff','#7563c2',dark)}/>
      {seq(9).map(i=>{const u=i/4-1;return <circle key={i} cx={u*b*1.12} cy={6+8*(1-u*u)+4*sin(i*3+k*20)} r={(13+i*5%4*4)*(.35+.65*h)} fill={foam} stroke={rim} strokeWidth="4"/>})}</>}
    {k>.1&&seq(13).map(i=>{const a=-PI*(.12+.76*((i*.618)%1)),v=190+140*((i*.37)%1),r=(5+i%4*3)*(1-k*.45);return <circle key={i} cx={cos(a)*v*k*1.25} cy={sin(a)*v*k*1.6+300*k*k-30} r={r} fill={i%3?rgb('#c9f5ff','#3a2e74',dark):foam} stroke={e} strokeWidth="3"/>})}</g></At>
}
/** 一團浮在天上的水。ice 0→1 結冰（變成有稜角的大冰塊） */
function Blob({x,y,rx,ry,t,ice=0,r=0,wob=1}:{x:number;y:number;rx:number;ry:number;t:number;ice?:number;r?:number;wob?:number}){
  const id=useId(),n=40,p=(q:number,k=1)=>{const a=q*2*PI/n,m=1+(1-ice)*wob*(.045*sin(a*3+t*3.2)+.04*sin(a*5-t*2.6)),z=ice>0?1+ice*(.09*(((q*7)%5)-2)/2):1;return [cos(a)*rx*m*z*k,sin(a)*ry*m*z*k]}
  const step=ice>.5?2:1,line=(k:number)=>'M'+seq(n/step).map(i=>{const [a,b]=p(i*step,k);return `${a.toFixed(1)} ${b.toFixed(1)}`}).join('L')+'Z'
  return <At x={x} y={y} r={r}><clipPath id={id}><path d={line(1)}/></clipPath>
    {ice>.3&&seq(9).map(i=>{const X=(i-4)*rx*.2;return <path key={i} d={`M${X-rx*.075} ${ry*.72*Math.sqrt(1-(X/rx)**2)}h${rx*.15}L${X+3} ${ry*.8+ry*(.35+.3*((i*3)%4)/3)*ice}Z`} fill="#c4f1ff" stroke="#4b9fd2" strokeWidth="5" strokeLinejoin="round"/>})}
    <path d={line(1)} fill={rgb('#2c9fe8','#a9e6fb',ice)} stroke={rgb('#1560b8','#3f93cc',ice)} strokeWidth="9" strokeLinejoin="round"/>
    <g clipPath={`url(#${id})`}>{ice<.5?<><path d={`M${-rx*1.1} ${ry*.2}${seq(12).map(i=>`Q${-rx*1.1+(i+.5)*rx*.2} ${ry*(.2+(i%2?.28:-.2)*(1+.4*sin(t*2)))} ${-rx*1.1+(i+1)*rx*.2} ${ry*.2}`).join('')}V${ry*1.2}H${-rx*1.1}Z`} fill="#1f7fd6"/>
      <path d={`M${-rx*.72} ${-ry*.42}Q${-rx*.3} ${-ry*.86} ${rx*.2} ${-ry*.74}`} stroke="#c9f5ff" strokeWidth={ry*.17} strokeLinecap="round" fill="none"/><circle cx={rx*.42} cy={-ry*.6} r={ry*.09} fill="#c9f5ff"/>
      {seq(9).map(i=>{const u=(t*.35+i*.29)%1;return <circle key={i} cx={(i*.23%1-.5)*rx*1.7+8*sin(t*3+i)} cy={ry*(.9-1.6*u)} r={5+i%3*4} fill="none" stroke="#dff8ff" strokeWidth="3.5" opacity={1-u}/>})}</>
      :<g fill="#e4fbff" opacity=".85"><path d={`M${-rx*.8} ${-ry*.9}L${-rx*.35} ${-ry*.1}L${-rx*.62} ${ry*.5}L${-rx*1.1} 0Z`}/><path d={`M${rx*.05} ${-ry*1.1}L${rx*.34} ${-ry*.2}L${rx*.7} ${-ry*.8}Z`}/><path d={`M${-rx*.35} ${-ry*.1}L${rx*.34} ${-ry*.2}L${rx*.12} ${ry*.7}L${-rx*.2} ${ry*.5}Z`} fill="#7fd0f2"/><path d={`M${rx*.34} ${-ry*.2}L${rx*1.1} ${ry*.1}L${rx*.5} ${ry*.9}Z`} fill="#c9f2ff"/></g>}</g>
  </At>
}
/** 站起來的大浪：往左捲。(x,y) 是浪腳中間，h 是多高；curl 是浪頭捲下來多少 */
function Wave({x,y,h,t,curl=1,back=900}:{x:number;y:number;h:number;t:number;curl?:number;back?:number}){
  if(h<8)return null
  const s=h/360,id=useId(),q=8*sin(t*5),c=curl,tip:Point=[-196*c-10,-222-70*(1-c)+q]
  // 外緣：後背 → 浪頂 → 捲下來的浪頭 → 裡面凹進去的浪面 → 浪腳
  const back0=`M${back/s} 40C${430} 34 250 -70 170 -190C110 -290 60 -352 -20 -360`
  const face=`C${-128*c-20} ${-372+q} ${-206*c-16} -318 ${tip[0]} ${tip[1]}C${-168*c-6} -272 ${-112*c-6} -296 ${-66*c} -262C-14 -222 -34 -96 -190 26L-240 60H${back/s}Z`
  const inner=(k:number)=>`M${-20+k*36} ${-346+k*44}C${46+k*46} -250 ${20+k*66} -90 ${-120+k*84} 40`
  return <g transform={`translate(${x} ${y}) scale(${s})`}><clipPath id={id}><path d={back0+face}/></clipPath>
    <path d={back0+face} fill="#1c74d2" stroke="#0f4690" strokeWidth={9/s**.5} strokeLinejoin="round"/>
    <g clipPath={`url(#${id})`}>
      <path d={`M-20 -362C60 -330 150 -220 190 -60L260 80H-300L-150 20C-20 -80 10 -220 -60 -270Z`} fill="#2f9fe8"/>
      <path d={`M-40 -300C30 -250 60 -120 -30 60H-300L-150 10C-30 -90 -10 -210 -70 -262Z`} fill="#5cc9f2"/>
      {seq(5).map(i=><path key={i} d={inner(i*.86)} fill="none" stroke={i%2?'#9fe4fb':'#e8fbff'} strokeWidth={[20,12,16,10,13][i]} strokeLinecap="round" strokeDasharray={`${120+i*40} ${64+i*18}`} strokeDashoffset={t*380+i*83} opacity=".8"/>)}
      {seq(6).map(i=><path key={'b'+i} d={`M${240+i*150} ${-60+i*12}q40 ${-16+6*sin(t*4+i)} 80 0t80 0`} fill="none" stroke="#9fdcf8" strokeWidth="10" strokeLinecap="round"/>)}
      <path d="M-300 60Q-210 -34 -110 22T70 30V90H-300Z" fill="#fff" opacity=".9"/>
    </g>
    {/* 浪頭的白泡泡：沿著浪頂一路捲到浪尖 */}
    <g fill="#fff" stroke="#8fd3f2" strokeWidth="5">{seq(17).map(i=>{const u=i/16,a=mix(140,tip[0],u),b=u<.45?mix(-262,-362,(u/.45)**.7):mix(-362,tip[1]+4,((u-.45)/.55)**2.1);return <circle key={i} cx={a+5*sin(t*8+i*2)} cy={b+5*cos(t*7+i)} r={(19+i*7%4*6)*(.62+.6*sin(PI*Math.min(1,u*.8+.18)))}/>})}</g>
    <g fill="#fff" stroke="#8fd3f2" strokeWidth="4">{seq(10).map(i=>{const u=(t*1.4+i*.31)%1;return <circle key={i} cx={tip[0]-30-90*u*(i%3*.5+.3)} cy={tip[1]+14+180*u*u} r={(13-i%4*2)*(1-u*.6)}/>})}{seq(12).map(i=><circle key={'f'+i} cx={-300+i*30+8*sin(t*7+i)} cy={34+9*cos(t*6+i*2)} r={24+i*5%4*6}/>)}</g>
  </g>
}
/** 水池：dark 0→1 水變黑。Lip 是蓋在角色前面的水 */
function Pool({t,k=1,dark=0}:{t:number;k?:number;dark?:number}){
  if(k<=.01)return null
  return <g><ellipse cx={POOL.x} cy={POOL.y+2} rx={POOL.rx*k+9} ry={POOL.ry*k+7} fill="#fff" opacity={1-dark*.75}/><ellipse cx={POOL.x} cy={POOL.y} rx={POOL.rx*k} ry={POOL.ry*k} fill={rgb('#2f9fe4','#1c1538',dark)}/>
    {seq(3).map(i=>{const u=(t*.32+i/3)%1;return <ellipse key={i} cx={POOL.x} cy={POOL.y} rx={POOL.rx*k*u} ry={POOL.ry*k*u} fill="none" stroke={rgb('#c9f5ff','#6a58b5',dark)} strokeWidth="4" opacity={1-u}/>})}</g>
}
/** 站在水裡的偷字怪：水面以下看不到，水面有一圈波紋。deep 是泡多深 */
function InPool({act,x=POOL.x,size=TH,deep=90,t,dark=0,hop=0,right=false,r=0}:{act:Act;x?:number;size?:number;deep?:number;t:number;dark?:number;hop?:number;right?:boolean;r?:number}){
  const id=useId(),y=POOL.y+6,melt=act.pose==='melt'
  return <><clipPath id={id}><rect x="-200" y="-900" width="1200" height={900+y+(melt?30:0)}/></clipPath>
    <g clipPath={`url(#${id})`}><Crew who="inkthief" act={act} x={x} y={y+(melt?8:deep)} size={size} t={t} hop={hop} right={right} r={r} shadow={false}/></g>
    <g fill="none" stroke={rgb('#e8fbff','#8a76d8',dark)} strokeWidth="5" strokeLinecap="round"><path d={`M${x-size*.3} ${y+4}q${size*.15} ${13+3*sin(t*6)} ${size*.3} 0t${size*.3} 0`}/><path d={`M${x-size*.4} ${y+13}q${size*.2} 12 ${size*.4} 0t${size*.4} 0`} opacity=".6"/></g></>
}
/** 化在水裡的墨水：一絲一絲往外捲 */
const Wisps=({t,k,x=POOL.x}:{t:number;k:number;x?:number})=>k<=0?null:<g fill="#241d49" opacity=".88">{seq(8).map(i=>{const u=(t*.35+i*.27)%1,d=i%2?1:-1,l=(50+92*u)*k;return <path key={i} d={swipe([{x:x+d*24,y:POOL.y+2},{x:x+d*l*.6,y:POOL.y-9+i*3},{x:x+d*l,y:POOL.y+9*sin(t*3+i)},{x:x+d*l*1.14,y:POOL.y-8+i*2}],30*(1-u)+5,false)}/>})}</g>
/** 大泡泡 */
const Bubble=({x,y,r,t,k=1}:{x:number;y:number;r:number;t:number;k?:number})=>r<11?<circle cx={x} cy={y} r={Math.max(0,r)} fill="#eafaff" stroke="#ff9fe0" strokeWidth="3"/>:<At x={x} y={y} s={k} w={1+.05*sin(t*6)} h={1-.05*sin(t*6)}><circle r={r} fill="#bff0ff" opacity=".16"/><circle r={r} fill="none" stroke="#fff" strokeWidth="8"/><circle r={r-5} fill="none" stroke="#ff9fe0" strokeWidth="4" opacity=".8"/><circle r={r-10} fill="none" stroke="#8fd8ff" strokeWidth="4"/><path d={`M${-r*.66} ${-r*.2}Q${-r*.58} ${-r*.62} ${-r*.14} ${-r*.7}`} stroke="#fff" strokeWidth={r*.12} strokeLinecap="round" fill="none"/><circle cx={r*.5} cy={r*.52} r={r*.07} fill="#fff"/></At>
/** 裝著整片海的光球：裡面有浪、有小魚 */
function Orb({x,y,r,t,glow=1}:{x:number;y:number;r:number;t:number;glow?:number}){
  const id=useId()
  if(r<2)return null
  return <g><Glow x={x} y={y} r={r*1.45} k={glow} t={t} color="#8fe9ff"/>{glow>.4&&seq(8).map(i=><path key={i} d={`M0 ${-r*1.35}L${r*.09} ${-r*(1.7+.18*sin(t*5+i))}L${-r*.09} ${-r*(1.7+.18*sin(t*5+i))}Z`} transform={`translate(${x} ${y}) rotate(${i*45+t*28})`} fill="#fff"/>)}
    <At x={x} y={y} s={r/60}><clipPath id={id}><circle r="60"/></clipPath><circle r="60" fill="#bdf1ff"/><g clipPath={`url(#${id})`}>{seq(3).map(i=><path key={i} d={`M-90 ${-18+i*22}${seq(7).map(j=>`q15 ${j%2?14:-14} 30 0`).join('')}V80H-90Z`} transform={`translate(${14*sin(t*2.4+i*2)} 0)`} fill={['#4fc3f2','#2389e0','#1550b4'][i]}/>)}<Swim kind="orange" x={26*cos(t*1.8)} y={22} s={.24} t={t} right={sin(t*1.8)<0}/></g>
      <circle r="60" fill="none" stroke="#1560b8" strokeWidth="6"/><path d="M-40 -20Q-34 -42 -10 -46" stroke="#fff" strokeWidth="9" strokeLinecap="round" fill="none"/></At></g>
}
/** 沙堆：wet 0→1 從底下慢慢吸黑 */
function Heap({x,y=432,w,h,wet=0}:{x:number;y?:number;w:number;h:number;wet?:number}){
  const id=useId()
  if(h<3)return null
  const d=`M${-w} 4Q${-w*.72} -4 ${-w*.5} ${-h*.5}Q${-w*.26} ${-h*1.06} ${-w*.04} ${-h}Q${w*.2} ${-h*1.04} ${w*.44} ${-h*.56}Q${w*.7} -6 ${w} 4Q0 26 ${-w} 4Z`
  return <At x={x} y={y}><clipPath id={id}><path d={d}/></clipPath><path d={d} fill="#ffe08f" stroke="#b9843c" strokeWidth="6" strokeLinejoin="round"/>
    <g clipPath={`url(#${id})`}><path d={`M${-w} 30V${-h*wet}Q${-w*.5} ${-h*wet-14} 0 ${-h*wet}T${w} ${-h*wet}V30Z`} fill="#4a3a6e" opacity={wet>0?.85:0}/>{seq(22).map(i=><circle key={i} cx={(i*.618%1-.5)*w*1.7} cy={-h*(i*.37%1)*.9} r={3+i%2*2} fill="#c9923f" opacity=".7"/>)}</g></At>
}
const Stars=({x,y,t,n=4}:{x:number;y:number;t:number;n?:number})=><>{seq(n).map(i=>{const a=t*4.4+i*2*PI/n;return <Art key={i} name="⭐" x={x+74*cos(a)} y={y+17*sin(a)} size={34+7*sin(a)}/>})}</>
const Ring=({x,y=GROUND,k,w=300,color='#fff'}:{x:number;y?:number;k:number;w?:number;color?:string})=>k<=0||k>=1?null:<ellipse cx={x} cy={y} rx={w*Math.sqrt(k)} ry={w*.17*Math.sqrt(k)} fill="none" stroke={color} strokeWidth={26*(1-k)} opacity={1-k*.6}/>
const Mark=({x,y,k,children,size=86}:{x:number;y:number;k:number;children:string;size?:number})=>k<=0?null:<At x={x} y={y} s={k} r={5*sin(k*9)}><text textAnchor="middle" fontSize={size} fontWeight="900" fill="#ff4a3d" stroke="#fff" strokeWidth="12" strokeLinejoin="round" paintOrder="stroke">{children}</text></At>
/** 以身體中心旋轉的角色：(x,y) 是身體中心 */
const Body=({who='inkthief',pose,x,y,size=TH,r=0,right=false,w=1,h=1,cy=.57}:{who?:string;pose:string;x:number;y:number;size?:number;r?:number;right?:boolean;w?:number;h?:number;cy?:number})=><g transform={`translate(${x} ${y}) rotate(${r}) scale(${right?-w:w} ${h})`}><image href={`/hero/${who}/${pose}.png`} x={-size/2} y={-size*cy} width={size} height={size}/></g>
/** 大浪象：點一下會跳 */
function Ele({act,x=EX,y=GROUND,size=EL,right=false,t,r=0,hop=0,squash=0,pulse=0,shadow=true}:{act:Act;x?:number;y?:number;size?:number;right?:boolean;t:number;r?:number;hop?:number;squash?:number;pulse?:number;shadow?:boolean}){
  return <Crew who="waveelephant" act={act} x={x} y={y} size={size} right={right} t={t} r={r} hop={hop+24*pulse} squash={squash} shadow={shadow}/>
}
/**
 * 剛推好的字：先亮在 from，被鼻子吸進去（.36～.84），再跟著招式飛出去打在 to（1.0～hit），停一下讓他看清楚才縮掉
 */
function Word({c,t,from=[600,74],mouth,out,to,hit=1.42,hot='rad',color='#ff6a2b',stay=.75,big=1,card=false}:{c:string;t:number;from?:Point;mouth:Point;out:Point;to:Point;hit?:number;hot?:'rad'|'all';color?:string;stay?:number;big?:number;card?:boolean}){
  const h=hot==='rad'?'rad':seq(14)
  if(t<.84){const u=clamp((t-.36)/.48),k=u*u,x=mix(from[0],mouth[0],k),y=mix(from[1],mouth[1],k)-26*sin(PI*k);return <><Glow x={x} y={y} r={118*(1-.6*k)} t={t} color="#bff0ff"/><Tile char={c} x={x} y={y} size={124*(1-.78*k)*(1+.12*sin(clamp(t/.3)*PI))} r={k*220} hot={h} color={color}/></>}
  if(t<1)return null
  const u=clamp((t-1)/(hit-1)),after=t-hit
  if(after>stay)return null
  const s=after<0?mix(50,112,u):132*(1+.25*sin(PI*clamp(after/.25)))*(after>stay-.2?(stay-after)/.2:1)
  return <Tile char={c} x={mix(out[0],to[0],u)} y={mix(out[1],to[1],u)-(after>0?26*clamp(after/.3):0)} size={s*big} r={after<0?-20*sin(t*24):5*sin(t*20)} hot={h} color={color} bare={!card}/>
}
/** 蓄力時從四面八方吸進鼻子的水珠 */
const Suck=({t,to,k,n=12,color='#7fd8fb'}:{t:number;to:Point;k:number;n?:number;color?:string})=>k<=0?null:<g fill={color} stroke="#2a86cc" strokeWidth="3">{seq(n).map(i=>{const u=(t*1.8+i*.37)%1,a=PI*.55+i*2.4%(PI*.9),d=(1-u)*(1-u)*230;return <circle key={i} cx={to[0]+cos(a)*d} cy={to[1]+sin(a)*d*.8} r={(5+i%3*4)*k*(.4+.6*u)}/>})}</g>
/** 想到了什麼：三個結局共用，偷字怪盯著大浪象的大手，想要一雙一樣大的（下一本） */
function Think({x,y,k,t,size=128,flip=false}:{x:number;y:number;k:number;t:number;size?:number;flip?:boolean}){
  if(k<=0)return null
  return <g><g fill="#fff" stroke={ink} strokeWidth="5"><circle cx={x+(flip?84:-70)} cy={y+(flip?76:86)} r={7*k}/><circle cx={x+(flip?62:-52)} cy={y+(flip?58:64)} r={12*k}/></g><At x={x} y={y} s={k}><path d="M-78 30Q-112 6 -84 -24Q-78 -66 -34 -56Q-4 -84 34 -60Q80 -68 86 -24Q114 4 80 32Q50 62 8 48Q-42 64 -78 30Z" fill="#fff" stroke={ink} strokeWidth="6" strokeLinejoin="round"/><Art name="prop:glove-open" x={2} y={-6} size={size*.82*(1+.08*sin(t*5))} r={10*sin(t*4)}/></At></g>
}

// ── 每一頁 ───────────────────────────────────────────
/** 游泳圈：掛在鼻子上晃 */
const Float=({x,y,size=128,r=0}:{x:number;y:number;size?:number;r?:number})=><Art name="🛟" x={x} y={y} size={size} r={r}/>
const FLOATED:Point=[245,284]
/** 沙灘上的大腳印：四根圓腳趾 */
const Foot=({x,y,k}:{x:number;y:number;k:number})=>k<=0?null:<At x={x} y={y} s={k*1.1} h={.62}><g fill="#cf9548"><ellipse rx="27" ry="21"/>{[[-27,-15],[-35,-4],[-34,8],[-26,18]].map(([a,b])=><circle key={b} cx={a} cy={b} r="8"/>)}</g><ellipse cx="4" cy="3" rx="19" ry="14" fill="#b57c36"/></At>
function Beach({t,pulse}:P){
  const {ease:e,k,arc,span}=timing(t),STEP=.42,walk=t<2.52,n=Math.min(6,Math.floor(t/STEP)),u=(t%STEP)/STEP
  const at=(i:number)=>810-i*67
  const x=walk?mix(at(n),at(n+1),u*u*(3-2*u)):track(t,[[2.52,at(6)],[2.95,at(6)],[3.5,566],[4.5,566],[4.72,520],[5.2,EX]])
  const act=t<2.52?still(u<.5?'walk':'dash'):poses(t,[[0,'walk'],[2.52,'surprised'],[2.98,'dash'],[3.5,'surprised'],[3.72,'giggle'],[4.5,'happy'],[4.78,'throw'],[5.35,'jump'],[5.95,'happy']])
  const wash=.1+.95*span(2.35,4.6,1.15)+.06*sin(t*2),toss=k(4.8,.75),right=t>=2.98&&t<3.5
  const nx=x+(right?.27:-.27)*EL,hop=walk?46*sin(PI*u):t>2.98&&t<3.5?22*abs(sin(t*13)):act.pose==='giggle'?30*abs(sin((t-3.72)*9)):act.pose==='jump'?54*abs(sin((t-5.35)*5.2)):0
  const zoom=.2*span(3.4,4.65,.45)
  return <Cam z={1+zoom} x={mix(400,520,zoom*5)} y={mix(225,252,zoom*5)}>
    <Shore t={t} sea={1} wash={wash}/>
    {seq(6).map(i=><Foot key={i} x={at(i+1)+10} y={i%2?410:396} k={t>(i+1)*STEP-.05&&t<4?1:0}/>)}
    {walk&&t>STEP*.8&&seq(5).map(i=>{const v=(t%STEP)/STEP;return <circle key={i} cx={at(n)+(i-2)*34*(1+v)} cy={396-40*v*(1-abs(i-2)*.25)} r={11*(1-v)} fill="#fff0c8" stroke="#d9a45a" strokeWidth="3"/>})}
    <Ele act={act} x={x} right={right} t={t} pulse={pulse} hop={hop} r={walk?-4+6*sin(u*PI):right?6:0} squash={walk?.09*Math.max(0,1-u*4):act.pose==='giggle'?.05*sin(t*18):.1*arc(4.5,.3)}/>
    {t<4.8&&<Float x={nx+4} y={GROUND-hop-24*pulse-.5*EL+48} r={20*sin(t*7.5)}/>}
    {t>=4.8&&<g><Float x={mix(nx,FLOATED[0],toss)} y={mix(GROUND-.36*EL,FLOATED[1],toss)-150*sin(PI*toss)+(toss>=1?5*sin(t*3):0)} size={mix(128,92,toss)} r={toss*720}/>{toss>=1&&<path d={`M196 ${304+4*sin(t*3)}q25 -10 50 0t50 0`} stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round"/>}</g>}
    <Splash x={FLOATED[0]} y={300} k={k(5.52,.7)} s={.5}/>
    {/* 浪花搔他的腳 */}
    {t>3.5&&t<4.7&&<g><Splash x={x-40} y={404} k={((t-3.5)*1.7)%1} s={.55}/><Splash x={x+60} y={404} k={((t-3.5)*1.7+.5)%1} s={.45}/><g fill="#fff" stroke="#bfeaf4" strokeWidth="3">{seq(9).map(i=><circle key={i} cx={x-130+i*32} cy={400+6*sin(t*9+i*2)} r={13+i%3*5}/>)}</g></g>}
  </Cam>
}
/** 從 a 經過最高點 b 鑽進 c 的水龍捲：一頭粗一頭細，裡面的白浪一直往前跑 */
function Twister({a,b,c,w0,w1,t,k}:{a:Point;b:Point;c:Point;w0:number;w1:number;t:number;k:number}){
  if(k<=.02)return null
  const n=26,p=seq(n+1).map(i=>{const u=i/n*k,v=1-u,x=v*v*a[0]+2*u*v*b[0]+u*u*c[0],y=v*v*a[1]+2*u*v*b[1]+u*u*c[1],w=mix(w0,w1,u**.55)*(1+.1*sin(u*18-t*14));return {x:x+9*sin(u*10-t*9),y,w,u}})
  const side=(d:number)=>p.map((q,i)=>{const f=p[Math.max(0,i-1)],g=p[Math.min(n,i+1)],l=Math.hypot(g.x-f.x,g.y-f.y)||1;return [q.x-(g.y-f.y)/l*q.w*d,q.y+(g.x-f.x)/l*q.w*d] as Point})
  const L=side(1),R=side(-1),path=(l:Point[])=>l.map(q=>`${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join('L')
  return <g strokeLinejoin="round" opacity={Math.min(1,k*1.6)}>{seq(4).map(i=><ellipse key={'v'+i} cx={a[0]} cy={a[1]+4} rx={w0*(1.1+i*.55+.1*sin(t*6+i))} ry={w0*(.24+i*.12)} fill="none" stroke={i%2?'#fff':'#bff0ff'} strokeWidth={7-i} strokeDasharray={`${60+i*30} ${26+i*10}`} strokeDashoffset={-t*(420-i*60)}/>)}<path d={`M${path(L)}L${path(R.slice().reverse())}Z`} fill="#2f9fe8" stroke="#0f4f9c" strokeWidth="8"/><path d={`M${path(side(.35))}L${path(side(-.75).reverse())}Z`} fill="#6fd2f6"/>
    {seq(7).map(i=>{const v=(t*1.25+i/7)%1,j=Math.min(n-1,Math.floor(v*n)),l=L[j],r=R[j],m=p[Math.min(n,j+3)];return <path key={i} d={`M${l[0]} ${l[1]}Q${m.x} ${m.y} ${r[0]} ${r[1]}`} fill="none" stroke="#fff" strokeWidth={4+p[j].w*.12} strokeLinecap="round"/>})}
    {seq(12).map(i=><circle key={'c'+i} cx={a[0]+w0*1.15*cos(i*.524+t*6)} cy={a[1]+w0*.26*sin(i*.524+t*6)} r={9+i%3*5} fill="#fff" stroke="#9adcf6" strokeWidth="3"/>)}</g>
}
function Drain({t,pulse}:P){
  const {ease:e,k,arc,span}=timing(t),suck=e(1.35,.45)*(1-e(4.35,.25)),sea=track(t,[[1.5,1],[2.6,.72],[4.45,0]]),size=track(t,[[1.5,165],[4.4,300]])
  const away=e(5.05,1.1),tx=track(t,[[0,-120],[.6,120],[1.5,120],[4,96]])-620*away,sx=track(t,[[0,10],[.6,262],[1.5,285],[4,300]])-660*away,sy=GROUND+20
  const thief=poses(t,[[0,'dash'],[.6,'smug'],[1.05,'pull'],[1.6,'happy'],[2.7,'laugh'],[3.7,'lift'],[4.5,'smug'],[5,'flee']])
  const ex=track(t,[[0,EX],[1.05,EX],[1.4,656],[1.7,656],[2.2,636],[2.9,664],[3.5,664],[4,636],[4.7,EX]]),act=poses(t,[[0,'happy'],[1.05,'surprised'],[1.7,'dash'],[2.2,'reach'],[2.9,'scared'],[3.5,'reach'],[4.45,'slip'],[5.2,'scared'],[5.75,'surprised']])
  const puff=t>1.5&&t<4.4?.045*sin(t*13):.16*arc(4.5,.3)-.1*arc(4.8,.3),mouth:Point=[sx,sy-size*.84],a:Point=[494,mix(326,282,sea)]
  const fl=k(2.5,1.1),v=1-fl,b:Point=[424,-96],fq=[v*v*a[0]+2*fl*v*b[0]+fl*fl*mouth[0],v*v*a[1]+2*fl*v*b[1]+fl*fl*mouth[1]],drift=e(1.6,.9)
  const camera=.16*span(.5,1.5,.3)
  return <g transform={shake(t,4.5,.5)}><Cam z={1+camera+.05*span(1.5,4.4,.6)} x={mix(400,346,camera*6)} y={mix(225,262,camera*6)} r={-1.2*suck*sin(t*2)}>
    <Shore t={t} sea={sea} wash={.12*sea*(t<1.4?1:0)}/>
    {t<2.5&&<Float x={mix(FLOATED[0],a[0]-30,drift)} y={mix(FLOATED[1],a[1]-10,drift)+5*sin(t*3)} size={92} r={drift*300}/>}
    <Ele act={act} x={ex} t={t} pulse={pulse} hop={t>1.7&&t<2.2?18*abs(sin(t*13)):40*arc(1.05,.35)+44*arc(5.72,.4)} r={-13*suck*(.7+.3*sin(t*9))} squash={.03*suck*sin(t*21)}/>
    {suck>.4&&seq(9).map(i=>{const u=(t*1.5+i*.23)%1,Y=90+i*33;return <path key={i} d={`M${800-560*u} ${Y}q-40 ${-14+i%3*14} -${70+i%3*30} 0`} stroke="#fff" strokeWidth={4+i%3*2} fill="none" strokeLinecap="round" opacity={sin(PI*u)*.9}/>})}
    <Crew who="inkthief" act={thief} x={tx} y={GROUND+(t<5?0:14)} right={t<5} size={TH} t={t} hop={t<.6?18*abs(sin(t*14)):t>1.6&&t<4.4?20*abs(sin(t*6.5)):t>5?14*abs(sin(t*15)):0} r={t>1.05&&t<1.6?-9:0} squash={.1*arc(1.05,.3)}/>
    <Prop name={t<3?'sack-empty':'sack-huge'} x={sx} y={sy-(t<.6?18*abs(sin(t*14)):t>5?12*abs(sin(t*11)):0)} size={size} w={(1+puff)*(1+.1*arc(3,.25))} h={1-puff} r={t>5?8*sin(t*11):t>1.5&&t<4.4?3*sin(t*17):0}/>
    <Twister a={a} b={b} c={mouth} w0={66*mix(.55,1,sea)} w1={16} t={t} k={suck}/>
    {fl>0&&fl<1&&<Float x={fq[0]} y={fq[1]} size={mix(112,70,fl)} r={t*620}/>}
    <Pop x={mouth[0]} y={mouth[1]} k={k(4.5,.45)}/>
    {/* 最後一滴也不放過：啵一聲飛進袋子 */}
    {t>4.62&&t<5.05&&<path d="M0 -26Q24 8 0 20Q-24 8 0 -26Z" transform={`translate(${mix(470,mouth[0],k(4.62,.43))} ${mix(320,mouth[1],k(4.62,.43))-120*sin(PI*k(4.62,.43))}) scale(1.3)`} fill="#4fc3f2" stroke="#1560b8" strokeWidth="4"/>}
  </Cam></g>
}
function Dry({t,pulse}:P){
  const {ease:e,k,arc,span}=timing(t),out=e(.95,.85),peer=span(2.35,3.7,.4),x=track(t,[[0,EX],[2.3,EX],[2.8,556],[3.7,556],[4.2,EX]])
  const act=poses(t,[[0,'surprised'],[.95,'scared'],[1.5,'surprised'],[2.35,'listen'],[3.1,'surprised'],[3.7,'dash'],[4.15,'ponder'],[5.35,'know']])
  const fall=e(3.15,.25)-e(4.4,.4)
  return <Cam z={1+.55*(1-out)+.22*peer} x={mix(mix(628,400,out),400,peer)} y={mix(mix(232,225,out),262,peer)}>
    <Shore t={t} sea={0} bed/>
    <Row t={t} of={who=>who==='orange'?{fan:true,arm:.35+.85*sin(t*8),look:t>3.1&&t<4.3?1:0}:who==='big'?{look:t<2.6?-1+2*e(1.6,.6):t<4.6?1:0,arm:t>2.7&&t<4.4?.5+.5*sin(t*9):-.6,mood:t>2.7&&t<3.3?'o':'daze',squash:-.1*arc(4.7,.4)+.13*arc(5.1,.5)}
      :who==='yellow'?{r:fall*82,x:478-20*fall,mood:fall>.1?(t<3.6?'o':'shut'):'daze',kick:fall>.1&&t<3.9?1:0}:who==='pink'?{look:sin(t*1.6),hop:26*arc(2,.4)+26*arc(4.9,.4)}:who==='crab'?{x:mix(262,120,e(1.2,1.6))+142*e(4.3,1.2),y:438}:{r:7*sin(t*1.5)}}/>
    {/* 大魚嘆一口氣 */}
    {t>5.1&&t<6.2&&seq(3).map(i=>{const u=k(5.15+i*.1,.8);return <circle key={i} cx={350-70*u-i*16} cy={316-26*u-i*10} r={(9+i*5)*sin(PI*u)} fill="#fff" stroke="#c9b08a" strokeWidth="4"/>})}
    <Ele act={act} x={x} t={t} pulse={pulse} hop={60*arc(.12,.45)+(t>3.7&&t<4.15?16*abs(sin(t*13)):0)+34*arc(1.5,.35)+30*arc(5.35,.4)} right={t>3.7&&t<4.15} r={act.pose==='listen'?-10:0} squash={.12*arc(.55,.25)+(act.pose==='scared'?.03*sin(t*30):0)}/>
    <Pop x={x-110} y={136} k={k(5.4,.5)}/>
  </Cam>
}
/** 塑膠臉盆：(x,y) 是盆底，level 是水剩多少 */
const Basin=({x,y,s=1,r=0,level=0,t}:{x:number;y:number;s?:number;r?:number;level?:number;t:number})=><At x={x} y={y} s={s} r={r}><g stroke={ink} strokeWidth="5" strokeLinejoin="round"><path d="M-70 -56L-52 0Q0 10 52 0L70 -56Z" fill="#ff6f91"/><path d="M-62 -30Q0 -14 62 -30L59 -18Q0 -3 -59 -18Z" fill="#fff" stroke="none"/><ellipse cy="-56" rx="72" ry="18" fill="#d94a70"/></g>{level>0&&<><ellipse cy={-56+14*(1-level)} rx={62*(.55+.45*level)} ry={13*(.5+.5*level)} fill="#4fc3f2"/><path d={`M-30 ${-58+14*(1-level)}q15 ${5*sin(t*7)} 30 0t26 0`} stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round"/></>}</At>
/** 蓄力→噴：三個「噴」的選字頁共用的大浪象姿勢（.36 吸、1.0 噴） */
const load=(t:number)=>t<1?.12*timing(t).ease(.55,.4)+.02*sin(t*40)*timing(t).ease(.4,.3):0
function FishWater({t:real,power,pulse}:P){
  const hit=1.42,t=stop(real,hit,.13),{ease:e,k,arc,span}=timing(t),BX=392,BY=424,ex=track(t,[[0,EX],[.6,652],[6.95,652],[7.4,EX]])
  const act=poses(t,[[0,'ponder'],[.36,'inhale'],[1,'blast'],[2.05,'show'],[2.9,'giggle'],[5.35,'surprised'],[6,'inhale'],[6.3,'blast'],[6.75,'cry'],[7.5,'ponder']])
  const tip=nose('blast',ex),jet=k(1.02,.38),off=e(1.85,.25)
  // 排隊洗臉：黃、橘、粉紅、大魚，每一位洗完跳回自己的位子
  const LINE:[Kind,number,number][]=[['yellow',2.55,3.3],['orange',3.4,4.1],['pink',4.2,4.8],['big',4.95,6.7]]
  const line=(n:number)=>[292,222,152,66][n],level=t<hit?0:t<2.5?1:Math.max(0,1-LINE.filter(l=>t>l[1]+.3).length*.31-(t>4.9?.2:0))
  const boom=clamp((t-hit)/.75),by=BY-(130+190*power)*sin(PI*boom),over=t>5.55
  const wash=(who:Kind):Do=>{const n=LINE.findIndex(l=>l[0]===who),[,a,b]=LINE[n],home=SEAT[who],turn=LINE.filter((l,j)=>j<n&&t>l[2]-.1).length,q=line(n-Math.min(n,turn))-(who==='big'&&n-turn<3?0:0)
    const shuffle=.0+n*.07,spot:[number,number]=[line(n),home[1]],hopIn=k(.25+shuffle,.5)
    if(t<a){const cx=mix(spot[0],who==='big'?Math.min(q,226):q,k(a-.45,.4));return {...leap([home[0],home[1]],[cx,home[1]],hopIn,60),mood:t<.3?'daze':t>1.05&&t<2.3?'o':'joy',arm:t>2.3?.7*sin(t*8+n):-.2,look:1}}
    const start:[number,number]=[who==='big'?226:line(0),home[1]],at:[number,number]=[BX,who==='pink'?396:398]
    if(t<b){const u=k(a,.28);if(who==='pink'&&t>a+.28)return {x:BX,y:BY-42,mood:'joy',arm:sin(t*20),wet:1,s:.9,r:10*sin(t*14)}
      if(who==='big'&&t>5.25)return {x:BX-20,y:398,mood:t<5.55?'o':'sad',arm:t<6.65?1.35:.2,look:0,r:t>5.55&&t<6.2?5*sin(t*26):0}
      return {...leap(start,at,u,70),mood:'shut',arm:t>a+.28?1.1+.35*sin(t*26):.2,wet:t>a+.36?1:0}}
    const back=k(b,.5);return {...leap(at,[home[0],home[1]],back,who==='big'?70:130),mood:who==='big'?(t<7.5?'sad':'daze'):t<b+1?'joy':'daze',arm:back<1?1:t<b+1&&who!=='big'?.8:-.6,wet:who!=='big'?.7*(1-k(b+.6,.5)):0,squash:.16*arc(b+.48,.25)}}
  const throwing=k(6.72,.6)
  return <g transform={shake(t,hit,power*.8)}><Cam z={1+.13*span(2.35,6.85,.4)} x={mix(400,398,span(2.35,6.85,.4))} y={mix(225,252,span(2.35,6.85,.4))}>
    <Shore t={t} sea={0} bed/>
    <Row t={t} of={who=>who==='octo'?{mood:'daze',r:t>2.9?9*sin(t*4):0,hop:40*arc(hit,.5),x:mix(250,150,e(.3,.5)-e(7,.5))}:who==='crab'?{x:track(t,[[0,262],[.3,262],[.85,BX],[1.1,BX],[1.4,250],[7,250]]),y:438,hop:t<1.4?10*abs(sin(t*18)):0,squash:.2*arc(hit,.3)}:wash(who as Kind)}/>
    <Suck t={t} to={nose('inhale',ex)} k={span(.4,.95,.15)}/>
    <Ele act={act} x={ex} t={t} pulse={pulse} right={false} squash={load(t)+(t>6&&t<6.3?.1:0)+(act.pose==='giggle'?.04*sin(t*17):0)} r={t>1&&t<1.9?4+4*power:t>6.3&&t<6.75?3*sin(t*30):0} hop={t>.25&&t<.6?14*abs(sin(t*14)):act.pose==='giggle'?10*abs(sin(t*9)):0}/>
    <Water from={tip} to={[BX,BY-54]} k={jet} t={t} power={power} fade={off}/>
    {/* 螃蟹頂來一個小臉盆，水柱一打，飛上天轉一圈再掉下來：只有這麼一點點水 */}
    {!over&&<Basin x={t<.85?track(t,[[0,262],[.3,262],[.85,BX]]):BX} y={t<.3?mix(520,392,e(0,.28)):t<.85?392:t<1?mix(392,BY,k(.85,.15)):by} r={boom>0&&boom<1?boom*360:0} level={level} t={t}/>}
    {over&&throwing<1&&(()=>{const up=e(5.5,.25)-e(6.72,.1);return <Basin x={BX-20-560*throwing} y={mix(BY,150,up)-120*sin(PI*throwing)} r={180+8*sin(t*26)*(t<6.2?1:0)-500*throwing} t={t}/>})()}
    <Splash x={BX} y={BY-40} k={k(hit,.9)} s={.8+.9*power}/><Impact x={BX} y={BY-70} k={k(hit,.42)} power={power}/><Splash x={BX} y={BY-40} k={k(2.17,.6)} s={.55}/>
    <Word c="水" t={t} mouth={nose('inhale',EX)} out={tip} to={[BX,170]} hot="all" color="#1f8fe0" stay={1.2} card/>
    {/* 倒過來搖一搖，只有一滴，滴在鼻子上 */}
    {t>5.95&&t<6.45&&<path d="M0 -20Q18 6 0 16Q-18 6 0 -20Z" transform={`translate(${BX-20} ${mix(168,250,k(5.95,.3)**2)}) scale(${1.5*(1-k(6.3,.15))})`} fill="#4fc3f2" stroke="#1560b8" strokeWidth="4"/>}
    {t>6.32&&t<6.9&&<g fill="#fff" stroke="#bcd9e8" strokeWidth="4">{seq(4).map(i=><circle key={i} cx={tip[0]-20-90*k(6.32,.5)-i*15} cy={tip[1]+i%2*14} r={(16-i*2)*(1-k(6.32,.55))}/>)}</g>}
  </Cam></g>
}
/** 細細一條河：從近到遠，每一點是 x、y、寬度 */
const RIVER=[[446,404,64],[350,398,56],[276,372,46],[356,344,38],[500,326,31],[556,304,25],[430,287,19],[290,275,15],[150,262,11]]
const FLOW=seq(81).map(i=>{const q=i/80*(RIVER.length-1),n=Math.min(RIVER.length-2,Math.floor(q)),u=q-n,g=(j:number)=>RIVER[Math.max(0,Math.min(RIVER.length-1,j))]
  return [0,1,2].map(a=>{const [p0,p1,p2,p3]=[g(n-1)[a],g(n)[a],g(n+1)[a],g(n+2)[a]];return .5*(2*p1+(p2-p0)*u+(2*p0-5*p1+4*p2-p3)*u*u+(3*p1-p0-3*p2+p3)*u*u*u)})})
const flow=(u:number)=>FLOW[Math.round(clamp(u)*80)]
function River({from,to,t,w=1,wet=1}:{from:number;to:number;t:number;w?:number;wet?:number}){
  const a=Math.round(clamp(from)*80),b=Math.round(clamp(to)*80),all=Math.round(clamp(to)*80)
  const run=(lo:number,hi:number,c:string,add:number,m:number)=>seq(Math.max(0,hi-lo)).map(i=>{const p=FLOW[lo+i],q=FLOW[lo+i+1];return <path key={c+i} d={`M${p[0]} ${p[1]}L${q[0]} ${q[1]}`} stroke={c} strokeWidth={(p[2]+add)*m}/>})
  return <g strokeLinecap="round" fill="none" transform="translate(0 0)">{run(0,all,'#9a6c3a',12,w)}{run(0,all,'#c2935a',0,w)}{wet>0&&<g opacity={wet}>{run(a,b,'#1c74d2',-2,w)}{run(a,b,'#4fc3f2',-14,w*.95)}
    {seq(10).map(i=>{const u=(t*.55+i/10)%1,j=Math.round(u*80);if(j<a||j>b-4)return null;const p=FLOW[j],q=FLOW[Math.min(80,j+4)];return <path key={'w'+i} d={`M${p[0]} ${p[1]}L${q[0]} ${q[1]}`} stroke="#fff" strokeWidth={p[2]*.13}/>})}</g>}</g>
}
function FishRiver({t:real,power,pulse}:P){
  const hit=1.42,t=stop(real,hit,.13),{ease:e,k,arc,span}=timing(t),stuck=3.75,pop=5.95
  const ex=track(t,[[0,EX],[.6,690],[4.7,690],[5.1,592],[pop,584],[6.2,650],[6.7,EX]]),tip=nose('blast',690)
  const act=poses(t,[[0,'ponder'],[.36,'inhale'],[1,'blast'],[3.7,'surprised'],[4.1,'laugh'],[4.7,'dash'],[5.05,'reach'],[pop,'surprised'],[6.7,'giggle'],[7.5,'ponder']])
  const to=e(1.5,1.1),dryFrom=e(4,.9),w=.85+.45*power,push=t>5.1&&t<pop?abs(sin((t-5.1)*7.4)):0
  const RIDE:[Kind,number,number][]=[['pink',2.3,.9],['orange',2.7,.62],['yellow',3.1,.36]]
  const ride=(who:Kind):Do=>{const [,a,end]=RIDE.find(r=>r[0]===who)!,h0=SEAT[who],go0=k(.3+(who==='yellow'?0:.1),.55)*(t<a?1:0),h:[number,number,number]=t<a?[mix(h0[0],who==='pink'?34:who==='orange'?102:176,go0),mix(h0[1],428,go0),h0[2]]:h0,u=end*clamp((t-a)/((end+.12)*2.35))**.9,p=flow(u),back=6.05+(who==='pink'?.35:who==='orange'?.18:0)
    if(t<a){const v=k(a-.42,.4);return {...leap([h[0],h[1]],[446,408],v,150),mood:t<1.4?'daze':t<2?'o':'joy',arm:t<1.8?-.6:.9,hop:v>0?150*sin(PI*v):40*arc(hit+.05,.4)+50*sin(PI*go0),look:1}}
    const s=h[2]*mix(.86,.34,u**.8),sit:[number,number]=[p[0],p[1]+4]
    if(t<back){const go=t<4.6&&u<end-.01;return {x:sit[0],y:sit[1],s,mood:go?'joy':t<4.7?'o':'daze',arm:go?1.1+.3*sin(t*18):-.5,r:go?-18*sin(u*13):0,look:1,hop:go?3*abs(sin(t*15)):0}}
    const v=k(back,.62);return {...leap(sit,[h[0],h[1]],v,120),s:mix(s,h[2],v),mood:v<1?'o':'daze',squash:.14*arc(back+.6,.25)}}
  const [bx,by]=SEAT.big,go1=k(.35,.6),dive=k(3.2,.55),fly=k(pop,.6)
  const big=():Do=>t<stuck?{...leap([mix(bx,96,go1),mix(by,396,go1)],[446,404],dive,170),hop:dive>0?170*sin(PI*dive):70*sin(PI*go1)+30*arc(hit+.1,.4),z:dive>0?440:undefined,r:dive*170,mood:t<1.4?'daze':t<2?'o':'joy',arm:t>2?.5+.7*sin(t*9):-.6,look:t<3?1:0}:t<pop?{gone:true}
    :{...leap([446,330],[bx,by],fly,170),r:mix(180,720,fly),mood:fly<1?'o':t<7.2?'shut':'daze',arm:fly<1?1:-.6,squash:.2*arc(pop+.58,.3)}
  return <g transform={shake(t,hit,power)}><g transform={shake(t,pop,.6)}><Cam z={1+.22*span(3.7,6.1,.4)} x={mix(400,452,span(3.7,6.1,.4))} y={mix(225,264,span(3.7,6.1,.4))}>
    <Shore t={t} sea={0} bed/>
    {t>1.5&&<g opacity={1-e(6.9,.6)}><River from={dryFrom} to={to} t={t} w={w} wet={1-e(4.6,.6)}/></g>}
    <Row t={t} of={who=>who==='octo'?{x:mix(250,214,e(.3,.6)-e(6.8,.6)),y:mix(372,340,e(.3,.6)-e(6.8,.6)),s:mix(128,112,e(.3,.6)-e(6.8,.6)),r:9*sin(t*4),hop:40*arc(hit,.4)}:who==='crab'?{x:mix(262,150,e(.4,.6)-e(6.8,.6)),hop:12*abs(sin(t*6))*span(2.4,4,.2)}:who==='big'?big():ride(who as Kind)}/>
    {/* 大魚頭朝下卡在河口，屁股翹在外面踢腳 */}
    {t>=stuck&&t<pop&&<g><Butt x={446+3*sin(t*20)} y={406} s={1.72} t={t} push={push}/>
      <path d="M340 404Q392 390 446 408T556 402Q512 434 446 432T340 404Z" fill="#c2935a" stroke="#9a6c3a" strokeWidth="6" strokeLinejoin="round"/>{t<5.2&&seq(6).map(i=>{const u=(t*1.2+i/6)%1,d=i%2?1:-1;return <circle key={i} cx={446+d*(96+i*8+22*u)} cy={406-60*sin(PI*u)} r={(11-i)*(1-u*.4)} fill="#7fd8fb" stroke="#1c74d2" strokeWidth="3"/>})}</g>}
    <Suck t={t} to={nose('inhale',ex)} k={span(.4,.95,.15)}/>
    <Water from={tip} to={[446,396]} k={k(1.02,.38)} t={t} power={power} fade={e(3.45,.25)}/>
    <Ele act={act} x={ex} t={t} pulse={pulse} squash={load(t)+(act.pose==='laugh'?.05*sin(t*18):0)+.06*push} r={t>1&&t<3.6?3+3*power+1.5*sin(t*20):-9*push} hop={t>4.7&&t<5.05||t>.25&&t<.6?16*abs(sin(t*13)):50*arc(pop,.4)}/>
    <Splash x={446} y={404} k={k(hit,.9)} s={.8+.9*power}/><Impact x={446} y={362} k={k(hit,.42)} power={power}/><Splash x={446} y={404} k={k(stuck,.6)} s={1.1}/>
    <Pop x={446} y={330} k={k(pop,.5)}/><Splash x={446} y={404} k={k(pop,.6)} s={.6}/><Ring x={bx} y={410} k={k(pop+.58,.5)} w={210}/>
    <Word c="河" t={t} mouth={nose('inhale',EX)} out={tip} to={[440,220]}/>
  </Cam></g></g>
}
/** 大浪象肚子鼓起來的時候，魚全被擠到左邊 */
const SQUEEZE:Partial<Record<Who,[number,number]>>={octo:[150,372],pink:[34,404],orange:[96,398],big:[212,408],yellow:[300,402]}
const FULL={x:548,size:432}
/** 擠過去 u 成的位子 */
const squeezed=(who:Who,u:number):[number,number]=>{const s=SEAT[who],q=SQUEEZE[who]??[s[0],s[1]];return [mix(s[0],q[0],u),mix(s[1],q[1],u)]}
function Full({t,pulse}:P){
  const {ease:e,k,arc}=timing(t),gulps=[.95,2.05,3.15],g=gulps.reduce((a,b)=>a+e(b,.4),0)/3,size=mix(EL,FULL.size,g),x=mix(EX,FULL.x,g)
  const act=poses(t,[[0,'ponder'],[.35,'know'],[.8,'inhale']]),hic=.16*arc(5.12,.2)-.13*arc(5.3,.3),jelly=gulps.reduce((a,b)=>a+(t>b+.3?.09*Math.exp(-(t-b-.3)*3)*sin((t-b-.3)*17):0),0)+(t>4.55?.1*Math.exp(-(t-4.55)*2.2)*sin((t-4.55)*17):0)
  const belly=x-.31*size,flip=k(3.35,.6),fly:[number,number]=[mix(belly-46,212,flip),mix(434,236,flip)-90*sin(PI*flip)],poke=k(4.15,.4),bounce=k(4.55,.55)
  return <Cam z={1.02-.02*g} x={400} y={mix(225,222,g)}>
    <Shore t={t} sea={0} bed/>
    <Suck t={t} to={[x-.33*size,GROUND-.54*size]} k={gulps.reduce((a,b)=>a+timing(t).span(b-.25,b+.35,.12),0)} n={16}/>
    <Row t={t} of={who=>{const [sx,sy]=squeezed(who,g),scared:Mood=t<1?'daze':'o'
      if(who==='crab')return t<3.35?{x:mix(262,belly-46,e(.3,.45)),y:434,kick:t>.8?1:0,hop:t<.8?14*abs(sin(t*14)):0,r:t>1?-10+8*sin(t*22):0,squash:-.1*gulps.reduce((a,b)=>a+arc(b+.05,.4),0),s:104}:{x:fly[0],y:fly[1]+(flip>=1?5*sin(t*4)-16*arc(5.5,.4):0),r:flip*720,kick:1,s:mix(104,86,flip),z:500}
      if(who==='yellow')return {x:t<4.15?sx:bounce>0?mix(336,sx,bounce):mix(sx,336,poke),y:sy,hop:bounce>0?170*sin(PI*bounce):40*sin(PI*poke),r:bounce>0?-360*bounce:0,mood:t<1?'daze':t<4.15?'o':t<4.55?'shut':'joy',arm:t>4.1&&t<4.6?1.2:t>5?.6*sin(t*10):-.3,look:1,squash:.14*arc(4.5,.15)+.15*arc(5.08,.3)}
      return {x:sx,y:sy,mood:t>5.1&&who!=='octo'?'joy':scared,look:1,arm:t<1?-.6:t>5.1?.7*sin(t*9+sx):.2,hop:18*arc(1.05,.3)+18*arc(2.15,.3)+(t>5.1?16*abs(sin(t*7+sx)):0),r:g>0&&t<4?-7*sin(PI*((t*.9)%1)):0,squash:who==='big'&&flip>=1?.12*arc(3.93,.3)+.1*arc(5.5,.3):0,...(who==='big'&&t>5.42?{mood:'shut' as Mood,arm:.9*sin(t*22),wet:1}:{})}}}/>
    {/* 打一個嗝，漏出一小口水，噴了大魚一臉 */}
    <Water from={[x-.32*size,GROUND-.62*size]} to={[250,286]} k={k(5.3,.2)} t={t} power={.05} fade={e(5.72,.2)}/>
    <Ele act={act} x={x} size={size} t={t} pulse={pulse} squash={-jelly+.02*sin(t*9)*g+hic} r={t<.8?0:2.5*sin(t*3)*(1-g*.4)} hop={20*arc(.38,.3)+34*arc(5.28,.35)}/>
    {/* 肚子裡的水在晃：一圈一圈往外 */}
    {g>.3&&seq(2).map(i=>{const u=(t*.8+i/2)%1;return <ellipse key={i} cx={x-.01*size} cy={GROUND-.27*size} rx={size*.19*u} ry={size*.15*u} fill="none" stroke="#bff0ff" strokeWidth="5" opacity={(1-u)*.8*g}/>})}
    {gulps.map(a=><Ring key={a} x={x} y={GROUND+6} k={k(a+.25,.5)} w={280}/>)}<Pop x={208} y={236} k={k(3.93,.4)}/><Pop x={376} y={300} k={k(4.55,.4)}/><Splash x={236} y={296} k={k(5.48,.5)} s={.5}/>
  </Cam>
}
/** 被沖破一個洞的雲：洞上面還有嚇到的眼睛 */
const Donut=({x,y,s=1,t}:{x:number;y:number;s?:number;t:number})=><At x={x} y={y} s={s}><path fillRule="evenodd" d="M-150 34Q-196 -6 -146 -46Q-136 -112 -66 -96Q-14 -146 52 -106Q132 -118 140 -52Q196 -16 146 36Q92 78 10 58Q-86 78 -150 34ZM-62 -8A62 38 0 1 0 62 -8A62 38 0 1 0 -62 -8Z" fill="#fff" stroke="#8fb8d8" strokeWidth="7" strokeLinejoin="round"/>{[-1,1].map(d=><g key={d}><circle cx={d*34} cy="-76" r="17" fill="#fff" stroke={ink} strokeWidth="5"/><circle cx={d*34+3*sin(t*9)} cy="-72" r="7" fill={ink}/></g>)}<ellipse cy="46" rx="11" ry="8" fill="#8d2446" stroke={ink} strokeWidth="4"/></At>
const Hang=({t,x=MASS.x,y=MASS.y,s=1}:{t:number;x?:number;y?:number;s?:number})=><Blob x={x} y={y+5*sin(t*2)} rx={MASS.rx*s} ry={MASS.ry*s} t={t}/>
/** 那團水在地上的影子 */
const Shade=({x=MASS.x,k=1}:{x?:number;k?:number})=>k<=0?null:<ellipse cx={x} cy={410} rx={225*k} ry={30*k} fill="#3a2a5a" opacity={.2*k}/>
function Spray({t,pulse}:P){
  const {ease:e,k,arc,span}=timing(t),boom=1.35,out=e(boom,1.6),size=mix(FULL.size,EL,out),x=mix(FULL.x,EX,out),act=poses(t,[[0,'inhale'],[1.15,'spout'],[3.7,'spout'],[4.35,'show'],[5.1,'know'],[5.75,'surprised']])
  const on=t>=boom&&t<3.85,from=nose('spout',x,GROUND,size),reach=k(boom,.62),cloud=-178,hole=t>boom+.42,up=span(1.62,3.75,.55),grow=e(1.95,1.5),sink=e(3.35,1)
  const topY=mix(cloud-170,MASS.y,sink),topX=mix(from[0],MASS.x,sink),drip=k(5,.42),W=70,bend=(y:number)=>10*sin(y*.02+t*16)
  const colTop=t<3.6?mix(from[1],topY,reach):mix(topY,topY+150,e(3.6,.25))
  const column=(w:number)=>{const n=12,ys=seq(n+1).map(i=>mix(from[1]+6,colTop,i/n));return `M${ys.map((y,i)=>`${from[0]-w*(.42+.58*i/n)+bend(y)} ${y}`).join('L')}L${ys.slice().reverse().map((y,i)=>`${from[0]+w*(.42+.58*(n-i)/n)+bend(y)} ${y}`).join('L')}Z`}
  return <g transform={shake(t,boom,1)}><g transform={shake(t,boom+.42,.5)}><Cam z={1+.05*arc(.9,.5)-.1*up} x={mix(400,520,up)} y={mix(225,mix(-120,-262,e(2.35,.7)),up)}>
    <Shore t={t} sea={0} bed/><Shade k={e(3.6,.8)}/>
    <Row t={t} of={who=>{const [sx,sy]=squeezed(who,1-e(boom+.1,.7)),on2=t>boom&&t<4.6
      if(who==='crab')return t<1.4?{x:212,y:236+5*sin(t*4),kick:1,z:500}:{...leap([212,236],[SEAT.crab[0],SEAT.crab[1]],k(1.4,.6),70),r:-360*k(1.4,.6)}
      return {x:sx,y:sy,hop:60*arc(boom+.05,.5),mood:t<1.1?'shut':on2||who==='big'&&t>4.9&&t<5.42?'o':t>4.9?'joy':'o',arm:t<1.1?1.25:t>4.4?.6*sin(t*8+sx):.6,r:who==='big'&&t>4.6&&t<5.5?-9:0,squash:.1*arc(boom+.5,.3)+(who==='big'?.18*arc(5.42,.3):0)}}}/>
    {/* 一根大水柱衝上天 */}
    {on&&<g opacity={1-k(3.7,.15)} strokeLinejoin="round"><path d={column(W)} fill="#3dbcf2" stroke="#1673c8" strokeWidth="9"/><path d={column(W*.45)} fill="#9be8ff"/>{seq(16).map(i=>{const u=(t*1.8+i/16)%1,y=mix(from[1],colTop,u),w=W*(.42+.5*u);return <path key={i} d={`M${from[0]-w*.8+bend(y)} ${y+22}Q${from[0]+bend(y)} ${y-30} ${from[0]+w*.8+bend(y)} ${y+6}`} fill="none" stroke="#fff" strokeWidth={5+5*u} strokeLinecap="round" opacity=".9"/>})}
      {reach<1&&seq(9).map(i=><circle key={'h'+i} cx={from[0]+(i-4)*22+bend(colTop)} cy={colTop+abs(i-4)*11+7*sin(t*20+i)} r={24+i%3*7} fill={i%2?'#fff':'#c9f5ff'} stroke="#3aa5e2" strokeWidth="4"/>)}</g>}
    {!hole?<g><image href="/props/cloud-happy.png" x={from[0]-160} y={cloud-190} width="320" height="320"/></g>:<Donut x={from[0]+260*e(3.5,1)} y={cloud+10-26*arc(boom+.42,.4)+8*sin(t*3)} s={1.12} t={t}/>}
    {hole&&t<2.7&&seq(9).map(i=>{const u=k(boom+.42,.8),a=-PI*(i/8);return <circle key={i} cx={from[0]+cos(a)*210*u} cy={cloud-20+sin(a)*150*u+120*u*u} r={(24+i%3*8)*(1-u)} fill="#fff" stroke="#8fb8d8" strokeWidth="5"/>})}
    {grow>0&&<Hang t={t} x={topX} y={topY} s={grow*(1+.06*sin(t*7)*(1-sink))}/>}
    <Suck t={t} to={nose('inhale',x,GROUND,size)} k={span(.05,.9,.15)*.8} n={10}/>
    <Ele act={act} x={x} size={size} t={t} pulse={pulse} r={on?2.2*sin(t*24)*(1-k(3.5,.3)):0} squash={.17*e(.55,.5)*(t<boom?1:0)+(t<boom?.03*sin(t*44)*e(.6,.4):0)-.12*arc(boom,.4)+(on?.02*sin(t*30):0)} hop={36*arc(5.1,.4)}/>
    <Ring x={x} y={GROUND+6} k={k(boom,.7)} w={440}/><Impact x={from[0]} y={from[1]-20} k={k(boom,.5)} power={.6}/><Impact x={from[0]} y={cloud} k={k(boom+.42,.4)} power={.25}/>
    {/* 一滴水掉在大魚鼻子上 */}
    {t>5&&drip<1&&<path d="M0 -20Q18 6 0 16Q-18 6 0 -20Z" transform={`translate(366 ${mix(172,252,drip*drip)}) scale(1.6)`} fill="#4fc3f2" stroke="#1560b8" strokeWidth="4"/>}<Splash x={366} y={250} k={k(5.42,.5)} s={.32}/>
    <Mark x={x-6} y={92} k={span(5.75,6.3,.12)}>!</Mark>
  </Cam></g></g>
}
/** 結冰的光束：從鼻子到水團，一顆顆冰晶 */
const Frost=({from,to,k,t,power,fade=0}:{from:Point;to:Point;k:number;t:number;power:number;fade?:number})=>k<=.02||fade>=1?null:<g opacity={1-fade}><Water from={from} to={to} k={k} t={t} power={power*.6}/>{seq(9).map(i=>{const u=((t*1.6+i/9)%1)*k;return <At key={i} x={mix(from[0],to[0],u)+12*sin(i*3+t*8)} y={mix(from[1],to[1],u)+14*cos(i*2+t*7)} s={.8+.7*power} r={t*200+i*30}><path d={seq(3).map(j=>`M${-17*cos(j*PI/3)} ${-17*sin(j*PI/3)}L${17*cos(j*PI/3)} ${17*sin(j*PI/3)}`).join('')} stroke="#4ba6da" strokeWidth="11" strokeLinecap="round"/><path d={seq(3).map(j=>`M${-17*cos(j*PI/3)} ${-17*sin(j*PI/3)}L${17*cos(j*PI/3)} ${17*sin(j*PI/3)}`).join('')} stroke="#fff" strokeWidth="6" strokeLinecap="round"/></At>})}</g>
function TurnIce({t:real,power,pulse}:P){
  const hit=1.42,t=stop(real,hit,.15),{ease:e,k,arc,span}=timing(t),land=2.62,tilt=4.05,sneeze=6.05
  const ice=e(hit,.22)*(t<sneeze+.12?1:0),big=1+.22*power,LX=224,LY=312
  const down=k(2.3,land-2.3),up=e(sneeze+.15,.85),after=t>=sneeze+.12
  const mx=after?mix(LX,MASS.x,up):mix(MASS.x,LX,e(2,.6)),my=after?mix(LY,MASS.y,up)-60*sin(PI*up):t<2.3?MASS.y+(t>hit+.2?3*sin(t*50)*(t<2.3?1:0):5*sin(t*2)):mix(MASS.y,LY,down*down)-22*arc(land,.25)
  const tip2=Math.sin(PI/2*k(tilt,.42))**3,lift=e(5.15,.5),r=t<tilt?-7*span(3.1,tilt,.4)*abs(sin((t-3.1)*5)):t<5.15?-60*tip2:-60*(1-lift)+(t>5.65&&t<sneeze?11*e(5.65,.35):0)
  const act=poses(t,[[0,'surprised'],[.36,'inhale'],[1,'spout'],[hit+.35,'frozen'],[5.7,'frozen'],[sneeze,'blast'],[6.5,'dizzy'],[7.05,'surprised']]),from=nose('spout',EX)
  // 冰掉下來之前先跳開，再跳到冰上溜冰
  const ON:Partial<Record<Who,[number,number]>>={pink:[88,266],orange:[146,256],big:[232,254],yellow:[322,262]},topY=(who:Who)=>ON[who]![1]+6-(big-1)*70
  const quake=26*arc(tilt+.4,.35)
  return <g transform={shake(t,hit,power*.7)}><g transform={shake(t,land,power)}><g transform={shake(t,tilt+.4,.5)}><g transform={shake(t,sneeze,.7)}><Cam z={1+.05*span(3.7,5.9,.5)} x={mix(400,410,span(3.7,5.9,.5))} y={225}>
    <Shore t={t} sea={0} bed/><Shade x={mx} k={t<2.3?1:after?up:0}/>
    {t>=2&&t<sneeze+.12&&<Blob x={mx} y={my} rx={196*big} ry={80*big} t={t} ice={1} r={mix(0,-3,down)}/>}
    <Row t={t} of={who=>{const [hx,hy]=SEAT[who],i=['octo','pink','orange','yellow','big','crab'].indexOf(who)
      if(who==='octo'||who==='crab'){const away=e(1.9,.45)-e(6.6,.5);return who==='octo'?{x:mix(hx,-70,away),hop:60*arc(1.9,.5)+quake,r:8*sin(t*5)}:{x:mix(hx,454,away),y:438,hop:50*arc(1.95,.4)+quake,kick:1}}
      const j=2.75+i*.09,[ox]=ON[who]!,slide=t>j+.5?46*sin((t-j-.5)*(2.1+i*.25)):0
      if(t<1.95)return {mood:t<hit?'joy':'o',arm:.5,hop:16*arc(hit,.3)}
      if(t<j){const side=who==='yellow'?486:who==='big'?-90:who==='orange'?-60:-40;return {...leap([hx,hy],[mix(hx,side,.9),hy],k(1.95,.4),90),mood:'o',arm:1}}
      if(t<sneeze+.05){const s0=who==='yellow'?486:who==='big'?-90:who==='orange'?-60:-40,p=leap([mix(hx,s0,.9),hy],[ox,topY(who)],k(j,.5),130),slip=t>4.9&&who==='orange';return {x:p.x+slide,y:p.y,hop:p.hop+quake,mood:'joy',arm:.9*sin(t*7+i),r:slip?-24*sin((t-4.9)*9):-.35*slide,s:SEAT[who][2]*(who==='big'?.84:.92),z:who==='big'?250:260,kick:0,look:0}}
      const v=k(sneeze+.05+i*.05,.75);return {...leap([ox+slide,topY(who)],[hx,hy],v,190),r:v*360*(i%2?1:-1),mood:v<1?'o':'daze',s:SEAT[who][2]*mix(.9,1,v),squash:.16*arc(sneeze+.8+i*.05,.25),arm:v<1?1:-.6}}}/>
    {(t<2||after)&&<g><Blob x={mx} y={my} rx={(after?MASS.rx*(.55+.45*up):MASS.rx)*(1-.13*ice)} ry={MASS.ry*(after?.7+.3*up:1)*(1+.05*ice)} t={t} ice={ice} wob={after?1+2*(1-up):1}/></g>}
    <Suck t={t} to={nose('inhale',EX)} k={span(.4,.95,.15)} color="#d9f7ff"/>
    <Frost from={from} to={[430,120]} k={k(1.02,.38)} t={t} power={power} fade={e(1.8,.2)}/>
    {/* 冰一路爬回他的鼻子 */}
    <Ele act={act} x={EX} t={t} pulse={pulse} r={r+(act.pose==='frozen'&&t<3.1?2.5*sin(t*34):0)+(t>4.6&&t<5.15?2.5*sin(t*30):0)} squash={load(t)+(t>sneeze-.3&&t<sneeze?-.1:0)} hop={t>1.77&&t<2.2?26*arc(1.77,.3):34*arc(sneeze,.35)}/>
    {act.pose==='frozen'&&t<3.2&&<Impact x={nose('frozen',EX)[0]} y={nose('frozen',EX)[1]} k={k(hit+.35,.45)} power={.2} color="#d9f7ff"/>}
    {t>3.1&&t<tilt&&seq(3).map(i=>{const u=(t*1.7+i/3)%1;return <path key={i} d="M0 -13Q12 4 0 11Q-12 4 0 -13Z" transform={`translate(${EX+30+i*26+30*u} ${150-30*sin(PI*u)+50*u}) scale(1.4)`} fill="#8fdcff" stroke="#2a86cc" strokeWidth="3" opacity={1-u}/>})}
    <Impact x={430} y={120} k={k(hit,.6)} power={power} color="#d9f7ff"/><Ring x={LX} y={398} k={k(land,.7)} w={300+160*power}/><Impact x={446} y={398} k={k(tilt+.4,.5)} power={.35}/>
    {t>land&&t<land+.8&&seq(10).map(i=>{const u=k(land,.8),d=i%2?1:-1;return <path key={i} d="M0 -14L11 0L0 14L-11 0Z" transform={`translate(${LX+d*(150+(60+i*18)*u)} ${392-(60+i%4*30)*sin(PI*u)}) rotate(${u*400}) scale(${1.3*(1-u*.6)})`} fill="#c4f1ff" stroke="#4b9fd2" strokeWidth="4"/>})}
    {/* 哈啾！鼻子的冰和大冰塊一起被噴碎，水又飛回天上 */}
    <Gust x={nose('blast',EX)[0]} y={nose('blast',EX)[1]} k={k(sneeze,.75)} reach={480} spread={190} drops={14}/><Impact x={300} y={300} k={k(sneeze+.1,.55)} power={.8} color="#d9f7ff"/><Splash x={230} y={390} k={k(sneeze+.12,.9)} s={1.5}/>
    {t>4.5&&t<5.2&&<Stars x={452} y={330} t={t} n={3}/>}
    <Word c="冰" t={t} mouth={nose('inhale',EX)} out={from} to={[400,150]} color="#1f8fe0"/>
  </Cam></g></g></g></g>
}
/** 浪撲到鏡頭上：水從底下漲上來蓋滿，再退下去；換場景就躲在它後面。k 0→1 漲、1→2 退 */
function Cover({k,t}:{k:number;t:number}){
  if(k<=0||k>=2)return null
  const y=mix(560,-90,k<1?k*(2-k):1-(k-1)**2),n=13
  return <g><path d={`M-40 ${y}${seq(n).map(i=>`Q${-40+(i+.5)*68} ${y-26*sin(i*2+t*9)-14} ${-40+(i+1)*68} ${y}`).join('')}V640H-40Z`} fill="#2f9fe8" stroke="#1673c8" strokeWidth="6"/>
    <path d={`M-40 ${y+120}${seq(n).map(i=>`q34 ${i%2?-34:26} 68 0`).join('')}V640H-40Z`} fill="#5cc4f5"/><path d={`M-40 ${y+280}${seq(n).map(i=>`q34 ${i%2?28:-32} 68 0`).join('')}V640H-40Z`} fill="#9be8ff"/>
    {seq(18).map(i=><circle key={i} cx={-20+i*50+8*sin(t*8+i)} cy={y+10*sin(t*10+i*2)} r={24+i*5%4*8} fill="#fff" stroke="#8fd3f2" strokeWidth="5"/>)}
    {/* 水裡：大家咻一下游過去 */}
    {seq(12).map(i=><circle key={'b'+i} cx={(i*137)%800} cy={y+170+(i*83)%360-90*k} r={8+i%4*5} fill="none" stroke="#fff" strokeWidth="5" opacity=".8"/>)}
    {(['big','orange','yellow','pink'] as Kind[]).map((kind,i)=><Swim key={kind} kind={kind} x={[620,900,960,820][i]-380*k} y={y+[330,235,370,480][i]} s={kind==='big'?1.7:1.15} t={t} r={8*sin(t*9+i)}/>)}</g>
}
function TurnWave({t:real,power,pulse}:P){
  const hit=1.42,t=stop(real,hit,.15),{ease:e,k,arc,span}=timing(t),from=nose('spout',EX),come=2.5,ride=3.25,crash=5.75
  const roll=k(hit+.08,.85),H=(345+150*power)*e(come,.55)*(1-.97*e(crash,.75)),far=span(2.45,5.75,.6)
  const wx=t<come?1500:track(t,[[come,1420],[ride,690],[3.9,560],[4.7,600],[crash,470],[6.55,-560]]),wy=GROUND+52
  const pan=1500*(e(ride-.35,.6)*.16+.84*clamp((t-3.3)/2.5)),bob=9*sin(t*4),push=span(4.15,5.6,.5),z=1-(.2+.08*power)*far+(.13+.03*power)*push,s=H/360
  // 大家在浪上的位置（相對浪腳、照浪的大小縮放）
  const spot=(a:number,b:number):Point=>[wx+a*s,wy+b*s]
  const SURF:Record<Who,[number,number,number]>={big:[70,-232,.92],orange:[-22,-170,.8],yellow:[150,-120,.76],pink:[36,-88,.72],octo:[206,-196,96],crab:[262,-96,74]}
  const elephantIn=ride-.12,washed=t>=6.1,eleP=spot(22,-338),slideX=track(t,[[6.1,430],[6.6,EX]]),lake=LAKE*e(5.95,.9)
  const act=poses(t,[[0,'surprised'],[.36,'inhale'],[1,'spout'],[hit+.35,'surprised'],[2.75,'happy'],[elephantIn,'swim'],[4.3,'jump'],[4.95,'know'],[5.6,'swim'],[6.1,'sit'],[6.95,'happy'],[7.6,'wave']])
  const world=t>=6.1
  return <g transform={shake(t,hit,power*.8)}><g transform={shake(t,2.6,.35)}><g transform={shake(t,crash+.35,power)}><Cam z={z} x={mix(mix(400,mix(400,wx-20,.35),far),wx-10,push)} y={mix(mix(225,225-90*(1/z-1)*1.35-22*far,far),wy-H*1.04,push)}>
    <Shore t={t} sea={lake} bed={t<6.1} pan={t<6.1?pan:0} wash={.5*span(5.9,6.9,.4)} home={e(6.55,.45)}/>
    <Shade k={1-k(hit,.3)}/>
    {t>=6.1&&<><Rock/><Pool t={t} k={.72}/></>}
    {roll<1&&<Blob x={mix(MASS.x,1060,roll*roll)} y={MASS.y-70*sin(PI*roll)} rx={MASS.rx*(1-.1*roll)} ry={MASS.ry*(1+.5*sin(PI*roll))} r={roll*300} t={t} wob={1+roll*2}/>}
    {t<6.1&&<Row t={t} of={who=>{const [hx,hy]=SEAT[who],got=who==='crab'||who==='octo'?ride+.62:ride+.12+(478-hx)/640;return t<got?{mood:t<hit?'joy':'o',arm:t>2.3?1:.3,look:1,hop:20*arc(hit,.3)+(t>2.2?16*abs(sin(t*9+hx)):0)}:{gone:true}}}/>}
    {/* 影子和地上的水先到，再來是那一面牆 */}
    {t>1.95&&t<3.2&&(()=>{const x=mix(980,500,k(1.95,1.05));return <g><path d={`M${x} 404Q${x+20} 372 ${x+120} 366T${x+420} 360H1500V462H${x+90}Q${x+10} 444 ${x} 404Z`} fill="#6fd2f6"/><path d={`M${x+150} 392q40 -12 80 0t80 0M${x+240} 420q40 -12 80 0t80 0`} stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round"/>{seq(12).map(i=><circle key={i} cx={x+(i<6?i*13:i*34-110)+6*sin(t*12+i)} cy={i<6?404-i*7+(i%2?18:0):366+4*sin(t*9+i)} r={13+i*5%4*4} fill="#fff" stroke="#8fd3f2" strokeWidth="4"/>)}</g>})()}
    {!world&&t>come&&<Wave x={wx} y={wy} h={H} t={t} curl={mix(.7,1,e(come,.8))+.05*sin(t*5)} back={1500}/>}
    {world&&t<6.7&&<Wave x={wx} y={wy} h={Math.max(H,60*(1-k(6.2,.5)))} t={t} back={700}/>}
    {t<6.1&&(['octo','crab','yellow','pink','orange','big'] as Who[]).map((who,i)=>{const fly=who==='orange'?arc(4.35,.75):who==='yellow'?arc(4.8,.75):who==='pink'?arc(5.1,.7):0;const [hx,hy]=SEAT[who],got=who==='crab'||who==='octo'?ride+.62:ride+.12+(478-hx)/640,u=e(got,.45);if(t<got)return null
      const [a,b,ss]=SURF[who],p=spot(a-(who==='orange'?60:0)*fly+16*sin(t*2.6+i),b+13*sin(t*3.4+i*2)),x=mix(hx-(who==='octo'?0:0),p[0],u),y=mix(hy-30,p[1],u)-60*sin(PI*u)-150*fly
      return who==='octo'||who==='crab'?<g key={who}><Prop name={who==='octo'?'octopus':'crab'} x={x} y={y+40} size={ss*(1.15+.2*power)} r={14*sin(t*5+i)}/></g>:<Swim key={who} kind={who} x={x} y={y} s={ss*(who==='big'?1.25:1)*(1+.2*power)} t={t} r={12*sin(t*3.4+i*2)-6+(fly>0?50*cos(PI*clamp((t-(who==='orange'?4.35:who==='yellow'?4.8:5.1))/.75)):0)}/>})}
    {/* 他站在最高的浪頭上衝浪 */}
    {t<elephantIn&&<><Suck t={t} to={nose('inhale',EX)} k={span(.4,.95,.15)}/><Water from={from} to={[430,110]} k={k(1.02,.38)} t={t} power={power} fade={e(1.75,.2)}/><Ele act={act} x={EX} t={t} pulse={pulse} right={t>=hit+.35} squash={load(t)} hop={act.pose==='happy'?26*abs(sin(t*9)):50*arc(hit+.35,.35)}/></>}
    {t>=elephantIn&&!washed&&(()=>{const u=e(elephantIn,.5),fall=e(crash,.36),x=mix(EX,eleP[0],u),y=mix(GROUND,eleP[1]+62*s,u)+bob;return <g transform={`rotate(${-8+7*sin(t*3)-10*fall} ${x} ${y})`}><Crew who="waveelephant" act={act} x={x} y={y} size={EL*(1.12+.1*power)} t={t} hop={70*sin(PI*u)*(u<1?1:0)+24*pulse} shadow={false}/>
      {seq(7).map(i=><circle key={i} cx={x-120+i*42} cy={y-6+6*sin(t*11+i*2)} r={20+i%3*7} fill="#fff" stroke="#8fd3f2" strokeWidth="4"/>)}</g>})()}
    {washed&&<><Ele act={act} x={slideX} t={t} pulse={pulse} hop={act.pose==='sit'?0:28*abs(sin((t-6.95)*7))} r={act.pose==='sit'?-12*(1-k(6.1,.5)):0} squash={.12*arc(6.6,.3)}/>{t<7&&<Splash x={slideX-60} y={400} k={k(6.1,.7)} s={.8}/>}</>}
    <Splash x={210} y={330} k={k(crash+.35,1)} s={1.6+.8*power}/><Splash x={120} y={330} k={k(crash+.55,.9)} s={1.2}/>
    <Impact x={420} y={112} k={k(hit,.6)} power={power}/><Word c="浪" t={t} mouth={nose('inhale',EX)} out={from} to={[410,160]}/>
    <Mark x={EX+6} y={96} k={span(hit+.35,2.5,.12)}>!</Mark>
  </Cam><Speed t={t} k={span(3.35,5.6,.3)*.8} dir={-1}/><Cover k={k(5.79,.3)+k(6.12,.34)} t={t}/></g></g></g>
}
/** 偷字怪的石頭：在水池後面 */
const Rock=()=><Prop name="boulder" x={ROCK.x} y={440} size={270} w={1.12} h={.72}/>
const Sack=({t,x=SACK.x,y=SACK.y,size=SACK.size,r=0,puff=0}:{t:number;x?:number;y?:number;size?:number;r?:number;puff?:number})=><Prop name="sack-huge" x={x} y={y} size={size} r={r+1.5*sin(t*3)} w={1+puff+.015*sin(t*4)} h={1-puff-.015*sin(t*4)}/>
function Fall({t,pulse}:P){
  const {ease:e,k,arc,span}=timing(t),hit=2.35,drop=3.15,u=k(hit,drop-hit),v=k(hit,.75),wx=track(t,[[1.35,1240],[hit,330],[3,-420]]),h=215*span(1.35,2.75,.3)
  const thief=poses(t,[[0,'jump'],[.46,'laugh'],[.85,'lift'],[1.45,'smug'],[2.05,'surprised']]),toss=t>.8&&t<1.45?90*sin(PI*k(.8,.65)):0
  const act=poses(t,[[0,'wave'],[.45,'angry'],[.9,'stomp'],[1.5,'surprised'],[1.75,'jump'],[2.4,'surprised'],[3.4,'laugh'],[4.75,'surprised'],[5.4,'scared']])
  const wet=poses(t,[[0,'surprised'],[3.62,'surprised'],[4.15,'angry'],[4.7,'scared'],[5.25,'melt']]),dark=.3*e(4.6,1.4),near=span(3.4,6.4,.6)
  return <g transform={shake(t,hit,.8)}><g transform={shake(t,drop,.6)}><Cam z={1+.14*span(.5,1.5,.35)+.12*near} x={mix(mix(400,340,span(.5,1.5,.35)),388,near)} y={mix(mix(225,204,span(.5,1.5,.35)),244,near)}>
    <Shore t={t} sea={LAKE} home={1} worry={t>4.7}/>
    <Rock/>{t<hit&&<Sack t={t} x={mix(-90,286,k(.08,.5))} y={ROCK.top+6-toss-80*sin(PI*k(.08,.5))} size={172} r={toss*.2-360*(1-k(.08,.5))*(t<.58?1:0)} puff={.12*arc(1.42,.25)}/>}
    {t<hit&&<Crew who="inkthief" act={thief} x={mix(-180,176,k(0,.46))} y={ROCK.top+4} size={275} right t={t} hop={56*sin(PI*k(0,.46))+(t<.46?0:1)*(thief.pose==='laugh'?14*abs(sin(t*9)):0)} r={thief.pose==='smug'?-5:thief.pose==='surprised'?-10:4*sin(t*6)} shadow={false}/>}
    <Pool t={t} dark={dark} k={mix(.72,1,e(hit,.4))}/>
    <Ele act={act} x={EX+track(t,[[.9,0],[1.3,-26],[1.75,0]])} t={t} pulse={pulse} hop={act.pose==='jump'?120*sin(PI*k(1.75,.65)):act.pose==='laugh'?18*abs(sin(t*9)):act.pose==='wave'?20*abs(sin(t*8)):0} squash={.14*arc(1.3,.2)+.14*arc(2.4,.25)+(act.pose==='laugh'?.05*sin(t*18):act.pose==='scared'?.03*sin(t*26):0)}/>
    <Ring x={EX-60} k={k(1.3,.45)} w={170}/>
    {/* 浪尾巴：大浪象跳過去，石頭上的他沒看見 */}
    {t>1.35&&t<3&&<Wave x={wx} y={GROUND+44} h={h} t={t} back={520}/>}
    {t>=hit&&u<1&&<Body pose="scared" x={mix(180,POOL.x,u)} y={mix(170,400,u*u)-120*sin(PI*u)} size={TH} r={-560*u}/>}
    {t>=hit&&<Sack t={t} x={mix(286,SACK.x,v)} y={mix(ROCK.top,SACK.y,v*v)-150*sin(PI*v)} r={-360*v} puff={.2*arc(hit+.75,.3)}/>}
    {t>=3.62&&<><InPool act={wet} t={t} dark={dark} hop={50*arc(3.6,.4)+(wet.pose==='angry'?8*abs(sin(t*14)):0)} right={t<4.7&&t>4.15}/><Wisps t={t} k={e(4.6,1.2)}/></>}
    {t>=drop&&t<3.75&&seq(8).map(i=>{const w=(t*2+i/8)%1;return <circle key={i} cx={POOL.x+(i-3.5)*15} cy={POOL.y-26*w} r={(6+i%3*5)*(1-w*.5)} fill="#dff8ff" stroke="#2a86cc" strokeWidth="3"/>})}
    <Impact x={210} y={200} k={k(hit,.55)} power={.6}/><Splash x={210} y={300} k={k(hit,.8)} s={1.1}/><Splash x={POOL.x} y={POOL.y} k={k(drop,.8)} s={1.6}/><Splash x={POOL.x} y={POOL.y+6} k={k(3.66,.45)} s={.6}/>
    <Mark x={196} y={64} k={span(2.05,hit,.08)} size={74}>!</Mark>
  </Cam></g></g>
}
/** 他化得剩一點點的時候，在黑水裡伸手 */
const Tiny=({t,size=TINY,x=POOL.x,hop=0,right=false}:{t:number;size?:number;x?:number;hop?:number;right?:boolean})=><InPool act={still('melt')} t={t} dark={1} size={size} x={x} right={right} hop={hop+6*abs(sin(t*7))} r={7*sin(t*8)}/>
/** 快化光那一段的鏡頭：small 的結尾、save 的開頭共用 */
const SOS={z:1.14,x:392,y:250}
function Small({t,pulse}:P){
  const {ease:e,k,arc,span}=timing(t),cuts=[.75,1.8,2.85,3.85],n=cuts.reduce((a,b)=>a+e(b,.28),0)/4,size=mix(TH,TINY,n),dark=mix(.3,1,e(.3,2.6))
  const ex=track(t,[[0,EX],[1.1,EX],[1.5,566],[2.2,566],[2.6,EX+14],[3.2,EX],[3.55,558],[4.3,558],[4.6,612],[4.95,540],[5.3,612],[5.65,EX]]),act=poses(t,[[0,'scared'],[.5,'surprised'],[1.1,'dash'],[1.5,'reach'],[2.2,'surprised'],[2.65,'flee'],[3.2,'dash'],[3.55,'reach'],[4.3,'surprised'],[4.42,'dash'],[5.65,'scared']])
  const lunge=(a:number)=>-12*arc(a,.55),bounce=cuts.reduce((a,b)=>a+arc(b,.3),0)
  const near=.22*span(3.75,5.75,.5)
  return <Cam z={mix(1.12,SOS.z,e(0,2))+near} x={mix(388,SOS.x,e(0,2))+30*near} y={mix(244,SOS.y,e(0,2))+120*near}>
    <Shore t={t} sea={LAKE} home={1} worry/><Rock/><Sack t={t} puff={.05*bounce}/>
    <Pool t={t} dark={dark}/><Wisps t={t} k={1.15}/>
    <InPool act={still('melt')} t={t} dark={dark} size={size*(1+.12*bounce)} hop={8*abs(sin(t*6))+14*bounce} r={6*sin(t*7)}/>
    {cuts.map((a,i)=><g key={a}><Ink x={POOL.x} y={POOL.y-mix(150,50,i/3)} k={k(a,.8)} n={10} reach={170-i*18}/><Ring x={POOL.x} y={POOL.y} k={k(a,.6)} w={220} color="#8a76d8"/></g>)}
    <Ele act={act} x={ex} t={t} pulse={pulse} r={lunge(1.55)+lunge(3.6)} hop={(t>1.1&&t<1.5||t>3.2&&t<3.55||t>4.42&&t<5.65?18*abs(sin(t*13)):0)+(act.pose==='surprised'||act.pose==='flee'?22*abs(sin(t*10)):0)} right={t>=2.65&&t<3.2||t>=4.42&&t<4.6||t>=4.95&&t<5.3} squash={act.pose==='scared'?.03*sin(t*28):0}/>
    {/* 救命：喊出來的弧線 */}
    {[.5,1.5,2.5,3.5,4.5,5.4].map((a,i)=>{const u=k(a,.7);return u>0&&u<1&&[-1,1].map(d=><path key={a+'-'+d} d={`M${POOL.x+d*(size*.34+46*u)} ${POOL.y-size*.62-16}q${d*18} 24 0 48`} fill="none" stroke="#fff" strokeWidth={9*(1-u)+2} strokeLinecap="round" opacity={1-u}/>)})}
  </Cam>
}
function SaveBubble({t:real,power,pulse}:P){
  const hit=1.42,t=stop(real,hit,.13),{ease:e,k,arc,span}=timing(t),burst=6.62,R=(102+32*power)*e(hit,.35),jumps=[3.05,3.95,4.85],high=120+70*power
  const tip=nose('blast',EX),by=t<2?POOL.y-78:track(t,[[2,POOL.y-78],[3,206],[3.6,168],[4.4,128],[5.1,92],[5.6,60-high*.62],[6.6,30-high*.62]])+9*sin(t*3),bx=POOL.x+track(t,[[2,0],[3,-30],[4,20],[5.05,30],[5.7,-20],[6.6,-10]])+14*sin(t*2)
  const fall=k(burst,.62),ty=mix(by+40,POOL.y,fall*fall),size=mix(TINY,TINY*1.36,e(hit,.4)-fall)
  const jx=track(t,[[0,EX],[2.6,EX],[2.95,560],[4.6,560],[4.85,520],[5.6,540],[6.4,EX]]),jh=jumps.map((a,i)=>[a,i===2?170:90+i*24]).reduce((a,[b,h])=>a+h*arc(b,.62),0)
  const act=poses(t,[[0,'scared'],[.36,'inhale'],[1,'blast'],[2.05,'happy'],[2.6,'surprised'],[2.8,'dash'],[3.05,'reach'],[3.7,'ponder'],[3.95,'reach'],[4.6,'angry'],[4.85,'jump'],[5.5,'surprised'],[6.1,'dash'],[6.4,'surprised'],[7.25,'cry'],[7.75,'scared']])
  const up=span(4.9,burst+.1,.5),bird=k(5.7,.92),boing=arc(5.12,.4)
  return <g transform={shake(t,hit,power*.7)}><Cam z={mix(SOS.z,1,e(1.7,.5))+(SOS.z-1)*e(7.2,.5)-.24*up} x={mix(SOS.x,400,e(1.7,.5)-e(7.2,.5))} y={mix(SOS.y,225,e(1.7,.5)-e(7.2,.5))-96*up}>
    <Shore t={t} sea={LAKE} home={1} worry/><Rock/><Sack t={t}/><Pool t={t} dark={1}/>
    {(t<hit||t>burst+.62)&&<><Wisps t={t} k={1.15}/><Tiny t={t} hop={t>burst+.62?40*arc(burst+.62,.35):0}/></>}
    <Suck t={t} to={nose('inhale',EX)} k={span(.4,.95,.15)} color="#ffd6f4"/>
    {t>1.6&&t<7&&seq(5+Math.round(8*power)).map(i=>{const u=((t-1.6)*.33+i*.27)%1;return <Bubble key={i} x={(i%2?690:20)+i*37%110+18*sin(t*2+i)} y={400-560*u} r={(12+i%4*8)*(1-abs(u-.5)*.4)} t={t+i}/>})}
    <Ele act={act} x={jx} t={t} pulse={pulse} hop={jh+(t>2.8&&t<3.05||t>6.1&&t<6.4?14*abs(sin(t*13)):act.pose==='happy'?18*abs(sin(t*9)):0)} squash={load(t)+jumps.reduce((a,b)=>a+.16*arc(b-.16,.16)+.14*arc(b+.62,.22),0)} right={t>6.1&&t<6.4} r={t>1&&t<1.9?4:-10*clamp(jh/90)}/>
    {/* 一長串泡泡從鼻子噴出去 */}
    {t>1&&t<2.1&&seq(16+Math.round(14*power)).map(i=>{const u=(t-1-i*.024)/.42;if(u<=0||u>=1)return null;const q=(i*.618)%1-.5;return <Bubble key={i} x={mix(tip[0],POOL.x+30,u)+q*40*u} y={mix(tip[1],POOL.y-76,u)+q*(60+60*power)*u} r={9+(i*7%5)*5+12*power*u} t={t+i}/>})}
    {t>=hit&&t<burst+.62&&<g><Body pose={t<2.3?'surprised':t<3.2?'happy':t<4.4?'giggle':t<5.05?'smug':t<burst?'scared':'surprised'} x={t<burst?bx:mix(bx,POOL.x,fall)} y={t<burst?by:ty-34} size={size} r={t<burst?(t>5.05&&t<5.9?-360*e(5.05,.8):12*sin(t*4)):fall*400}/></g>}
    {t>=hit&&t<burst&&<Bubble x={bx} y={by} r={R*(1+.12*boing)} t={t*(1+boing)}/>}
    <Impact x={POOL.x+10} y={POOL.y-70} k={k(hit,.55)} power={power} color="#ffe3f7"/><Splash x={POOL.x} y={POOL.y} k={k(2.02,.5)} s={.55} dark={1}/><Pop x={bx} y={by+R} k={k(5.12,.45)}/>
    {/* 小鳥路過，啄一下 */}
    {t>5.7&&t<7.5&&(()=>{const x=t<burst?mix(-190,bx-R-44,bird):mix(bx-R-44,1000,k(burst,.8)),y=by+(t<burst?0:-60*k(burst,.6));return <image href="/props/swallow.png" x={x-85} y={y-95+8*sin(t*20)} width="170" height="170" transform={`translate(${2*x} 0) scale(-1 1)`}/>})()}
    <Pop x={bx} y={by} k={k(burst,.5)} color="#ff9fe0"/><Splash x={POOL.x} y={POOL.y} k={k(burst+.62,.8)} s={1.1} dark={1}/>
    <Word c="泡" t={t} from={[452,140]} mouth={nose('inhale',EX)} out={tip} to={[POOL.x+20,210]} color="#e0559f"/>
  </Cam></g>
}
/** 大浪象噴出來的沙：一大股往前衝的沙粒 */
function SandJet({from,to,t,on,power}:{from:Point;to:Point;t:number;on:number;power:number}){
  if(on<=0)return null
  const w=26+44*power,n=9,pts=seq(n).map(i=>{const u=i/(n-1);return {x:mix(from[0],to[0],u),y:mix(from[1],to[1],u)-34*sin(PI*u)+(4+9*u)*sin(u*8-t*17)}}),d=(k:number)=>swipe(pts.map(p=>({x:p.x,y:p.y})),w*k,false)
  return <g opacity={on}><path d={d(2.3)} fill="#d99b3e" stroke="#9c6526" strokeWidth="5"/><path d={d(1.5)} fill="#ffd36e"/>{seq(34).map(i=>{const u=(t*2.6+i*.137)%1,q=((i*.618)%1-.5)*w*(1+1.6*u);return <circle key={i} cx={mix(from[0],to[0],u)} cy={mix(from[1],to[1],u)-34*sin(PI*u)+q} r={4+i%4*2.5} fill={i%3?'#ffe6a0':'#c98a35'} stroke="#9c6526" strokeWidth="1.5"/>})}</g>
}
/** 沙子吸完黑水剩下的小沙堆（sorry 開頭也在） */
const MOUND={w:178,h:30}
function SaveSand({t:real,power,pulse}:P){
  const hit=1.42,t=stop(real,hit,.14),{ease:e,k,arc,span}=timing(t),tip=nose('blast',EX),full=92+76*power,grows=[3.02,3.72,4.42]
  const h=t<hit?0:mix(full*e(hit,.85),MOUND.h,e(2.95,1.6)),w=mix(150+80*power+40*e(hit,.8),MOUND.w,e(2.95,1.6)),wet=e(2.3,.7)*(1-e(3.1,1.4)),pool=1-e(1.7,.9)
  const n=grows.reduce((a,b)=>a+e(b,.22),0)/3,size=mix(TINY,TH,n),spin=t>5.05&&t<6.05,ty=mix(432-h*.72,GROUND+6,e(4.4,.4))
  const thief=poses(t,[[0,'surprised'],[3.02,'surprised'],[3.72,'ponder'],[4.42,'happy'],[5.05,'cold'],[6.05,'smug'],[6.55,'surprised'],[7.15,'ponder'],[7.6,'sad']])
  const act=poses(t,[[0,'scared'],[.36,'inhale'],[1,'blast'],[2.55,'ponder'],[3.02,'surprised'],[4.42,'happy'],[5.15,'scared'],[6.05,'dizzy'],[6.5,'sneeze'],[6.85,'laugh'],[7.6,'show']])
  return <g transform={shake(t,hit,power)}><g transform={shake(t,4.42,.35)}><Cam z={mix(SOS.z,1,e(1.7,.5))+.1*span(2.8,5,.4)} x={mix(SOS.x,400,e(1.7,.5))} y={mix(SOS.y,225,e(1.7,.5))+8*span(2.8,5,.4)}>
    <Shore t={t} sea={LAKE} home={1} worry={t<3}/><Rock/><Sack t={t}/><Pool t={t} dark={1} k={pool}/>
    {t<hit+.2&&<><Wisps t={t} k={1.15}/><Tiny t={t}/></>}
    <Suck t={t} to={nose('inhale',EX)} k={span(.4,.95,.15)} n={18} color="#ffd36e"/>
    {t>=grows[0]&&<><Heap x={POOL.x} w={w} h={h} wet={wet}/><Crew who="inkthief" act={thief} x={POOL.x+(spin?0:0)} y={ty} size={size*(1+grows.reduce((a,b)=>a+.14*arc(b,.3),0))} t={t} right={thief.pose==='surprised'&&t>6||thief.pose==='smug'||thief.pose==='ponder'&&t>7} r={spin?13*sin(t*36):0} hop={46*arc(3.02,.4)+30*arc(3.72,.35)+60*arc(4.42,.45)} squash={grows.reduce((a,b)=>a+.16*arc(b-.12,.14),0)+(spin?.05*sin(t*44):0)}/></>}
    {t<grows[0]&&<><Heap x={POOL.x} w={w} h={h} wet={wet}/>{/* 沙堆裡伸出一隻手揮一揮 */}{t>2.35&&<path d={`M${POOL.x} ${434-h*.9}q${-6+8*sin(t*13)} -22 ${10*sin(t*13)} -40m-11 -10l6 11m5 -19v17m13 -10l-8 12`} transform={`translate(0 ${26*(1-k(2.35,.2))})`} stroke="#2b2256" strokeWidth="13" strokeLinecap="round" fill="none"/>}</>}
    {/* 沙子一口一口把黑水吸上來 */}
    {t>2.2&&t<3.3&&seq(8).map(i=>{const u=((t-2.2)*1.3+i/8)%1;return <circle key={i} cx={POOL.x+(i-3.5)*46*(1-u*.6)} cy={424-h*.8*u} r={(13-i%3*2)*(1-u)} fill="#241d49"/>})}
    <SandJet from={tip} to={[mix(tip[0],POOL.x,k(1.02,.38)),mix(tip[1],POOL.y-h*.7-10,k(1.02,.38))]} t={t} on={t<1.02?0:1-e(2.35,.2)} power={power}/>
    <Ele act={act} x={EX+track(t,[[5.05,0],[5.5,40],[6.6,30],[7,0]])} t={t} pulse={pulse} squash={load(t)+(act.pose==='laugh'?.05*sin(t*18):0)} r={t>1&&t<2.4?4+2*sin(t*22):act.pose==='scared'?9:t>6.5&&t<6.8?9:0} hop={act.pose==='happy'?24*abs(sin(t*9)):act.pose==='laugh'?14*abs(sin(t*9)):28*arc(3.02,.35)}/>
    {spin&&seq(26).map(i=>{const u=((t-5.05)*1.7+i*.113)%1,a=-PI*((i*.618)%1),d=90+260*u;return <circle key={i} cx={POOL.x+cos(a)*d} cy={250+sin(a)*d*.7+150*u*u} r={(8+i%3*4)*(1-u*.4)} fill={i%3?'#ffd36e':'#c98a35'} stroke="#9c6526" strokeWidth="2.5"/>})}
    {/* 沙子全甩到大浪象頭上 */}
    {t>5.45&&t<6.85&&(()=>{const u=e(5.45,.4),g=k(6.62,.23),lift=act.pose==='dizzy'||t>6.05&&t<6.5?40:0;return <g opacity={1-g} transform={`translate(${EX+34} ${mix(-20,166+lift,u)-120*g}) scale(${.5+.5*u})`}><path d="M-86 16Q-60 -18 -36 -26Q-6 -66 34 -34Q66 -20 88 16Q0 34 -86 16Z" fill="#ffd36e" stroke="#9c6526" strokeWidth="6" strokeLinejoin="round"/><circle cx="-20" cy="-8" r="5" fill="#c98a35"/><circle cx="30" cy="-10" r="5" fill="#c98a35"/></g>})()}
    {t>6.62&&t<7.3&&seq(12).map(i=>{const u=k(6.62,.6),a=i*2.4;return <circle key={i} cx={EX+30+cos(a)*190*u} cy={130+sin(a)*110*u+130*u*u} r={11*(1-u)} fill="#ffd36e" stroke="#9c6526" strokeWidth="3"/>})}
    <Impact x={POOL.x} y={POOL.y-40} k={k(hit,.6)} power={power} color="#ffe9b0"/>{grows.map(a=><Pop key={a} x={POOL.x} y={ty-size*.4} k={k(a,.45)}/>)}<Ring x={POOL.x} k={k(4.85,.5)} w={260}/>
    <Word c="沙" t={t} from={[452,140]} mouth={nose('inhale',EX)} out={tip} to={[POOL.x,200]} color="#d9812a"/>
  </Cam></g></g>
}
/** 海球拿在哪裡：sorry 的結尾、sea 的開頭共用 */
const ORB={x:462,y:232,r:50},GIVE=318
function Sorry({t,pulse}:P){
  const {ease:e,k,arc,span}=timing(t),dig=2.15,pull=2.95,x=track(t,[[0,POOL.x],[1.45,POOL.x],[1.95,196],[3.75,196],[4.5,GIVE]]),got=e(5.35,.3)
  const thief=poses(t,[[0,'sad'],[.95,'ponder'],[1.45,'walk'],[1.95,'sneak'],[pull+.12,'surprised'],[3.4,'lift'],[4.5,'reach']]),right=t>=3.55,ex=track(t,[[0,EX],[4.5,EX],[4.95,610],[5.4,604]])
  const act=poses(t,[[0,'show'],[.35,'ponder'],[1.6,'listen'],[pull+.1,'surprised'],[4.3,'happy'],[4.95,'reach']])
  const rise=e(pull,.7),deflate=e(pull-.1,.8),hop=t>1.45&&t<1.95||t>3.75&&t<4.5?13*abs(sin(t*13)):0
  const ox=t<pull?SACK.x:mix(mix(SACK.x+10,x,e(3.2,.45)),ORB.x,e(4.4,.45)),oy=mix(mix(340,112-hop,e(pull,.75)),ORB.y,e(4.4,.45)),r=ORB.r*(t<pull?0:.35+.65*rise)
  return <Cam z={1+.18*span(1.75,3.7,.5)+.16*e(4.5,.7)} x={mix(mix(400,310,span(1.75,3.7,.5)),440,e(4.5,.7))} y={mix(mix(225,236,span(1.75,3.7,.5)),236,e(4.5,.7))}>
    <Shore t={t} sea={LAKE} home={1}/><Rock/><Heap x={POOL.x} y={438} w={MOUND.w} h={MOUND.h*(1-.4*e(1.4,.5))}/>
    {/* 布袋底下透出藍光 */}
    <Glow x={SACK.x+6} y={370} r={130} t={t} k={span(1.2,pull+.5,.5)} color="#7fe6ff"/>
    <Prop name={deflate>.5?'sack-empty':'sack-huge'} x={SACK.x} y={SACK.y} size={SACK.size*(1-.12*deflate)} w={1+.06*sin(t*20)*span(dig,pull,.1)+.2*arc(pull-.05,.3)} h={1-.06*sin(t*20)*span(dig,pull,.1)-.2*arc(pull-.05,.3)} r={5*sin(t*15)*span(dig,pull,.1)}/>
    <Glow x={ox} y={oy} r={210} t={t} k={rise*.9} color="#aef0ff"/>
    <Ele act={act} x={ex} t={t} pulse={pulse} r={act.pose==='listen'?-10:act.pose==='reach'?-4-3*sin(t*5):0} hop={act.pose==='happy'?26*abs(sin(t*9)):50*arc(pull+.1,.4)} squash={.06*arc(4.95,.3)}/>
    <Crew who="inkthief" act={thief} x={x} size={TH} right={right||t>=.95&&t<1.45} t={t} hop={hop} squash={thief.pose==='sad'?.035*sin(t*6):.06*sin(t*14)*span(dig,pull,.1)} r={thief.pose==='sneak'?-12-5*sin(t*13):thief.pose==='lift'?5*sin(t*13):0}/>
    {r>0&&<Orb x={ox} y={oy+4*sin(t*3)} r={r*(1+.12*got*abs(sin(t*6)))} t={t} glow={rise}/>}
    {thief.pose==='sad'&&seq(2).map(i=>{const u=(t*.9+i/2)%1;return <path key={i} d="M0 -13Q12 4 0 11Q-12 4 0 -13Z" transform={`translate(${x-44} ${280+110*u*u}) scale(1.5)`} fill="#8fdcff" stroke="#2a86cc" strokeWidth="3" opacity={1-u*u}/>})}
    <Pop x={SACK.x+10} y={320} k={k(pull,.5)}/><Pop x={ORB.x} y={ORB.y} k={k(5.35,.5)}/>
  </Cam>
}
function SeaBack({t,pulse}:P){
  const {ease:e,k,arc,span}=timing(t),hit=1.42,DROP:Point=[420,292],fly=k(.75,hit-.75),sea=mix(LAKE,1,e(hit+.05,1.5)),wash=.95*span(2.05,4.3,.8)+.12*e(4.3,.5)
  const ox=t<.75?mix(ORB.x,520,e(.2,.4)):mix(520,DROP[0],fly),oy=t<.75?mix(ORB.y,96,e(.2,.4)):mix(96,DROP[1],fly*fly)-120*sin(PI*fly),r=ORB.r*(t<.75?1:mix(1,.62,fly))
  const act=poses(t,[[0,'reach'],[.2,'lift'],[.75,'throw'],[hit,'surprised'],[2.3,'happy'],[3.3,'laugh'],[4.35,'surprised'],[4.7,'happy'],[5.5,'show']]),scare=t>=2.35&&t<4.35
  const thief=poses(t,[[0,'reach'],[.3,'surprised'],[1.5,'happy'],[2.35,'jump'],[2.8,'scared'],[4.35,'jump'],[4.75,'happy'],[5.45,'giggle']]),up=t<2.35?0:t<4.35?k(2.35,.42):1-k(4.35,.4)
  const tx=t<4.35?mix(GIVE,206,up):mix(300,206,up),ty=mix(GROUND,ROCK.top+4,up)
  const JUMP:[Kind,number,number,number][]=[['orange',2.75,400,.95],['yellow',3.2,480,.85],['big',3.65,400,1.2],['pink',4.2,64,.8],['orange',4.6,455,.95],['yellow',4.85,96,.9],['big',5.05,395,1.15]]
  const ring=k(3.7,.75)
  return <g transform={shake(t,hit,.8)}><Cam z={mix(1.16,1,e(.3,.6))-.04*span(2,5.6,1)} x={mix(440,400,e(.3,.6))} y={mix(236,225,e(.3,.6))}>
    <Shore t={t} sea={sea} glow={e(1.8,.6)} wash={wash} home={1-e(2.3,.4)}/>
    {/* 一圈一圈漲回來 */}
    {seq(5).map(i=>{const u=k(hit+i*.32,1.25);return u>0&&u<1&&<ellipse key={i} cx={DROP[0]} cy={mix(DROP[1],282,u)} rx={760*u} ry={74*Math.sqrt(u)} fill="none" stroke={i%2?'#fff':'#9ff2ff'} strokeWidth={26*(1-u)+4} opacity={1-u}/>})}
    <Glow x={DROP[0]} y={DROP[1]-10} r={360} t={t} k={arc(hit,1.6)} color="#8ff0ff"/>
    {JUMP.map(([kind,a,x,s],i)=>{const u=k(a,1.05);if(u<=0||u>=1)return null;const d=i%2?-1:1;return <Swim key={i} kind={kind} x={x+d*130*(u-.5)} y={330-(180+i%3*26)*sin(PI*u)} s={s} t={t} right={d>0} r={d*(-52+104*u)}/>})}
    {JUMP.map(([,a,x,s],i)=>{const d=i%2?-1:1;return <g key={i}><Splash x={x-d*65} y={326} k={k(a-.05,.6)} s={.5*s+.1}/><Splash x={x+d*65} y={326} k={k(a+.98,.6)} s={.5*s+.1}/></g>})}
    <Rock/>
    <Crew who="inkthief" act={thief} x={tx} y={ty} size={TH} right={t<1.6||t>=4.35} t={t} hop={up>0&&up<1?90*sin(PI*up):thief.pose==='happy'?22*abs(sin(t*8)):0} squash={thief.pose==='scared'?.03*sin(t*28):thief.pose==='giggle'?.04*sin(t*17):0} r={thief.pose==='scared'?4*sin(t*22):0} shadow={!scare}/>
    {wash>.3&&<path d={`M${206-190} ${438}q47 -14 95 0t95 0t95 0t95 0`} stroke="#fff" strokeWidth="12" fill="none" strokeLinecap="round" opacity={clamp(wash*1.4-.3)}/>}
    <Ele act={act} x={EX-16*(1-e(.2,.4))} t={t} pulse={pulse} hop={act.pose==='happy'?30*abs(sin(t*8)):act.pose==='laugh'?14*abs(sin(t*10)):0} squash={act.pose==='lift'?.07:act.pose==='laugh'?.05*sin(t*18):.1*arc(4.42,.25)}/>
    {/* 海球裡吐出他的游泳圈，剛好套回鼻子 */}
    {t>3.7&&<Float x={ring<1?mix(DROP[0],EX-.27*EL,ring):EX-.27*EL+4} y={(ring<1?mix(290,GROUND-.5*EL+44,ring)-230*sin(PI*ring):GROUND-.5*EL+48-(act.pose==='happy'?30*abs(sin(t*8)):0)-24*pulse)} size={mix(70,122,ring)} r={ring<1?ring*900:18*sin(t*8)}/>}<Pop x={EX-.27*EL} y={GROUND-.5*EL+44} k={k(4.42,.45)}/>
    {t<hit&&<Orb x={ox} y={oy} r={r} t={t}/>}<Splash x={DROP[0]} y={DROP[1]+16} k={k(hit,1)} s={1.7}/><Impact x={DROP[0]} y={DROP[1]-30} k={k(hit,.45)} power={.7} color="#c9fbff"/>
    {wash>.45&&<g fill="#fff" stroke="#bfeaf4" strokeWidth="3" opacity={clamp((wash-.45)*3)}>{seq(9).map(i=><circle key={i} cx={EX-120+i*34} cy={402+6*sin(t*8+i*2)} r={12+i%3*5}/>)}</g>}
  </Cam></g>
}
/** 套在偷字怪腰上的游泳圈：back 畫後半圈、front 畫前半圈 */
function Belt({x,y,size=176,r=0,front=false}:{x:number;y:number;size?:number;r?:number;front?:boolean}){
  const id=useId()
  return <At x={x} y={y} r={r} h={.4}><clipPath id={id}><rect x={-size} y={front?0:-size} width={size*2} height={size}/></clipPath><g clipPath={`url(#${id})`}><image href="/emoji3d/1f6df.png" x={-size/2} y={-size/2} width={size} height={size}/></g></At>
}
/** 結局開頭共用：鼻子上的游泳圈彈到偷字怪腰上（0.2～0.75） */
const ringAt=(t:number):{x:number;y:number;size:number;r:number;h:number}=>{const u=clamp((t-.2)/.5),x0=EX-.27*EL+4,y0=GROUND-.5*EL+48;return {x:mix(x0,300,u),y:mix(y0,GROUND-.36*TH,u)-120*sin(PI*u),size:mix(122,176,u),r:u*540,h:1-.6*u}}
const RingFly=({t}:{t:number})=>{const q=ringAt(t);return t<.7?<At x={q.x} y={q.y} h={q.h} r={0}><Art name="🛟" x={0} y={0} size={q.size} r={q.r}/></At>:null}
/** 戴著游泳圈的偷字怪 */
function Thief({act,x,y=GROUND,right=false,t,r=0,hop=0,squash=0,ring=true,size=TH,shadow=true}:{act:Act;x:number;y?:number;right?:boolean;t:number;r?:number;hop?:number;squash?:number;ring?:boolean;size?:number;shadow?:boolean}){
  const low=act.pose==='dizzy'||act.pose==='tired',cy=(low?-.17:-.37)*size,q=r*PI/180,bx=x-cy*sin(q),by=y-hop+cy*cos(q),tilt=r+5*sin(t*4)
  return <>{ring&&<Belt x={bx} y={by} r={tilt} size={size*(low?.8:.6)}/>}<Crew who="inkthief" act={act} x={x} y={y} right={right} t={t} r={r} hop={hop} squash={squash} size={size} shadow={shadow}/>{ring&&<Belt x={bx} y={by} r={tilt} size={size*(low?.8:.6)} front/>}</>
}
/** 游到海中間：前面的水一層一層蓋住沙灘。layer 0 在大家後面、1 在前面 */
function Front({t,y,layer,pan=0,amp=1}:{t:number;y:number;layer:0|1;pan?:number;amp?:number}){
  if(y>455)return null
  const row=(yy:number,a:number,q:number,c:string,w:number)=>{const f=(x:number)=>yy+amp*a*(sin((x-pan*(.7+q*.1))*.0128+q)+.4*sin((x-pan)*.031+t*2+q*3));const pts=seq(45).map(i=>-300+i*32)
    return <g key={q}><path d={`M${pts.map(x=>`${x} ${f(x).toFixed(1)}`).join('L')}V700H-300Z`} fill={c}/><path d={`M${pts.map(x=>`${x} ${f(x).toFixed(1)}`).join('L')}`} fill="none" stroke="#fff" strokeWidth={w}/>{seq(8).map(i=>{const x=((i*190+q*70+pan*(.7+q*.1))%1500+1500)%1500-340;return <path key={i} d={`M${x} ${f(x+34)+24}q17 -8 34 0t34 0`} stroke="#d5f6ff" strokeWidth="5" fill="none" strokeLinecap="round"/>})}</g>}
  return layer?<>{row(y+64,11,3,'#35b0ea',8)}{row(y+108,9,4,'#62d0f2',6)}</>:<>{row(y,13,1,'#1c6cc8',6)}{row(y+34,13,2,'#2688da',7)}</>
}
function LastSwim({t:real,power,pulse}:P){
  const hit=1.42,t=stop(real,hit,.12),{ease:e,k,arc,span}=timing(t),level=mix(470,300,e(1.55,.6)),go=clamp((t-1.9)/6),pan=(900+1100*power)*go*(2-go)*1.2,amp=.8+1*power
  const swim=t>=2.05,out=t>=5.95,wave=(x:number)=>amp*13*sin((x-pan*.9)*.0128+2)
  const dx=track(t,[[0,EX],[.95,EX+14],[hit,470]]),ex=track(t,[[2.05,420],[2.7,222],[4,262],[5.2,206],[5.95,238]])
  const act=t<2?poses(t,[[0,'show'],[.36,'inhale'],[.95,'jump']]):out?poses(t,[[0,'swim'],[5.95,'laugh'],[6.35,'wait']]):still('swim')
  // 大魚從他腳下浮起來，載著他走；4.3 秒大魚潛下去，他靠雨傘掛在半空中踢腳
  const fishUp=e(1.95,.4),dip=e(4.3,.35)-e(5.2,.35),bx=mix(214,560,e(2.05,.8))+14*sin(t*1.7),by=mix(560,352,fishUp)+wave(560)+190*dip,seatY=t<1.95?GROUND:mix(GROUND,308,fishUp)+wave(560)*(1-dip)-26*dip+(dip>.3?9*sin(t*8):0)
  const thief=poses(t,[[0,'giggle'],[.75,'surprised'],[1.5,'jump'],[2.25,'smug'],[3.45,'surprised'],[3.95,'smug'],[4.35,'scared'],[5.35,'smug'],[6.45,'ponder']]),umb=k(2.3,.3),tx=t<1.95?track(t,[[.95,300],[1.38,214]]):bx
  const splashAt=k(3.35,.6)
  return <g transform={shake(t,hit,power*.8)}><Cam z={1+.12*e(6.1,.6)} x={mix(400,410,e(6.1,.6))} y={225+4*e(6.1,.6)}>
    <Shore t={t} sea={1} wash={.12} glow={.8} pan={swim||t>1.5?pan*.25:0}/><Front t={t} y={level} layer={0} pan={pan} amp={amp}/>
    {t<.7&&<RingFly t={t}/>}
    <Suck t={t} to={nose('inhale',EX)} k={span(.4,.95,.15)}/>
    {/* 小魚跟在後面一跳一跳 */}
    {swim&&([['orange',404,2.5,.9],['yellow',716,2.9,.8],['pink',470,2.7,.62]] as [Kind,number,number,number][]).map(([kind,x,a,s],i)=>{const u=((t-a)*.75+i*.31)%1,h=t<a?0:sin(PI*u)*(74+50*power);return t>a&&<Swim key={kind} kind={kind} x={x-26*(u-.5)} y={360+i*6-h} s={s} t={t} r={-34*cos(PI*u)*-1}/>})}
    {t>1.9&&<Swim kind="big" x={bx} y={by} s={2.25} t={t} r={4*sin(t*2.6)+14*dip}/>}
    <Thief act={thief} x={tx} y={seatY} t={t} size={TH*(t<1.95?1:.9)} right={t<1.95} hop={t<.75?0:t<1.95?70*arc(hit+.02,.55)+(t<1.42?8*abs(sin(t*14)):0):0} r={thief.pose==='surprised'&&t>3?-9:thief.pose==='scared'?9*sin(t*13):3*sin(t*2.6)} ring={t>=.7} shadow={t<1.5} squash={.03*sin(t*7)}/>
    {umb>0&&<At x={tx+62} y={seatY-140} s={umb} r={-16+(t>3.4&&t<4?5*sin(t*40):4*sin(t*3))+(dip>.2?6*sin(t*8):0)}><image href="/props/umbrella.png" x="-92" y="-176" width="184" height="184"/></At>}
    {/* 橘色小魚潑他一臉水，全被雨傘擋住 */}
    <Splash x={tx-70} y={seatY-60} k={splashAt} s={.9}/>
    {t<hit+.06&&<Ele act={act} x={dx} y={mix(GROUND,350,k(1.05,.37))} t={t} pulse={pulse} hop={t>.95?130*sin(PI*k(.95,.62)):0} squash={load(t)} r={-34*e(.95,.45)} shadow={t<1.2}/>}
    {swim&&<Crew who="waveelephant" act={act} x={ex} y={(out?476-54*e(5.95,.25):mix(470,398,e(2.05,.35)))+wave(ex)} size={out?EL*1.08:EL*1.22} right={out} t={t} hop={(out?24*pulse:16*abs(sin(t*4.4))+24*pulse)} r={out?(act.pose==='wait'?5*sin(t*7):0):-6+7*sin(t*4.4)} shadow={false}/>}
    <Front t={t} y={level} layer={1} pan={pan} amp={amp}/>
    {/* 兩隻大手划水的水花 */}
    {swim&&!out&&seq(2).map(i=>{const u=(t*1.4+i*.5)%1;return <Splash key={i} x={ex-120+i*70} y={394} k={u} s={(.45+.4*power)*(1-i*.2)}/>})}
    {swim&&t<5.9&&seq(7).map(i=><circle key={i} cx={ex+70+i*34} cy={392+7*sin(t*9+i)} r={(19-i*2)*(1+.12*sin(t*11+i))} fill="#fff" opacity=".92"/>)}
    <Splash x={464} y={346} k={k(hit,1)} s={1.3+1*power}/><Impact x={464} y={300} k={k(hit,.42)} power={power}/><Splash x={ex} y={400} k={k(5.9,.6)} s={.9}/>
    <Word c="游" t={t} from={[470,80]} mouth={nose('inhale',EX)} out={[560,170]} to={[464,170]}/>
    <Think x={412} y={100} k={e(6.75,.3)} t={t} flip/>
  </Cam><Speed t={t} k={span(2.4,5.6,.4)*(.25+.4*power)}/></g>
}
function LastPlay({t:real,power,pulse}:P){
  const hit=1.42,t=stop(real,hit,.14),{ease:e,k,arc,span}=timing(t),H=58+150*power,dance=span(3.55,5.2,.3),off=5.4,caught=6.12
  const ex=track(t,[[0,EX],[.86,EX],[1.18,342],[3.5,342],[3.95,470],[4.4,300],[4.85,470],[5.3,400],[caught,400],[6.6,400],[7.1,376],[7.6,424],[8.1,396]]),act=poses(t,[[0,'show'],[.36,'inhale'],[1.22,'spout'],[off,'spout'],[5.62,'surprised'],[5.95,'lift']]),sx=nose('spout',ex)[0],sy=nose('spout',ex)[1]
  const lag=track(t-.1,[[0,EX],[.86,EX],[1.18,342],[3.5,342],[3.95,470],[4.4,300],[4.85,470],[5.3,400],[9,400]])-.12*EL
  const lift=e(hit,.75),bob=(16+34*power)*sin((t-2)*5.2)*e(2.1,.4)*(1-e(off,.2)),air=sy+6-lift*H-bob,drop=k(5.72,caught-5.72),HAND=GROUND-.765*EL
  const ty=t<hit?mix(GROUND,sy+6,k(.95,hit-.95)**.7)-70*sin(PI*k(.95,hit-.95)):t<5.72?air:t<caught?mix(sy-H,HAND,drop*drop):HAND+7*sin(t*4)+22*arc(caught,.35),tx=t<hit?mix(300,sx,e(.95,.42)):t<caught?mix(sx,lag,e(hit,.3)):ex
  const thief=poses(t,[[0,'giggle'],[.75,'surprised'],[.95,'jump'],[hit,'scared'],[2.5,'happy'],[3.6,'laugh'],[4.45,'drool'],[off,'surprised'],[caught,'dizzy'],[6.75,'ponder']]),flip=k(4.1,.75)
  const on=t>=hit&&t<5.75,colTop=t<off?ty+14:mix(ty+14,sy,e(off+.12,.24)),W=24+30*power
  const tall=clamp((sy-ty)/420),top=sy-H-292,zz=mix(mix(1,450/(330-top),e(1.02,.6)),.84,e(5.8,.5)),cy=mix(mix(225,(330+top)/2,e(1.02,.6)),132,e(5.8,.45))
  // 坐穩了先推近看他的臉，甩起來之前再拉開看整根水柱
  const near=e(2.1,.4)*(1-e(3.3,.35))
  const bend=(y:number)=>12*sin(y*.018+t*13)*tall,along=(y:number)=>mix(lag,sx,clamp((y-colTop)/Math.max(40,sy-colTop)))+bend(y)
  const n=14,ys=seq(n+1).map(i=>mix(sy+6,colTop,i/n)),wd=(i:number)=>W*(.62+.38*i/n)
  return <g transform={shake(t,hit,power)}><g transform={shake(t,caught,.4)}><Cam z={mix(zz,1.12,near)} x={mix(400,tx+34,near)} y={mix(cy,ty-86,near)}>
    <Shore t={t} sea={1} glow={.8} wash={.12}/>
    {t<.7&&<RingFly t={t}/>}
    {/* 魚也來玩：一條一條跳過水柱 */}
    {([['orange',2.75,.95],['pink',3.35,.7],['yellow',3.95,.9],['big',4.5,1.25]] as [Kind,number,number][]).map(([kind,a,s],i)=>{const u=k(a,1.15),d=i%2?-1:1;return u>0&&u<1&&<g key={kind}><Swim kind={kind} x={400-d*(330-660*u)} y={350-(270+90*power+i*16)*sin(PI*u)} s={s} t={t} right={d>0} r={d*(-56+112*u)}/></g>})}
    {([[2.75,1],[3.35,-1],[3.95,1],[4.5,-1]]).map(([a,d],i)=><g key={i}><Splash x={400-d*330} y={336} k={k(a-.05,.6)} s={.7}/><Splash x={400+d*330} y={336} k={k(a+1.08,.6)} s={.7}/></g>)}
    {on&&<g opacity={1-k(5.6,.15)} strokeLinejoin="round"><path d={`M${ys.map((y,i)=>`${along(y)-wd(i)} ${y}`).join('L')}L${ys.slice().reverse().map((y,i)=>`${along(y)+wd(n-i)} ${y}`).join('L')}Z`} fill="#3dbcf2" stroke="#1673c8" strokeWidth="8"/>
      {seq(5).map(i=>{const u=(t*1.6+i/5)%1,y=mix(sy,colTop,u),w=W*(.5+.35*u),x=along(y);return <path key={i} d={`M${x-w} ${y+18}Q${x} ${y-24} ${x+w} ${y+4}`} fill="none" stroke="#e8fbff" strokeWidth={5+3*u} strokeLinecap="round"/>})}</g>}
    <Suck t={t} to={nose('inhale',EX)} k={span(.4,.86,.12)}/>
    <Ele act={act} x={ex} t={t} pulse={pulse} squash={(t<1?load(t):0)+.16*arc(1.2,.24)+.14*arc(caught,.3)+(t>hit&&t<off?.025*sin(t*30):0)} r={t>.86&&t<1.2?-9:(dance?6*sin(t*7)*dance:0)} hop={t>.86&&t<1.18?20*abs(sin(t*14)):dance*18*abs(sin(t*7))+(t>6.6?9*abs(sin(t*9)):0)}/>
    <Thief act={thief} x={tx} y={ty} t={t} right={t<hit} ring={t>=.7} hop={(235-95*power)*sin(PI*flip)} shadow={t<.95} r={flip>0&&flip<1?flip*360:t>5.72&&t<caught?10*sin(t*30):t>hit&&t<2.5?11*sin(t*14):6*sin(t*5)} squash={.12*arc(caught,.3)+(t>hit&&t<off?.04*sin(t*10.4):0)}/>
    {/* 他坐的那一團水花 */}
    {on&&t<off+.1&&seq(11).map(i=>{const a=i*.571+t*4;return <circle key={i} cx={tx+cos(a)*W*1.5} cy={ty+8+sin(a)*W*.42} r={W*(.36+i%3*.12)} fill={i%2?'#fff':'#c9f5ff'} stroke="#3aa5e2" strokeWidth="3"/>})}
    {on&&seq(10+Math.round(12*power)).map(i=>{const u=(t*1.15+i*.137)%1,d=i%2?1:-1;return <circle key={i} cx={tx+d*(30+(90+i*7%80)*u)} cy={ty+10-50*sin(PI*Math.min(1,u*1.6))+260*u*u} r={(12-i%4*2)*(1-u*.5)} fill="#9be8ff" stroke="#2a86cc" strokeWidth="3"/>})}
    <Impact x={sx} y={sy} k={k(hit,.5)} power={power}/><Splash x={ex} y={sy+20} k={k(off+.3,.6)} s={.7}/>{t>caught&&t<6.75&&<Stars x={tx+8} y={ty-196} t={t}/>}
    <Word c="玩" t={t} from={[470,80]} mouth={nose('inhale',EX)} out={[330,170]} to={[590,150]} big={1.5}/>
    <Think x={606} y={HAND-206} k={e(7,.3)} t={t} size={150}/>
  </Cam></g></g>
}
function LastSit({t:real,power,pulse}:P){
  const hit=1.42,t=stop(real,hit,.14),{ease:e,k,arc,span}=timing(t),up=150+130*power,dusk=e(1.9,1.6),X={e:520,t:322},SITY=418
  const act=poses(t,[[0,'show'],[.36,'inhale'],[.92,'jump'],[1.3,'sit']]),ex=track(t,[[0,EX],[.92,EX],[hit,X.e]]),bump=arc(hit+.03,.7)
  const thief=poses(t,[[0,'giggle'],[.75,'surprised'],[hit,'jump'],[2.15,'tired'],[2.8,'surprised'],[3.4,'idle'],[4.32,'hot'],[5.05,'smug'],[6.35,'ponder']]),land=4.3
  // 太陽：先長出臉，伸個懶腰滑下來，咚一聲坐在旁邊
  const slide=k(3,land-3),SX=mix(706,704,slide)+60*sin(PI*slide)*(1-slide),SY=mix(66,322,slide*slide*(1.6-.6*slide)),sit=t>=land,face=e(2.35,.25),size=mix(128,218,slide)*(1+.1*arc(2.35,.5)),bounce=(h:number,p:number)=>h*abs(sin(t*3.1+p))
  const shades=[4.95,5.12,5.27,5.42],cool=(i:number)=>k(shades[i],.32)
  const FISH:[Kind,number,number,number,number][]=[['big',86,410,1.5,.0],['orange',196,412,1,.12],['pink',26,430,.75,.2]]
  const Glass=({i,x,y,w,r=0}:{i:number;x:number;y:number;w:number;r?:number})=>cool(i)<=0?null:<Art name="🕶" x={x} y={mix(-60,y,1-(1-cool(i))**2)} size={w} r={r+(1-cool(i))*300}/>
  const eh=(act.pose==='jump'?160*sin(PI*k(.92,.5)):0),lean=(p:number)=>4.5*sin(t*2.1+p)*span(2.9,8.4,.4)
  return <g transform={shake(t,hit,power)}><g transform={shake(t,land,.5)}><Cam z={1-.06*e(2.2,1)} x={mix(400,392,e(2.2,1))} y={mix(225,220,e(2.2,1))}>
    <Shore t={t} sea={1} glow={.8} wash={.12} sun={false} dusk={dusk}/>
    <Glow x={SX} y={SY} r={mix(120,230,slide)} t={t} color="#ffd27a"/>
    {/* 天邊的光路 */}
    {dusk>0&&seq(7).map(i=><path key={i} d={`M${SX-60-i*7+10*sin(t*2+i)} ${222+i*18}q${30+i*4} -7 ${60+i*7} 0t${60+i*7} 0`} stroke="#fff1b0" strokeWidth={4+i} fill="none" strokeLinecap="round" opacity={dusk*.8}/>)}
    {t<2.38?<><circle cx={SX} cy={SY} r={46+4*face} fill="#fff0a0"/><circle cx={SX} cy={SY} r="60" fill="#fff6c4" opacity=".4"/></>:<><ellipse cx={SX} cy={GROUND+22} rx={sit?88:88*slide*slide} ry="11" fill="#1d183844"/><g transform={`translate(${SX} ${SY+(sit?18*arc(land,.35)-bounce(6,0):0)}) rotate(${slide>0&&slide<1?14*sin(t*7):3*sin(t*2)+lean(2)}) scale(${1+.16*arc(land,.35)} ${1-.18*arc(land,.35)})`}><image href="/props/sun-happy.png" x={-size/2} y={-size*.56} width={size} height={size}/>{sit&&[-1,1].map(d=><g key={d} transform={`translate(${d*34} ${size*.33}) rotate(${d*6*sin(t*4+d)})`}><path d={`M0 -6Q${d*6} 16 ${d*24} 20`} stroke="#c2571b" strokeWidth="17" strokeLinecap="round" fill="none"/><path d={`M0 -6Q${d*6} 16 ${d*24} 20`} stroke="#ffb52e" strokeWidth="9" strokeLinecap="round" fill="none"/></g>)}<Glass i={0} x={-2} y={-20} w={118}/></g></>}
    {t<.7&&<RingFly t={t}/>}<Suck t={t} to={nose('inhale',EX)} k={span(.4,.9,.12)}/>
    {/* 魚被震得從海裡彈出來，一條一條坐好 */}
    {FISH.map(([kind,x,y,s,d],i)=>{const a=hit+.1+d,u=k(a,.75);return u>0&&<g key={kind}>{u<1?<Fish kind={kind} x={mix(x+70,x,u)} y={mix(330,y,u)-(up*.8+30)*sin(PI*u)} s={s} t={t} mood="o" arm={1.2} r={360*u*(i%2?1:-1)} seat={false}/>:<Fish kind={kind} x={x} y={y-(t>4.3&&t<4.75?24*arc(4.32+i*.05,.35):0)} s={s} t={t+i} mood={t<2.7?'shut':t<3.2?'o':t>4.35&&t<4.95?'shut':'joy'} arm={t>4.35&&t<5?.6*sin(t*22+i):.4*sin(t*3+i)-.2} look={1} r={lean(i*.7)} squash={.18*arc(a+.73,.25)}/>}{i===0&&<Glass i={3} x={x+lean(0)*1.4} y={y-112} w={86} r={lean(0)}/>}</g>})}
    <Thief act={thief} x={mix(300,X.t,e(hit,.5))} y={mix(GROUND,SITY,e(2,.2))-(thief.pose==='tired'?58:0)} t={t} ring={t>=.7} right={t<hit||t>=2.8} hop={(up*bump)+(t>land&&t<land+.4?30*arc(land+.02,.35):0)} r={lean(1.4)+(thief.pose==='hot'?4*sin(t*20):0)} squash={.16*arc(2.12,.3)+.025*sin(t*5)} shadow={t<2}/>
    {t>=2&&<Prop name="stone-flat" x={X.t+4} y={440} size={212*e(2,.15)} h={1.08}/>}
    {cool(2)>0&&<Glass i={2} x={X.t+mix(24,-6,e(6.3,.2))+lean(1.4)*3} y={SITY-(.65+.1*e(6.3,.2))*TH} w={70} r={lean(1.4)-14*e(6.3,.2)}/>}
    <Ele act={act} x={ex} y={GROUND+8*e(1.3,.2)} t={t} pulse={pulse} right={t>=2.6} hop={eh+(t>land&&t<land+.4?26*arc(land,.35):0)} squash={(t<.92?load(t):0)+.2*arc(hit,.35)} r={lean(2.1)}/>
    {cool(1)>0&&<Glass i={1} x={ex+26+lean(2.1)*3} y={400-.52*EL} w={92} r={6}/>}
    <Ring x={X.e} y={404} k={k(hit,.7)} w={300+260*power}/><Impact x={X.e} y={396} k={k(hit,.55)} power={power}/><Ring x={704} y={412} k={k(land,.6)} w={210} color="#fff1b0"/><Pop x={706} y={66} k={k(2.35,.5)}/>
    {/* 大浪象噴水幫太陽沖涼 */}
    <Water from={[ex+68,240]} to={[700,262]} k={k(6.05,.3)} t={t} power={.35} fade={e(7.05,.2)}/>{t>6.3&&t<7.15&&<Splash x={702} y={262} k={((t-6.3)*1.9)%1} s={.42}/>}
    {/* 太陽好熱：滋滋冒白煙 */}
    {(t>4.35&&t<5.4||t>6.4&&t<7.4)&&seq(6).map(i=>{const u=((t-4.35)*1.2+i/6)%1;return <circle key={i} cx={620+i*34+12*sin(t*5+i)} cy={404-120*u} r={(9+i%3*6)*(1-u*.3)} fill="#fff" stroke="#e8b48a" strokeWidth="3" opacity={(1-u)*.9}/>})}
    <Word c="坐" t={t} from={[470,80]} mouth={nose('inhale',EX)} out={[600,150]} to={[430,170]} hot="all" color="#e0691f"/>
    <Think x={440} y={78} k={e(6.75,.3)} t={t}/>
  </Cam></g></g>
}

const PAGES:Record<string,(p:P)=>ReactNode>={beach:Beach,drain:Drain,dry:Dry,'fish水':FishWater,'fish河':FishRiver,full:Full,spray:Spray,'turn冰':TurnIce,'turn浪':TurnWave,fall:Fall,small:Small,'save泡':SaveBubble,'save沙':SaveSand,sorry:Sorry,sea:SeaBack,'last游':LastSwim,'last玩':LastPlay,'last坐':LastSit}
function SeaGone({page,c,t,hits,pulse,power=.5}:Shot){
  const Page=PAGES[page+c]
  return <Page t={t} hits={hits} pulse={pulse} power={power}/>
}
export const reels:Reel[]=[{id:'seagone',hero:'大浪象',push:true,thirdTap:splash,Scene:SeaGone}]
