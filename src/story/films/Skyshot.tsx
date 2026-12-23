import {Art,At,Pop,World,Zzz,ink,seq,sides,sin,cos,PI,timing,type Shot,type Reel} from './ReelKit'
import {clink,boing} from '../../lib/sfx'

const starSpots:Record<string,[number,number]>={
  腳:[583,354],頭:[603,161],石:[380,351],雲:[380,346],傘:[375,137],燈:[326,161],
  跳:[591,351],飛:[596,242],睡:[622,222],
}
const ballSpots:Record<string,[number,number]>={
  手:[431,256],腿:[473,351],冰:[209,230],蝦:[209,230],嘴:[314,298],頭:[216,226],
  鼻:[629,278],耳:[653,210],腳:[624,355],
}
// 頭說的是「左邊豆」
const pieces={頭:[[0,1,2,3,4,5,6]]}
const mix=(x:number,y:number,k:number)=>x+(y-x)*k

// 三座門從右到左打開，小星星最靠近龍，怕高時眉毛也會垂下來。
export function Star({x,y,r=0,s=1,shy=false}:{x:number;y:number;r?:number;s?:number;shy?:boolean}){
  return <At x={x} y={y} s={s} r={r}>
    <circle r="54" fill="#ffdf6533"/>
    <polygon points="0,-46 15,-16 48,-11 24,13 30,45 0,29 -30,45 -24,13 -48,-11 -15,-16" fill="#ffdc46" stroke="#ff982d" strokeWidth="8" strokeLinejoin="round"/>
    <path d="M-28 -7L-10 -10L0 -30" stroke="#fff8ac" strokeWidth="6" fill="none" strokeLinecap="round"/>
    {sides.map(d=><At key={d} x={d*12} y={0} w={d}>
      <ellipse rx="4" ry="6.5" fill={ink}/><circle cx="-1" cy="-2" r="1.7" fill="white"/>
      <ellipse cx="7" cy="10" rx="7" ry="4" fill="#ff8967"/>
      {shy&&<path d="M-5 -13l10 5" stroke={ink} strokeWidth="3" strokeLinecap="round"/>}
    </At>)}
    <path d={shy?'M-6 15Q0 7 6 15':'M-7 10Q0 21 7 10'} stroke={ink} strokeWidth="4" strokeLinecap="round" fill="none"/>
  </At>
}
function Dragon({x,y,pose,size=260,r=0,pulse,hits,t,nap=false}:{x:number;y:number;pose:string;size?:number;r?:number;nap?:boolean}&Pick<Shot,'pulse'|'hits'|'t'>){
  return <>
    <Art name={'skyshot/'+pose} x={x} y={y-26*pulse-2*sin(t*3)} size={size} r={r+8*pulse*sin(7*t)+1.2*sin(3*t)}/>
    {/* 牠沒有睡覺的圖：在 ready 那張的眼睛上蓋眼皮（座標是 512 原圖的） */}
    {nap&&<At x={x} y={y-26*pulse-2*sin(t*3)} r={r+8*pulse*sin(7*t)+1.2*sin(3*t)} s={size/512}><g transform="translate(-256 -256)" strokeLinecap="round" strokeLinejoin="round">
      <path d="M205 322Q222 306 237 307L239 316Q236 334 220 334Q206 333 204 325Z" fill="#4a3a8c"/><path d="M203 323Q219 341 239 317" fill="none" stroke="#17102e" strokeWidth="4.5"/>
      <path d="M166 309L181 318L181 327L171 330Q165 322 166 309Z" fill="#4a3a8c"/><path d="M167 319Q172 332 182 324" fill="none" stroke="#17102e" strokeWidth="4"/>
    </g></At>}
    {pulse>0&&hits%3===0&&seq(6).map(i=><Star key={i} x={x+126*cos(t+i*PI/3)} y={y-29+108*sin(t+i*PI/3)} s={pulse*.4} r={i*60}/>)}
  </>
}
export function ShyStar({page:p,c,t,hits,pulse}:Shot){
  const {ease:e,arc:a,k,span}=timing(t)
  const start=p==='hoops',aim=p==='aim',count=p==='count',seek=p==='seek',ride=p==='ride',guide=p==='guide',end=p==='visit'
  const home=['home','call','visit'].includes(p)
  const jump=end&&c==='跳',fly=end&&c==='飛',sleep=end&&c==='睡'
  const soar=aim?span(1.4,4.35,1):0
  const high=['stuck','guide'].includes(p)
  const light=guide&&c==='燈'?e(3.1,2.9):0
  const lift=ride&&c==='雲'?e(3.6,1.6):p==='look'||high?1:0
  const up=p==='look'?e(.4,2.2):high?1:0
  const stone=ride&&c==='石'?span(2.16,5.45,.43):0
  const shade=guide&&c==='傘'?span(2.2,5.6,.52):0
  const dx=610-(jump||fly?310*e(2.65,1.7):0)
  const dy=263-135*soar-(jump?99*e(2.65,1.7)+96*a(2.65,1.7)+28*a(4.4,1.1):fly?165*e(2.65,1.4):0)
    +(sleep?33*e(2.5,.8):0)-(p==='call'?24*a(3.25,1.12):0)
  const pose=aim?t<1.4?'ready':t<2?'jump':t<2.8?'draw':t<4.35?'release':t<5.25?'jump':'idle'
    :count||seek||p==='stuck'?'surprised':p==='shy'||p==='step'||sleep&&t>2.5?'ready'
    :end&&t>2.6&&!sleep?'jump':home?'happy':p==='look'&&t>2.4?'surprised':'idle'
  // 雲從草地到膝頭，再到鼻尖。選錯時回到原處，可以試另一個字。
  let x=382,y=343-51*lift-92*up-76*light
  if(seek){
    const foot=c==='腳',u=e(3.15,foot?2.8:1.36)
    x=mix(foot?548:603,382,u)
    y=mix(foot?343:123,343,u)-(foot?24*Math.abs(sin(3*PI*u)):65*sin(PI*u))
  }
  if(p==='shy')y-=32*a(.7,1.15)
  if(ride)y-=45*a(2.7,1.25)+48*stone
  if(guide)x+=38*light
  const cloud=ride&&c==='雲'?e(2.16,.5):p==='look'||high?1-light:0
  const dim=(p==='stuck'?e(.6,1.6):guide?1-light:0)*.34+shade*.42
  const down=sleep?e(3.5,2.45):0
  const catchUp=jump?e(2.65,1.7):fly?e(2.65,1.3):0
  return <>
    <World night t={t} water={false}/>
    <ellipse cx={dx} cy="377" rx="102" ry="14" fill="#40375a42"/>
    {[420,283,146].map((cx,i)=>{
      const hit=3.15+.55*i
      const ring=start?e(.42+.8*i,.5):aim?1-e(hit,.32):count&&i===0?1-e(2.7,.9):0
      const lit=aim?e(hit,.42):start?0:1
      const sx=cx+17*catchUp-(i-1)*13*down+66*down
      const sy=124+6*sin(3*t+i)+down*209+catchUp*(jump?147:104)
      const hand=p==='home'?e(.3,1.5):home?1:0
      return <g key={i}>
        {ring>0&&<At x={cx} y={124} s={ring} w={.61}>
          <circle r="58" fill="#482d8466" stroke="#ee8629" strokeWidth="15"/>
          <circle r="58" fill="none" stroke="#fff483" strokeWidth="7"/>
        </At>}
        {hand>0&&i<2&&<path d={`M${sx} ${sy}q${-34*hand} 45 ${-(137-13*down)*hand} 0`} stroke="#ffce52" strokeWidth="9" fill="none" strokeLinecap="round"/>}
        {(home||i>0)&&lit>0&&<Star x={sx} y={sy} s={lit*(.92+(count?.29*a(2-i,1):0))} r={7*sin(3*t+i)}/>}
        {aim&&<Pop x={cx} y={124} k={k(hit,.58)}/>}
        {p==='home'&&<Pop x={cx} y={124} k={k(1+.65*i,.85)}/>}
      </g>
    })}
    <rect width="800" height="450" fill="#140d37" opacity={dim}/>
    <Dragon x={dx} y={dy} pose={pose} nap={sleep&&t>3} t={t} pulse={pulse} hits={hits} size={jump||fly?260-70*catchUp:260} r={sleep?-29*e(2.5,.8):p==='step'?7*a(1,2):0}/>
    {sleep&&<Zzz x={600} y={196} s={1.15*e(3,.6)} t={t}/>}
    {p==='step'&&<Pop x={568} y={315} k={k(3.12,.96)}/>}
    {aim&&t>=2.8&&<At x={570-249*(t-2.8)} y={124}>
      <path d="M120 0H0" stroke="#ff7823" strokeWidth="12"/><path d="M107 0H0" stroke="#ffeb60" strokeWidth="6"/>
      <path d="M-57 0L-12 -15L-21 -4H56L80 -17L70 0L80 17L56 4H-21L-12 15Z" fill="#fff28b" stroke="#da6c29" strokeWidth="3"/>
    </At>}
    {ride&&<At x={382} y={370} h={1-stone}><path d="M0 0Q-30 -9 -29 -32Q-6 -31 0 0Q0 -40 27 -39Q25 -8 0 0" fill="#439752"/></At>}
    {stone>0&&<Art name="prop:rock" x={382} y={350} size={91*stone}/>}
    {cloud>0&&<Art name="☁" x={x} y={y+41} size={150*cloud}/>}
    {!(start||aim||count||home)&&<Star x={x+((p==='shy'||p==='stuck')?5*sin(22*t):0)} y={y+4*sin(4*t)-pulse*25} s={seek?e(2.12,.43)*.86:.86} shy={p==='shy'||p==='step'||p==='stuck'||shade>0} r={seek?12*sin(8*t):5*sin(3*t)}/>}
    {seek&&<Pop x={x} y={y} k={k(2.18,.75)}/>}
    {guide&&c==='燈'&&<At x={312+108*light} y={145-89*light} s={span(2.2,5.82,.56)}>
      <circle r="86" fill="#fff7a64d"/><Art name="💡" x={0} y={0} size={94}/>
    </At>}
    {shade>0&&<Art name="☂" x={374} y={129} size={177*shade} r={9*sin(5*t)}/>}
    {guide&&<Pop x={420} y={124} k={k(5.86,.85)}/>}
  </>
}

export function Ball({x,y,r=0,s=1}:{x:number;y:number;r?:number;s?:number}){
  return <At x={x} y={y} s={s} r={r}>
    <circle r="35" fill="#d22c52" stroke="#882340" strokeWidth="5"/>
    <circle cx="-2" cy="-4" r="31" fill="#ff5354"/>
    <path d="M-33 -7Q-2 16 34 -6" fill="none" stroke="#ffdf82" strokeWidth="8"/>
    <ellipse cx="-10" cy="-18" rx="11" ry="6" fill="#fff5df" transform="rotate(-25 -10 -18)"/>
  </At>
}
export function Fish({x,y,open=0,sad=false,r=0,s=1}:{x:number;y:number;open?:number;sad?:boolean;r?:number;s?:number}){
  return <At x={x} y={y} r={r} s={s}>
    <g stroke="#263974" strokeWidth="6" strokeLinejoin="round">
      <path d="M-82 0Q-145 -92 -164 -51L-143 -3L-164 48Q-135 84 -82 0M-68 -32Q-56 -112 0 -87L36 -47" fill="#ff9155"/>
      <ellipse rx="105" ry="74" fill="#4286e7"/>
      <path d="M-97 13Q-36 19 -8 -5Q20 -40 92 -21Q121 4 72 52Q-10 108 -80 47Z" fill="#a9f5f1" stroke="none"/>
      <path d="M-19 -1Q-92 -43 -71 -1T-19 -1Z" fill="#ffb955"/>
      <path d={sad?'M54 20Q79 -6 104 14Q80 6 54 20':`M55 1Q78 ${11+open*80} 104 2Q110 ${-open*30} 55 1`} fill="#6e254b" stroke="#ff8954" strokeWidth="9"/>
    </g>
    {[17,65].map(x=><At x={x} y={-38} key={x}>
      <ellipse rx="24" ry="30" fill="white" stroke="#263974" strokeWidth="5"/>
      <ellipse cx="6" cy="-3" rx="13" ry="18" fill="#242650"/>
      <circle cx="10" cy="-11" r="6" fill="white"/>
      {sad&&<path d="M-18 -18L14 -31" stroke="#263974" strokeWidth="7" strokeLinecap="round"/>}
    </At>)}
    <ellipse cx="16" cy="5" rx="15" ry="8" fill="#ff91a9"/>
  </At>
}
function Glove({x,y,s}:{x:number;y:number;s:number}){
  return <At x={x} y={y} s={s}>
    <path d="M27 -13L4 -37Q-10 -41 -4 -21L-32 -28Q-45 -25 -34 -15L-17 -9L-42 -11Q-54 -3 -40 3L-19 6L-35 10Q-44 23 -24 22L12 20L27 13Z" fill="#ff4c4c" stroke="#921f47" strokeWidth="4" strokeLinejoin="round"/>
    <rect x="17" y="-20" width="18" height="40" rx="5" fill="#ffcc49" stroke="#921f47" strokeWidth="4"/>
  </At>
}
export function FishBall({page:p,c,t,hits,pulse}:Shot){
  const {ease:e,k,arc:a,span}=timing(t)
  const bounce=p==='bounce',thread=p==='thread',stick=p==='stick',tug=p==='tug',eyes=p==='who',bite=p==='catch'
  const ice=p==='trade'&&c==='冰',shrimp=p==='trade'&&c==='蝦',cry=p==='cry',guess=p==='guess'
  const mouth=p==='pass'&&c==='嘴',head=p==='pass'&&c==='頭',net=p==='net',watch=p==='where',end=p==='return'
  const leg=tug&&c==='腿',pull=tug?span(2.32,3.4,.94):0
  const hop=leg?seq(3).reduce((v,i)=>v+a(3.3+.8*i,.8),0):0
  const reel=shrimp?e(3.85,1.48):0
  const chill=ice?span(3,5.55,.45)*sin(43*t):0
  const after=cry||guess||mouth||head||net||watch||end
  const dx=bounce?513+392*(1-e(3.72,1.92)):513+pull*23-(tug?47*a(3.46,1.8):0)
  const dy=264-58*hop-(net?15*a(1.4,.8):0)
  const pose=thread?t<1?'idle':t<2?'nock':'draw':stick?t<1.3?'draw':'release':tug?hop>.05?'jump':t<3.5?'draw':'surprised'
    :eyes||bite||ice||cry?'surprised':net?t<1.4?'ready':'happy':after?'happy':shrimp&&reel>.5?'happy':'idle'
  const nose=end&&c==='鼻',ear=end&&c==='耳',foot=end&&c==='腳'
  // 小兔看著戲走：好奇、笑他被拉著跳、怕水裡的眼睛、氣大魚不開口、丟球、抬頭等球
  const rabbit=foot&&t>3.25&&t<4.45?'kick':cry?'cry':guess||end&&t>3.4?'happy':bounce?t<2?'jump':t<4?'surprised':'cry'
    :thread?t<2?'think':'giggle':stick?t<2.7?'point':'happy'
    :leg?t<3.3?'surprised':'laugh':tug?t<3.4?'surprised':'giggle'
    :eyes?t<2?'giggle':'scared':bite?t<1.5?'surprised':'angry'
    :ice?t<3?'point':t<5.6?'cold':'think':shrimp?t<3.2?'point':'happy'
    :mouth?t<2.4?'happy':t<3?'throw':t<5?'surprised':'happy':head?t<2.4?'happy':t<3?'throw':'happy'
    :net?t<1.5?'surprised':'happy':watch?t<3?'think':'surprised':'surprised'
  const rx=688-(watch?25*e(3,1):end?25:0),ry=294-(guess?45*a(1.6,1.1):foot?47*a(3.32,.98):0)
  // 水面遮住魚身，眼睛先露出來。球從水面回到岸上之後，拿弓弦當彈床。
  const rise=eyes?e(1.9,1.26)*.35:bite?.35+.65*e(.34,1.1):ice||shrimp||after?1:0
  const fishY=421-125*rise+chill*5-16*Math.abs(chill)+4*sin(t*4)-(head?45*a(3.37,.9):foot?39*a(4.91,.89):guess?16*a(3,1)+16*a(4,1):0)
  const sad=cry||guess&&t<2.75
  const open=shrimp?span(3.24,5.4,.43):mouth?span(3.3,4.03,.4)+span(4.92,5.5,.38):ice?.18+.13*chill:after?.38:0
  let x=307+pull*48+chill*6,y=337-40*rise-16*Math.abs(chill)
  if(eyes||bite)y+=19*rise*(1-rise)
  if(bounce){
    x=645-338*e(.55,3)
    y=337-80*(1-e(.55,1.5))-121*a(.55,1.5)-184*a(2.05,1.5)+22*a(3.55,.7)
  }
  if(shrimp||after){x=mix(307,610,shrimp?reel:1);y=shrimp?297-126*a(3.85,1.48):297}
  if(guess)y-=69*a(1.6,1.1)
  if(mouth){const u=span(2.36,4.94,1.4);x-=327*u;y-=149*(a(2.36,1.4)+a(4.94,1.4))}
  if(head){
    x-=393*e(2.36,1.4)-101*e(3.76,1.86)
    y-=143*e(2.36,1.4)+107*a(2.36,1.4)+60*a(3.76,1.86)
  }
  if(net){
    x=318+116*e(0,1.43)+187*e(1.43,2.35)
    y=154+81*e(0,1.43)-300*e(1.43,2.35)-64*a(1.43,2.35)
  }
  if(watch){x=621+22*e(1.9,3.5);y=-65+130*e(1.9,3.5)}
  if(end){
    const u=e(2.35,foot?1.45:ear?1:1.2)
    x=mix(643,ear?664:nose?642:608,u)
    y=mix(65,ear?192:nose?288:315,u)
    if(foot){
      x-=385*e(3.8,1.5)-395*e(5.3,1.45)
      y-=151*e(3.8,1.5)-133*e(5.3,1.45)+145*a(3.8,1.5)+130*a(5.3,1.45)
    }
  }
  const grab=thread?e(1.96,.7):stick||tug||eyes||bite||ice?1:shrimp?1-e(4.58,.64):0
  const reach=thread?0:stick?e(1.3,1.4):1
  const gx=mix(dx-99,x+36,reach),gy=mix(dy-11,y,reach)-59*(stick?a(1.3,1.4):0)
  return <>
    <World night={false} water t={t}/>
    <path d="M382 319Q509 260 800 277V450H376Q342 388 382 319" fill="#d7955d" stroke="#ad633f" strokeWidth="6"/>
    <path d="M376 318Q509 252 800 268V392Q512 426 358 377Z" fill="#abe364" stroke="#649b4f" strokeWidth="6"/>
    {seq(6).map(i=><circle key={i} cx={96+27*i} cy={363-(t*48+i*59)%98} r={5+i%3*3} fill="#afffff80" stroke="#fff" strokeWidth="2"/>)}
    {eyes&&<At x={236} y={393-61*e(1.9,1.26)}>
      {sides.map(d=><At key={d} x={d*24} y={0}>
        <ellipse rx="22" ry="28" fill="white" stroke="#263974" strokeWidth="5"/>
        <ellipse cx={7*sin(4*t)} cy="-6" rx="12" ry="15" fill="#242650"/><circle cx="6" cy="-13" r="5" fill="white"/>
      </At>)}
    </At>}
    {!eyes&&rise>0&&<Fish x={208+4*chill} y={fishY} open={open} sad={sad} r={guess?8*sin(6*t):3*sin(t*4)}/>}
    <path d="M0 346Q40 335 91 346T196 346T301 346T354 346V470H0Z" fill="#3cbad5" stroke="none"/>
    {seq(3).map(i=><path key={i} d={`M${67+i*91} ${349+5*sin(5*t+i)}q24 6 60 0`} fill="none" stroke="white" strokeWidth="5" strokeLinecap="round"/>)}
    {sad&&sides.map(d=><Art key={d} name="💧" x={226+d*23+19} y={280+(t*73+d*18)%65} size={34}/>)}
    {ice&&<At x={437-290*e(2.3,1.1)} y={244-113*a(2.3,1.1)+148*e(5.1,1)} s={e(2.16,.43)*(1-e(5.5,.63))} r={90*t}>
      <rect x="-31" y="-31" width="62" height="62" rx="12" fill="#e3fcff" stroke="#263974" strokeWidth="6"/>
      <path d="M-15 12V-15H12M8 17h9v-9" fill="none" stroke="#69cdf2" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
    </At>}
    {(shrimp||cry)&&<Art name="prop:shrimp" x={cry?322-14*e(.6,1.4):437-115*e(2.3,1.1)} y={cry?238+150*e(.6,1.4):244-113*a(2.3,1.1)-6*e(2.3,1.1)} size={cry?84*(1-e(1.3,.7)):84*e(2.16,.43)} r={23*sin(t*6)}/>}
    <Dragon x={dx} y={dy} size={235} pose={pose} r={pull*13-hop*11+(net?-65*span(.1,1.42,.68):0)} t={t} pulse={pulse} hits={hits}/>
    <Art name={'bunny/'+rabbit} x={rx} y={ry-pulse*23} size={192} r={nose?8*sin(6*t)*e(3.5,.5):0}/>
    {grab>0&&<path d={`M${dx-60} ${dy-9}${leg?`L${dx-18} ${dy+81}`:''}Q${(dx-60+gx)/2} ${gy+16} ${gx} ${gy}`} stroke="#ba2842" strokeWidth="6" fill="none"/>}
    {ear&&seq(8).map(i=><At key={i} x={x} y={y} r={45*i+t*11} s={e(3.9,.68)}><ellipse cy="-41" rx="16" ry="28" fill="#fff8ce" stroke="#ffa548" strokeWidth="4"/></At>)}
    <Ball x={x} y={y+3*sin(5*t)-12*pulse} r={x*1.4+7*sin(4*t)} s={mouth?1-span(3.63,4.95,.23):nose?1-.48*e(3.35,.48):1}/>
    {grab>0&&<Glove x={gx} y={gy} s={grab*.83}/>}
    {bounce&&<Pop x={307} y={344} k={k(3.55,.7)} color="#beffff"/>}
    {stick&&<Pop x={307} y={338} k={k(2.67,.74)}/>}
    {end&&<Pop x={x} y={y} k={k(foot?3.8:3.54,.73)}/>}
  </>
}

export const reels: Reel[] = [
  { id: 'shystar', Scene: ShyStar, hero: '星弓龍', thirdTap: clink, quickReturn: true, spots: starSpots, pieces },
  { id: 'fishball', Scene: FishBall, hero: '星弓龍', thirdTap: boing, quickReturn: true, spots: ballSpots, pieces },
]
