import {Art,At,Pop,World,Zzz,ink,sin,seq,sides,timing,type Shot,type Reel,type Point} from './ReelKit'
import {clink,boing} from '../../lib/sfx'

// 兩本書的選字沒有重複，共用一張落點表
const spots:Record<string,Point>={
  腳:[310,353],鼻:[443,311],快:[624,360],慢:[624,360],花:[128,296],葉:[128,296],
  抱:[504,287],打:[467,257],接:[561,164],
  糖:[387,245],豆:[387,245],手:[264,117],雲:[263,119],星:[254,351],陽:[254,351],
  笑:[264,114],睡:[260,89],飛:[269,151],
}
const mix=(a:number,b:number,u:number)=>a+(b-a)*u
export function Iceberg({x,y,s=1,r=0}:{x:number;y:number;s?:number;r?:number}){
  return <At x={x} y={y} s={s} r={r}>
    <path d="M-141 42L-101 -49L-58 -42L-13 -124L26 -111L67 -43L108 -56L143 52Q1 88 -141 55Z" stroke="#2869b2" strokeWidth="8" strokeLinejoin="round" fill="#81eaff"/>
    <path d="M-135 42L-101 -42L-71 38L-12 -117L15 53L65 -39L109 -51L98 57Z" fill="#c9fbff"/>
    <path d="M-99 53L-58 -38L-70 40L10 53L26 -104L67 -39L41 41L105 -44L137 49Q22 80 -99 53" fill="#409cec"/>
    <path d="M-59 -31L-11 -119L24 -106L53 -57L15 -74L-7 -55L-17 -72Z" fill="white"/>
    <path d="M-130 42Q-2 63 133 39" fill="none" stroke="#ddffff" strokeWidth="13" strokeLinecap="round"/>
  </At>
}
/** 大手套：黃色的 ✋ 貼在黃太陽上看不見，改畫白底藍邊 */
function Mitt({x,y,s,r=0}:{x:number;y:number;s:number;r?:number}){
  return <At x={x} y={y} s={s} r={r}>
    <g fill="#f4fbff" stroke="#2b5fae" strokeWidth="6" strokeLinejoin="round">
      <rect x="-50" y="2" width="42" height="22" rx="11" transform="rotate(32 -20 12)"/>
      {seq(4).map(i=><rect key={i} x={-31+16*i} y={-46-(i===1||i===2?9:0)} width="17" height="56" rx="8"/>)}
      <rect x="-32" y="-6" width="66" height="48" rx="20"/>
    </g>
    <rect x="-24" y="-10" width="50" height="22" fill="#f4fbff"/>
    <rect x="-24" y="36" width="50" height="15" rx="7" fill="#ff8c4a" stroke="#2b5fae" strokeWidth="5"/>
  </At>
}
function Flurry({x,y,amount,t}:{x:number;y:number;amount:number;t:number}){
  if(amount<=0)return null
  return <At x={x} y={y}>{seq(18).map(i=><At key={i} x={(i%6-2.5)*42*amount} y={-113*amount+((i*71+t*163)%190)} s={amount} r={90*t+i}>
    <path d="M0 -12V12M-10 -6L10 6M-10 6L10 -6" stroke="#faffff" strokeWidth="5" strokeLinecap="round"/>
  </At>)}</At>
}
function Lion({x,y,pose,r=0,t,hits,pulse,size=286}:{x:number;y:number;pose:string;r?:number;size?:number}&Pick<Shot,'t'|'pulse'|'hits'>){
  return <>
    <ellipse cx={x} cy="382" rx={size*.36} ry="12" fill="#27436533"/>
    <Art name={'frostlion/'+pose} x={x} y={y-33*pulse+2*sin(4*t)} size={size} r={r+pulse*9}/>
    {pulse>0&&<Pop x={x-80} y={y} k={pulse} color="#60dfff"/>}
    {hits%3===0&&<Flurry x={x} y={y} t={t} amount={pulse}/>}
  </>
}
export function IceWalk({page:p,c,t,hits,pulse}:Shot){
  const {ease:e,arc:a,k,span}=timing(t)
  const hill=p==='hill',move=p==='move',listen=p==='listen',peek=p==='peek',chase=p==='chase'
  const track=p==='track',speed=p==='speed',sniff=p==='sniff',hat=p==='hat'
  const reveal=p==='reveal'||p==='pals'||hat
  const early=hill||move||listen||peek
  const hops=(at:number,gap:number,n:number)=>seq(n).reduce((v,i)=>v+a(at+gap*i,gap),0)
  const steps=(at:number,gap:number,n:number)=>seq(n).reduce((v,i)=>v+e(at+gap*i,gap*.76),0)
  const fast=c==='快',slow=c==='慢'
  const sneeze=c==='鼻'?span(3.53,5.05,.6):c==='花'?span(4.13,5.72,.6):0
  const skid=fast?span(2.32,5.34,1.12):0
  const walk=slow?steps(2.45,1,4):0
  const slide=chase?e(.45,4.1):early?0:1
  const mx=hill?152:move?152+51*steps(.63,1.2,3):305-27*slide
  const my=hill?289-20*a(3,.7)-12*a(3.75,.5):move?289-28*hops(.63,1.2,3):listen?289-25*a(.6,1):chase?289-17*hops(.4,.61,7):289
  const growl=p==='growl'?a(.65,1.25)+a(2.7,1.3)+a(4.8,1.2):0
  const bob=growl*15*sin(28*t)
  // 冰甲獅一樣一樣問，問到葉子冰山就一直點頭
  const ask=p==='hungry'?['🍎','🍪','🍃'][Math.min(2,Math.floor(Math.max(0,t-.8)/1.25))]:''
  const nod=ask==='🍃'&&t>3.7?17*Math.abs(sin(7*t)):0
  const feet=c==='腳'?span(2.1,5.54,.54):0
  const nose=c==='鼻'?span(2.12,5.54,.64):sniff?span(2.35,5.06,.56):0
  const show=sniff&&c==='葉'?e(4.08,1.48):reveal?1:0
  const lx=fast?622-200*skid:slow?622-23*walk:early?604:chase?604+18*slide:track?622:530
  const pose=track?t<1?'ready':t<1.9?'lift':t<3.9?'slam':'show'
    :hill?t>3.3&&t<4.7?'surprised':'idle':move||listen||p==='growl'||sneeze>0?'surprised':fast?skid>.7?'dizzy':'ready'
    :slow?'ready':chase?'jump':p==='hungry'?'ready':c==='打'?t<3.4?'lift':t<4.65?'slam':'happy'
    :c==='抱'?'ready':c==='接'?'surprised':reveal?'happy':'idle'
  const ly=259-(chase?38*hops(.4,.7,7):slow?13*hops(2.45,1,4):listen?29*a(1.45,.78):p==='growl'?22*(a(1.05,.6)+a(3.1,.6)):fast?64*a(2.85,1.38):c==='接'?26*hops(5,.7,4):0)
  // 帽沿先遮住鐵甲龜，聞到葉子才露臉。最後帽子落到獅子頭上。
  const toss=hat?e(2.28,1.57):0
  const slip=c==='接'?e(4.35,.4):0
  const hatX=mix(mx,c==='抱'?448:lx,toss)+bob
  let hatY=my+nod-42*feet-93*show-77*a(2.28,1.57)*Number(hat)
  if(hat)hatY=mix(196,c==='接'?mix(ly-118,ly-20,slip):268,toss)-40*a(2.28,1.57)
  if(c==='打')hatY-=420*e(3.4,1.05)
  const foam=track?e(1.85,2.6):early||chase?0:1
  return <>
    <World night={false} water={!early} t={t}/>
    {slide<1&&<Art name="🏠" x={532+439*slide} y={185} size={240}/>}
    {!early&&<path d="M815 298L727 290Q524 290 492 416L810 443Z" fill="#b7e174" stroke="#6cb674" strokeWidth="5"/>}
    {seq(7).map(i=><At key={i} x={725-113*i} y={358+i%2*9} s={Math.max(0,Math.min(1,foam*7-i))}>
      <path d="M-68 -24L29 -33L73 -14L60 43L-53 41Z" fill="#b7f3ff" stroke="#edffff" strokeWidth="8"/>
      <path d="M-16 -9L-39 20M8 -6L-8 15" stroke="white" strokeWidth="6" strokeLinecap="round"/>
    </At>)}
    {(hill||peek||chase||speed)&&seq(4).map(i=><At key={i} x={mx-73+i*49} y={my+55-17*feet}
      s={peek&&c==='腳'?span(2.2+.8*i,5.75,.33):hill?span(2.95,4.15,.15):chase||speed?1:0}>
      <ellipse rx="19" ry="26" cy={chase?10*sin(13*t+i*3):1} fill="#f4902f" stroke="#7a3413" strokeWidth="5"/>
    </At>)}
    {nose>0&&<At x={mx+(c==='鼻'?138:-138)} y={308} s={nose} w={1+.18*sneeze*Math.abs(sin(16*t))}><ellipse rx="34" ry="23" fill="#f4902f" stroke="#7a3413" strokeWidth="5"/>
      {sides.map(d=><circle key={d} cx={11*d} r="5" fill={ink}/>)}</At>}
    {show>0&&<Art name={'ironturtle/'+(p==='pals'?'cold':hat?'happy':sniff?'eat':'peek')} x={mx} y={280+68*(1-show)} size={231*show} r={p==='pals'?6*sin(27*t):0}/>}
    <Lion x={lx} y={ly} t={t} pose={pose} hits={hits} pulse={pulse} r={fast?360*e(2.84,1.38):slow?6*sin(t*6):0}/>
    <Iceberg x={hatX} y={hatY} s={1-.28*show-(c==='抱'?.28*toss:0)+.68*slip}
      r={c==='打'?320*e(3.41,1):listen?6*a(1.5,.65):c==='接'?9*sin(8*t)*toss*(1-.7*slip):0}/>
    {/* 他一叫，聲音一圈一圈推過去 */}
    {listen&&seq(3).map(i=>{const u=k(1.5+.22*i,.8);return u>0&&u<1&&<path key={i} d={`M${lx-96-90*u} ${190-26*u}q${-22-10*u} ${34+26*u} 0 ${68+52*u}`} fill="none" stroke="#fff" strokeWidth="9" strokeLinecap="round" opacity={1-u}/>})}
    {growl>0&&seq(3).map(i=><path key={i} d={`M${mx-46+i*38} ${332+4*sin(20*t+i)}q10 -13 20 0t20 0`} stroke="#ff7a3d" strokeWidth="7" fill="none" strokeLinecap="round" opacity={growl}/>)}
    {ask&&t>.8&&<At x={416} y={98} s={e(.8,.3)*(1+.12*a(.8+1.25*Math.min(2,Math.floor((t-.8)/1.25)),.4))}>
      <path d="M34 34L82 74L62 22Z" fill="white" stroke={ink} strokeWidth="5" strokeLinejoin="round"/>
      <ellipse rx="70" ry="50" fill="white" stroke={ink} strokeWidth="5"/><ellipse cx="42" cy="26" rx="20" ry="13" fill="white"/>
      <Art name={ask} x={0} y={0} size={66}/>
    </At>}
    {track&&<Pop x={531} y={342} k={k(1.89,.64)} color="#71efff"/>}
    {/* 葉子跟後面的山都是綠的，墊一圈亮光才看得見 */}
    {c==='葉'&&<ellipse cx={103+64*e(2.5,1.74)} cy={297+10*sin(t*5)} rx={62*span(2.16,4.23,.46)} ry={56*span(2.16,4.23,.46)} fill="#fffbe0" opacity=".8"/>}
    {sniff&&<Art name={c==='花'?'🌸':'🍃'} x={103+64*e(2.5,1.74)-185*sneeze} y={297+10*sin(t*5)}
      size={84*span(2.16,4.23,.46)} r={18*sin(6*t)}/>}
    {sneeze>0&&<Flurry x={c==='花'?mx-196:lx-48} y={c==='花'?300:259} t={t} amount={sneeze}/>}
    {c==='抱'&&sides.map(d=><Art key={d} name="🧊" x={487+d*30} y={316} size={68*e(5.16+d*.5,.4)}/>)}
    {c==='打'&&[139,386,627].map(x=><Flurry key={x} x={x} y={190} amount={e(4.15,.64)} t={t}/>)}
  </>
}

/** 太陽的臉：hot 熱到吐舌、sad 失望、grin 瞇眼大笑、shock 冰到眼睛瞪圓牙齒打顫。沒給就照張嘴大小（open）畫 */
type SunMood='hot'|'sad'|'grin'|'shock'
export function Daylight({x,y,s=1,open=0,sleep=false,red=false,cold=false,mood,t=0}:{x:number;y:number;s?:number;open?:number;sleep?:boolean;red?:boolean;cold?:boolean;mood?:SunMood;t?:number}){
  return <At x={x} y={y} s={s}>
    {seq(12).map(i=><At key={i} x={0} y={0} r={i*30+t*9}>
      <path d="M-18 -59L0 -99L18 -59Z" fill={cold?'#68d9ff':'#ffae21'} stroke={cold?'#359beb':'#ee6529'} strokeWidth="4"/>
    </At>)}
    <circle r="73" fill={red?'#ff8d56':cold?'#acf3ff':'#ffe562'} stroke={cold?'#50ade8':'#ff8c29'} strokeWidth="6"/>
    {sides.map(d=><At key={d} x={d*28} y={-20}>
      {sleep?<path d="M-13 1Q0 16 13 1" stroke={ink} strokeWidth="5" fill="none"/>
        :mood==='grin'?<path d="M-14 6Q0 -15 14 6" stroke={ink} strokeWidth="6" fill="none" strokeLinecap="round"/>
        :mood==='shock'?<><circle r="17" fill="white" stroke={ink} strokeWidth="4"/><circle r="6" fill={ink}/></>:<><ellipse rx="7" ry="12" fill={ink}/><circle cx="-2" cy="-5" r="3" fill="white"/></>}
      {(mood==='hot'||mood==='sad')&&<path d={`M${-13*d} -27L${13*d} -17`} stroke={ink} strokeWidth="5" strokeLinecap="round"/>}
      <ellipse cx={11*d} cy="32" rx="12" ry="8" fill="#ff8384"/>
    </At>)}
    <ellipse cy="0" rx="10" ry="8" fill="#ef743c"/>
    {mood==='hot'?<><path d="M-24 26Q0 18 24 26Q20 48 0 48Q-20 48 -24 26Z" fill={ink}/>
        <path d={`M-13 37H13V${56+5*sin(9*t)}Q0 ${72+5*sin(9*t)} -13 ${56+5*sin(9*t)}Z`} fill="#ff718a" stroke={ink} strokeWidth="4" strokeLinejoin="round"/></>
      :mood==='sad'?<path d="M-18 42Q0 22 18 42" fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round"/>
      :mood==='grin'?<><path d="M-30 20Q0 30 30 20Q26 58 0 58Q-26 58 -30 20Z" fill={ink}/><path d="M-15 47Q0 38 15 47Q8 56 0 56Q-8 56 -15 47Z" fill="#ff718a"/></>
      :mood==='shock'?<g transform={`translate(0 ${2*sin(40*t)})`}><rect x="-26" y="22" width="52" height="24" rx="10" fill="white" stroke={ink} strokeWidth="5"/><path d="M-13 23V45M0 23V45M13 23V45M-25 34H25" stroke={ink} strokeWidth="3"/></g>
      :<><ellipse cy="33" rx={18+10*open} ry={4+18*open} fill={ink}/>
        <ellipse cy={34+11*open} rx={13*open} ry={7*open} fill="#ff718a"/></>}
  </At>
}
export function Dessert({x,y,s=1,flavor='',t=0}:{x:number;y:number;s?:number;flavor?:string;t?:number}){
  return <At x={x} y={y} s={s}>
    <path d="M-81 5Q-82 -36 -60 -38Q-59 -67 -24 -67Q0 -111 30 -67Q61 -70 62 -33Q85 -33 82 5Z" fill="#fcffff" stroke="#62c9f9" strokeWidth="7" strokeLinejoin="round"/>
    <path d="M-55 -40Q-40 -57 -31 -41T-6 -42T23 -38T54 -43" fill="none" stroke="#ff7797" strokeWidth="13" strokeLinecap="round"/>
    <path d="M-91 0H91Q74 69 0 68Q-74 69 -91 0Z" fill="#fe865b" stroke="#a53d5a" strokeWidth="6"/>
    <path d="M-78 23Q0 45 78 23" stroke="#ffdf79" strokeWidth="12" fill="none"/>
    {flavor&&seq(3).map(i=>{
      const {ease,arc}=timing(t)
      return <At key={i} x={45*(i-1)} y={-62-18*(i%2)-87*arc(2.3+i*.88,1.08)} s={ease(2.2+i*.88,.4)} r={20*(i-1)}>
        {(flavor==='豆'||flavor==='mix'&&i===1)?<ellipse rx="16" ry="11" fill="#a93245" stroke="#6e2436" strokeWidth="4"/>:<Art name="🍬" x={0} y={0} size={47}/>}
      </At>
    })}
  </At>
}

/** 太陽和他在河裡的影子都對著這條直線 */
const HOME=262
export function SunIce({page:p,c,t,pulse,hits}:Shot){
  const {ease:e,arc:a,k,span}=timing(t)
  const heat=p==='heat',crush=p==='crush',flavor=p==='flavor',toss=p==='toss',drip=p==='drip'
  const shade=p==='shade',dark=p==='dark',idea=p==='idea',mirror=p==='mirror',sip=p==='sip',taste=p==='taste',end=p==='face'
  const over=shade&&c==='雲'?e(2.2,1.42):dark?1:idea?1-e(.6,1.75):0
  const chill=taste||end&&t<2.4,fly=c==='飛',sleep=c==='睡'&&t>2.4
  const hop=c==='笑'?a(2.32,1.06)+a(3.44,1.05)+a(4.56,1.07)+a(5.68,1.09):0
  // 太陽這一頁的臉：熱到吐舌 → 看到冰好想吃 → 吃到水好失望 → 冰到牙齒打顫 → 大家笑
  const face:SunMood|undefined=sleep?undefined:chill?'shock':heat?'hot'
    :p==='drip'?t>2.6?'sad':undefined
    :shade?c==='手'?t>3.4&&t<6?'grin':'hot':t<3?'hot':undefined
    :flavor?t<2.4?'grin':undefined
    :mirror&&c==='陽'?t>4.4?'grin':undefined
    :sip?t>4.6?'grin':undefined
    :p==='idea'?t>3?'grin':undefined
    :end?t>2.4?'grin':undefined:undefined
  // 想吃冰：整個往前湊，大叫三聲；被雲擋住就從兩邊探頭找
  const shout=p==='treat'?a(1,.7)+a(2.2,.7)+a(3.8,.7):0
  const search=dark?Math.sin(1.7*(t-.6))*e(.4,.8):0
  // 站在字卡（右緣 177）右邊：選完字、太陽笑開的時候臉才不會被蓋住
  const sunX=HOME+34*shout+112*search+(fly?84*span(2.36,5,1.39):0)+(chill?7*sin(26*t):0)
  const sunY=123+14*shout+5*sin(t*3)-(flavor&&c==='豆'?24*Math.abs(sin(3.57*t))*span(2.3,5.4,.3):0)-22*hop
  const mouth=shout>0?.35+.75*shout:sleep?0:chill?.16:drip?1-e(2.1,1.45):c==='笑'?.75+.23*sin(10*t):toss||sip?1:flavor?e(3.2,1.1):.23+.2*sin(6*t)
  const reflection=mirror&&c==='陽'?e(2.28,1.02):sip||taste||end?1:0
  const push=toss?e(1.8,1.68):0
  const foodX=toss?mix(396,HOME+9,push):drip?HOME+9:sip?mix(420,sunX,e(.55,2.64)):shade||dark||idea||mirror?420:397
  const foodY=toss?mix(303,210,push)-119*a(1.8,1.68):drip?211:sip?mix(272,349,e(.55,2.64))-55*a(.56,2.53):303
  const bowl=crush?e(2,.55):p==='treat'||flavor?1:toss?1-.45*push:drip?.55*(1-e(.5,1.94))
    :shade&&c==='雲'?e(4.16,.85):dark||idea||mirror?1:sip?1-e(.6,2.56)*.42-e(3.17,.65)*.58:0
  const hit=crush||toss
  const pose=shade&&c==='雲'&&t>3.21?t<4.16?'lift':t<5?'slam':'happy':hit?t<1.1?'ready':t<(crush?2:1.8)?'lift':t<3.17?'slam':'happy'
    :heat||drip||dark||chill?'surprised':idea?'ready':end?'happy':'idle'
  return <>
    <World night={false} water t={t} hideSun/>
    <path d="M400 331Q528 272 800 300V450H347Z" fill="#94d965" stroke="#69b564" strokeWidth="6"/>
    <Daylight x={sunX} y={sunY} red={heat} cold={chill} sleep={sleep} open={mouth} mood={face} t={t}/>
    {shout>0&&seq(3).map(i=>{const u=(t*1.6+i/3)%1;return <path key={i} d={`M${sunX+78+70*u} ${132+40*u}q${16+10*u} 22 ${-4-6*u} ${44+20*u}`} fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" opacity={(1-u)*shout}/>})}
    {heat&&seq(3).map(i=><Art key={i} name="💧" x={HOME+[-98,94,-74][i]} y={154+(t*96+i*39)%102} size={32}/>)}
    {drip&&seq(5).map(i=><Art key={i} name="💧" x={HOME-39+21*i} y={166+144*k(.45+.42*i,.87)} size={47*span(.4+.42*i,1.14+.42*i,.32)}/>)}
    {over>0&&<Art name="☁" x={HOME-465*(1-over)} y={104+6*sin(t*4)} size={292}/>}
    {c==='手'&&<Mitt x={mix(467,HOME,span(2.28,5.44,1.22))} y={mix(220,128,span(2.28,5.44,1.22))} s={.72*span(2.16,6.3,.44)} r={8*sin(6*t)}/>}
    {/* 右邊沿著草地的邊收，跟後面那塊水接起來 */}
    <path d="M0 274Q74 257 169 278T366 282Q418 290 457 311Q428 318 400 331L347 450H0Z" fill="#45b9e2"/>
    {idea||mirror?<ellipse cx={HOME} cy="350" rx={82*(idea?e(1.7,1.15):1)} ry={18+8*sin(t*4)} fill="#fff58f" opacity=".75"/>:null}
    {reflection>0&&<At x={sunX} y={350+8*sin(t*5)-hop*13} h={-.79} s={reflection*.83}>
      <Daylight x={0} y={0} open={mirror?1:mouth} cold={chill} sleep={sleep} mood={mirror?undefined:face} t={t}/>
    </At>}
    {seq(6).map(i=><path key={i} d={`M${(i*134+18*sin(t*3+i))%301} ${302+i*24}q30 7 69 0`} fill="none" stroke="white" strokeWidth="4" opacity=".43"/>)}
    {sleep&&<><Art name="prop:fish" x={81} y={381} size={93}/>{/* 蓋上眼皮，小魚才是真的睡了 */}<circle cx="54" cy="396" r="6" fill="#8fb4e8"/><path d="M49 396q5 6 11 0" fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round"/><Zzz x={98} y={336} s={.7} t={t}/><Zzz x={HOME+129} y={108} s={.95} t={t+1}/></>}
    {c==='星'&&<Art name="🌟" x={HOME} y={352-423*e(4.65,1.64)} size={105*e(2.18,.65)} r={24*sin(4*t)}/>}
    <Lion x={603} y={258-21*hop} t={t} pulse={pulse} hits={hits} pose={pose} r={taste?7*sin(7*t):0}/>
    {(crush||heat)&&<Iceberg x={415} y={322} s={heat?.75:.75*(1-e(1.95,.34))}/>}
    {bowl>0&&<Dessert x={foodX} y={foodY-pulse*24} s={bowl} flavor={flavor?c:toss||drip?'mix':''} t={flavor?t:7}/>}
    {shade&&c==='雲'&&<Flurry x={419} y={252} t={t} amount={span(4.05,4.9,.35)}/>}
    {crush&&<Flurry x={399} y={249} t={t} amount={span(1.99,3.15,.45)}/>}
    {hit&&<Pop x={466} y={299} k={k(crush?2:1.8,.7)}/>}
    {sip&&<Pop x={HOME} y={353} k={k(3.56,.86)}/>}
    {hop>0&&sides.map(d=><Art key={d} name="💧" x={sunX+102*d} y={322-hop*79} size={52*hop}/>)}
  </>
}

export const reels: Reel[] = [
  { id: 'icewalk', Scene: IceWalk, hero: '冰甲獅', thirdTap: clink, quickReturn: true, spots },
  { id: 'sunice', Scene: SunIce, hero: '冰甲獅', thirdTap: boing, quickReturn: true, spots },
]
