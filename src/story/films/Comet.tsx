import {useId} from 'react'
import {Art,At,Pop,Zzz,ink,seq,sides,sin,cos,abs,PI,timing,type Shot,type Reel,type Point} from './ReelKit'
import {boing,burp} from '../../lib/sfx'
import {TintedImage} from '../../anim/Tinted'

// 兩本書的選字沒有重複。部件飛到手、腳、燈、葉片等實際落點。
const spots:Record<string,Point>={
  跳:[528,336],跑:[528,336],蝶:[398,147],雲:[386,113],星:[616,150],燈:[679,150],
  笑:[400,198],睡:[441,235],飛:[400,285],
  手:[461,286],腳:[522,349],石:[447,248],葉:[428,218],快:[644,247],慢:[644,247],
  頭:[540,172],鼻:[494,256],嘴:[523,264],
}
// 頭說的是「左邊豆」
const pieces={頭:[[0,1,2,3,4,5,6]]}
const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const run=(t:number)=>sin(21*t)>0?'dash':'stride'
const stride=(t:number)=>9*abs(sin(10.5*t))
/** 站著也在呼吸：以腳底為支點微微伸縮，等選字、演完那幾秒才不會像停格 */
const breath=(t:number)=>1+.024*sin(t*4.4)
function Speed({x,y,t,sign=1}:{x:number;y:number;t:number;sign?:number}){
  return <At x={x} y={y} w={sign}>
    {seq(5).map(i=><path key={i} d={`M${45+i*9} ${i*17}h${100+47*sin(t*19+i)}`} stroke={i%2?'#ffeb74':'#c8fbff'} strokeWidth={i===2?8:4} strokeLinecap="round" opacity=".83"/>)}
  </At>
}
function Sparkles({x,y,t}:{x:number;y:number;t:number}){
  return <At x={x} y={y}>{seq(7).map(i=><At key={i} x={112*cos(i*2*PI/7+t)} y={97*sin(i*2*PI/7+t)} s={.65+.32*sin(t*7+i)}>
    <path d="M0 -20L5 -4L16 0L5 5L0 20L-5 5L-16 0L-5 -4Z" fill="#fff288" stroke="white" strokeWidth="3"/>
  </At>)}</At>
}
function Sunset({night,t,scroll,river=false}:{night:number;t:number;scroll:number;river?:boolean}){
  const id=useId()
  return <>
    <defs><linearGradient id={id} x2="0" y2="1">
      <stop stopColor={river?'#49bae4':'#f78c59'}/><stop offset=".62" stopColor={river?'#e6fbff':'#ffe595'}/>
    </linearGradient></defs>
    <rect width="800" height="450" fill={`url(#${id})`}/>
    <g opacity={night}>
      <rect width="800" height="450" fill="#252155"/>
      {seq(43).map(i=><circle key={i} cx={i*117%800} cy={(i*29+i*i*7)%221} r={2+sin(i+t*3)} fill="#faf3ff"/>)}
    </g>
    {[0,1].map(i=><At key={i} x={(scroll*(i+1)*.12)%400-400} y={i*60}>
      {seq(4).map(j=><path key={j} transform={`translate(${400*j} 0)`} d="M-1 243Q98 223 164 151Q204 114 246 157Q320 234 402 243V460H-1Z" fill={(river?['#85ccbc','#48ac8d']:['#cc796f','#974f62'])[i]}/>)}
    </At>)}
    <path d="M0 301Q200 251 400 300T800 287V460H0Z" fill={river?'#a8dc61':'#eaa25c'}/>
    <path d="M0 332Q450 304 800 337V450H0Z" fill={river?'#78c35e':'#ffd17b'}/>
    <g opacity={night*.78}><path d="M0 246Q97 223 164 151Q204 114 246 157Q320 234 402 243Q498 223 564 151Q604 114 646 157Q720 234 802 243V450H0Z" fill="#39376a" opacity=".38"/><path d="M0 301Q200 251 400 300T800 287V460H0Z" fill="#474779"/></g>
    {seq(17).map(i=><path key={i} d={`M${(i*181+scroll)%910-70} ${409+i*19%36}h${i%3*19+20}`} stroke={river?'#d8f97a':'#fff1c6'} opacity=".64" strokeLinecap="round" strokeWidth="5"/>)}
  </>
}
export function Sun({x,y,r=0}:{x:number;y:number;r?:number}){
  return <At x={x} y={y} r={r}>
    {seq(12).map(i=><At key={i} x={0} y={0} r={i*30}><path d="M-13 -55L0 -82L13 -55Z" fill="#ffce39" stroke="#fa8629" strokeWidth="4" strokeLinejoin="round"/></At>)}
    <circle r="59" fill="#fff365" stroke="#ff9c21" strokeWidth="5"/>
    {sides.map(d=><At key={d} x={d*21} y={-9}><ellipse rx="6" ry="10" fill={ink}/><ellipse cx={d*12} cy="19" rx="10" ry="6" fill="#ff956f"/></At>)}
    <circle r="9" cy="5" fill="#ff9049"/><path d="M-13 22Q0 36 13 22" fill="none" stroke={ink} strokeLinecap="round" strokeWidth="5"/>
  </At>
}
function Lamp({x,y,on}:{x:number;y:number;on:number}){
  return <At x={x} y={y}>
    <path d="M0 -240V-47" stroke="#191531" strokeWidth="6"/>
    <g opacity={on}><circle r="77" fill="#ffe76844"/><circle r="54" fill="#fff48b88"/>
      <path d={`M0 0L${135-x} ${412-y}Q${400-x} ${460-y} ${710-x} ${402-y}Z`} fill="#fff6b9" opacity=".14"/>
    </g>
    <circle r="34" fill={on>.5?'#fffba4':'#7e80a6'} stroke="#332445" strokeWidth="5"/>
    <path d="M-49 -13L-22 -51H22L49 -13Z" fill="#26bed8" stroke="#302243" strokeWidth="5"/>
    <path d="M-23 -30L-14 -42" stroke="#d7faff" strokeWidth="6" strokeLinecap="round"/>
  </At>
}
// 以腳底為支點，把同一個姿勢沿光源反方向投到坡面；燈移過頭頂時投影縮短再換邊。
export function Shadow({x,feet,offset,pose,lift,tilt,opacity=1}:{x:number;feet:number;offset:number;pose:string;lift:number;tilt:number;opacity?:number}){
  const h=.52+.36*Math.min(1,abs(offset)/200)
  return <g opacity={opacity*.84} transform={`translate(${x} ${feet})`}>
    <ellipse cx={offset/2} cy="-4" rx={abs(offset)*.6+34} ry="10" fill="#34224c" opacity={.5*Math.max(0,1-lift/32)}/>
    <g transform={`translate(${offset} ${-105*h-lift*.88}) scale(.91 ${h}) rotate(${tilt})`}>
      <TintedImage href={`/hero/comet/${pose}.png`} css="brightness(.22) sepia(.4) hue-rotate(194deg)" size={240}/>
    </g>
  </g>
}

export function BlackPaw({page,c,t,pulse,hits}:Shot){
  const {ease:e,arc:a,span,k}=timing(t)
  const night=page==='night'?e(0,1.1):['find','switch','double','friends'].includes(page)?1:0
  const end=page==='friends',runCopy=c==='跑',race=page==='race',alone=page==='alone',first=page==='dawn'
  const running=first||runCopy||race||alone
  const start=runCopy?2.2:0,stop=runCopy?5.5:race?3.4:alone?2.9:3.7
  const go=running&&t>=start&&t<stop
  const scroll=running?Math.min(Math.max(0,t-start),stop-start)*570:0
  const sunX=637, sunY=106
  const covered=c==='雲'?e(3,1):alone?1:0
  const lamp=c==='燈'?e(2.75,.42):['switch','double','friends'].includes(page)?1:0
  const other=end?1:page==='double'?e(2.4,.67):0
  const spread=c==='飛'?55*a(2.5,3.3):0
  const lampX=page==='switch'?mix(636,139,e(.7,2)):page==='double'||end?139-spread:636
  const side=page==='switch'?mix(-1,1,e(.7,2)):page==='double'||end?1:-1
  let x=first?mix(735,505,e(0,3.7)):page==='switch'?mix(505,400,e(.7,2)):page==='double'||end?400:505
  let feet=386,pose=go?run(t):running&&t>=stop&&t<stop+.65?'brake':'idle'
  let lift=go?stride(t):0,tilt=0
  if(page==='spot'){pose=t<1.4?'surprised':t<3.8?'trap':'think';lift=16*(a(1.45,.5)+a(2.45,.5));tilt=8*a(4,.7)}
  if(page==='name'){pose=t<1.5?'think':t<3?'wave':'happy';lift=25*a(3.2,.65)+13*a(4.6,.6)}
  if(c==='跳'){lift=55*a(2.2,1)+92*a(3.6,1.3)+148*a(5.4,1.5);pose=lift>4?'jump':t<5.5?'ready':'happy'}
  if(runCopy)x-=87*a(2.2,3.4)
  if(race){feet-=65*span(1.3,4.45,1.55);lift+=57*a(3.3,.8);if(t>4.2)pose='surprised'}
  if(page==='plan'){x-=20*(e(2,.3)+e(3,.3)+e(4,.3));pose=t<2?'think':t<4.75?'ready':'show'}
  if(c==='蝶'){pose=t<3.4?'think':t<5?'laugh':'surprised';lift=33*a(5,.55)+16*a(6.3,.45)}
  if(c==='雲'){pose=t<3.6?'wave':'happy';lift=30*(a(4.1,.55)+a(5.2,.55)+a(6.3,.55))}
  if(alone&&t>3.6||page==='night')pose=t<2?'think':t<4?'wave':'think'
  // 星星在右上角：踮腳去搆，搆不到，還被閃得眼花
  if(c==='星'){pose=t<2.7||t>4.7&&t<5.3?'think':t<4.7?'reach':'dizzy';lift=34*(a(2.9,.6)+a(3.7,.6))}
  if(c==='燈'){pose=t<3?'think':t<4.3?'surprised':'happy';lift=50*a(4.8,.8)}
  if(page==='switch'){pose=t<3?'think':'trap';tilt=9*(a(3.4,.6)+a(4.45,.6))}
  if(page==='double'){pose=t<2.5?'wave':'surprised';lift=47*a(4.2,1)}
  if(c==='笑'&&t>2.7){pose='laugh';lift=22*abs(sin((t-2.8)*PI/.8));tilt=9*sin(t*7)}
  if(c==='睡'&&t>2.7){pose='sleep';tilt=5*sin(t*2);lift=3*sin(t*3)}
  if(c==='飛'){lift=132*a(2.5,3.3);pose=t<2.5?'ready':t<5.8?'jump':'show';tilt=360*e(3.2,1.7)}
  if(page==='night'){
    tilt=8*(a(2.25,.66)-a(4.25,.66))
    x-=54*e(1.1,2)+16*a(4.1,1)
  }
  if(c==='星')tilt=7*(a(2.65,.6)+a(3.75,.6)+a(4.85,.6))
  lift+=pulse*34
  const shadow=page==='night'?0:night?lamp:1-covered
  const distance=(end||page==='double'?218:202)+(hits%3===0?32:10)*pulse
  return <>
    <Sunset night={night} t={t} scroll={scroll}/>
    {race&&<path d={`M0 390Q500 ${390-(386-feet)*2.2} 820 390V450H0Z`} fill="#d67b50"/>}
    {night<1&&covered<1&&<g opacity={1-night}><Sun x={sunX} y={sunY} r={6*sin(t*2)+21*a(5,.45)*(c==='蝶'?1:0)}/></g>}
    {c==='蝶'&&<At x={mix(357,sunX,e(2.5,.9))+160*e(5.1,.8)} y={mix(147,111,e(2.5,.9))-64*a(2.5,.9)-100*e(5.1,.8)} w={.72+.27*sin(18*t)}>
      <Art name="prop:butterfly" x={0} y={0} size={78}/>
    </At>}
    {(c==='雲'||alone)&&<Art name="☁" x={alone?637:mix(386,637,e(2.2,1.65))} y={110} size={alone?286:151+135*e(2.2,1.65)}/>}
    {c==='星'&&<Art name="⭐" x={616} y={150} size={77+22*sin(t*5.7)} r={t*18}/>}
    {(lamp>0||c==='燈')&&<Lamp x={lampX} y={c==='燈'?mix(-60,150,e(.65,.84)):150} on={lamp}/>}
    {(page==='double'||end)&&<Lamp x={653+spread} y={end?150:mix(-60,150,e(1.1,.88))} on={other}/>}
    {go&&<Speed x={x} y={feet-105} t={t}/>}
    <Shadow x={x} feet={feet} offset={side*distance*shadow} pose={pose} lift={lift} tilt={tilt} opacity={shadow}/>
    {other>0&&<Shadow x={x} feet={feet} offset={-distance*other} pose={pose} lift={lift} tilt={tilt} opacity={other}/>}
    <At x={x} y={feet-lift} w={2-breath(t)} h={breath(t)}><Art name={'comet/'+pose} x={0} y={-113} size={248} r={tilt} flip={pose==='reach'}/></At>
    {c==='睡'&&t>3.5&&[-1,0,1].map(i=><Zzz key={i} x={x+i*204+18} y={146} s={.72} t={t+i}/>)}
    {c==='飛'&&t>5.8&&<Sparkles x={x} y={275} t={t}/>}
    {page==='spot'&&<Pop x={300} y={310} k={k(.6,.55)}/>}
    {page==='double'&&<Pop x={180} y={270} k={k(3.2,.5)}/>}
    {page==='night'&&[2.5,4.5].map(at=><At key={at} x={x-87} y={239}>
      {seq(3).map(i=>{
        const u=k(at+i*.12,.79)
        return <path key={i} d={`M${-u*119} -27q-25 27 0 54`} fill="none" stroke="#fff7ac" strokeWidth="7" opacity={sin(PI*u)}/>
      })}
    </At>)}
    {pulse>.01&&<Pop x={x} y={feet-112-lift} k={pulse}/>}
  </>
}

// 包子的摺子和蒸氣始終朝上，踢飛時才跟著翻滾。
export function Bun({x,y,t,s=1,r=0}:{x:number;y:number;t:number;s?:number;r?:number}){
  return <At x={x} y={y} s={s} r={r}>
    {seq(3).map(i=>{
      const u=(t*.82+i/3)%1
      return <path key={i} d={`M${i*19-18} ${-38-48*u}q-11 -9 0 -20t0 -20`} fill="none" stroke="#fff" opacity={1-u} strokeWidth="6" strokeLinecap="round"/>
    })}
    <path d="M-51 17Q-56 -13 -27 -28L-9 -40Q0 -47 8 -40L30 -27Q55 -10 51 17C45 42 -44 42 -51 17Z" stroke="#723b3e" fill="#ffdaa3" strokeWidth="5"/>
    <path d="M-47 10Q-50 -18 -7 -38Q-1 -42 8 -37Q46 -16 44 10Q32 25 0 25Q-38 25 -47 10" fill="#fff8df"/>
    <path d="M-33 -11Q-19 -15 -10 -30M-11 -10Q-2 -17 0 -29M26 -13Q15 -16 10 -30" fill="none" stroke="#d68b4e" strokeWidth="4" strokeLinecap="round"/>
    <path d="M-38 -1l-2 6" stroke="white" strokeWidth="7" strokeLinecap="round"/>
  </At>
}
function Leaf({x,y,r}:{x:number;y:number;r:number}){
  return <At x={x} y={y} r={r}>
    <path d="M-88 -26Q-48 -1 78 -22Q62 44 -31 22Q-72 12 -88 -26Z" fill="#85ce31" stroke="#236144" strokeWidth="6"/>
    <path d="M-70 -11Q-10 25 96 -15M-33 4l-12 -13M3 4l13 -14M31 2l12 -12" stroke="#e2f682" fill="none" strokeWidth="5" strokeLinecap="round"/>
  </At>
}
function River({t,scroll}:{t:number;scroll:number}){
  return <>
    <path d="M-10 329Q140 310 380 325T810 320V460H-10Z" fill="#279bcb" stroke="#c6f8ee" strokeWidth="9"/>
    {seq(24).map(i=><path key={i} d={`M${(i*173+scroll-46*t+1600)%908-64} ${350+i*31%97}q14 7 30 0t29 0`} fill="none" stroke="#b1f0f5" strokeWidth="5" opacity=".72" strokeLinecap="round"/>)}
  </>
}
function Splash({x,t}:{x:number;t:number}){
  return <>{seq(11).map(i=>{
    const u=timing(t).k(i*.025,.9)
    return <ellipse key={i} cx={x+(i-4)*41*u} cy={372-(100+i%3*69)*4*u*(1-u)} rx="10" ry="16" fill="#87e5ff" stroke="#e4fbff" strokeWidth="3" opacity={1-u}/>
  })}</>
}
export function FastBun({page,c,t,pulse,hits}:Shot){
  const {ease:e,arc:a,k,span}=timing(t)
  const morning=page==='morning',serve=page==='serve',brake=page==='brake',reach=page==='reach'
  const save=page==='save',boat=page==='boat',pace=page==='pace',fast=c==='快',slow=c==='慢'
  const finish=page==='finish',missing=page==='missing',end=page==='snack'
  const water=['river','drop','save','boat','bank','pace','finish','missing'].includes(page)
  const bob=5*sin(4*t)
  const progress=fast?span(2.2,4.3,1.42):slow?e(2.25,4.3):finish||missing?1:0
  const scroll=serve?t*355:brake?400*e(0,1.5):boat?t*202:pace?progress*200:0
  const leafX=boat?418+20*sin(t*2):mix(420,212,progress)
  const leafY=380+bob
  let x=605,y=water?229:287,pose='idle',tilt=0
  let bx=390,by=150,roll=0,size=1
  let rabbitX=164,rabbitY=256,rabbitPose='idle'
  if(morning){rabbitX=376;rabbitY=283-13*abs(sin(1.75*t));rabbitPose=t<3?'hungry':'cry'}
  if(serve){
    x=mix(778,519,e(0,1.5));pose=run(t);y-=stride(t)
    bx=x-110;by=y+28
  }
  if(brake){
    x=mix(519,416,e(0,1.25))+155*e(2,2);pose=t<.85?run(t):t<2?'brake':'surprised'
    bx=t<1.2?x-110:mix(306,171,e(1.2,1.35))+185*e(2.55,2.8)
    by=315-188*e(1.25,1.65)-37*a(3.2,1.2);roll=360*e(1.2,2.45)
  }
  if(reach){
    const hand=c==='手',hit=hand?2.85:3
    const q=e(1.95,hit-1.95),u=k(hand?3.3:3,2.55)
    x=562;pose=t<1.95?(hand?'catch':'trap'):t<hit+.35?(hand?'catch':'kick'):hand?'surprised':'happy'
    bx=mix(354,hand?462:456,q)-167*u
    by=mix(132,hand?316:343,q)-200*4*u*(1-u)-169*u
    roll=u*660
    if(!hand&&t>5.55){by-=34*a(5.55,.65);by+=9*sin((t-5.55)*4);y-=24*(a(5.7,.5)+a(6.5,.5))}
    if(hand&&t>3.2){x+=9*sin(38*t)*span(3.2,5);tilt=8*sin(20*t)*span(3.2,5)}
  }
  if(page==='river'||page==='drop'){
    pose=page==='river'?run(t):t<2?'surprised':'think'
    bx=page==='river'?mix(612,393,e(.1,3)):393
    by=page==='river'?mix(134,208,e(.3,5))-65*a(.3,3):208+54*e(.4,4.6)
    roll=page==='river'?360*e(.3,3):8*sin(t*4)
    if(page==='river')y-=stride(t)
  }
  if(save){
    pose=t<2.2?'ready':t<3?'catch':c==='石'?'surprised':'happy'
    bx=mix(393,420,e(2,2.5));by=262+12*sin(t*3)
    if(c==='葉')by=mix(262,leafY-45,e(2.7,1.8))-24*a(4.5,.65)
    else{by-=101*a(3.1,2.15);tilt=15*a(3.62,.7)}
  }
  if(boat||page==='bank'||pace||finish){
    bx=leafX;by=leafY-45;roll=bob
    pose=boat?run(t):page==='bank'?'wave':'ready'
    if(boat)y-=stride(t)
    if(page==='bank')rabbitX=mix(-95,164,e(0,1.5))
    if(pace){
      x=fast?605-278*progress:605-78*progress
      if(fast&&t>=2.2&&t<6.2||slow&&t>=2.25&&t<6.55){
        pose=fast?(t<3.8?run(t):t<4.4?'brake':'surprised'):run(t*.34)
        y-=stride(fast?t:t*.34)
      }
      if(fast){by-=105*a(4.3,1.25);roll+=360*e(4.3,1.25)}
      if(slow&&t>6.55)pose='show'
    }
    if(finish){
      x=527-42*e(1.6,2.6);pose=t<1.6?'idle':t<4.2?run(t*.35):'brake'
      // 小兔剛要伸手，葉片受浪一拍，把包子拋出畫面。
      bx+=207*e(5.1,.93);by-=460*e(5.1,.93);roll+=300*e(5.1,.93)
      rabbitPose=t<4.9?'reach':'surprised'
    }
  }
  if(missing){x=506;pose='think';rabbitPose=t<2?'ponder':t<4?'peek':'surprised'}
  if(end){
    const head=c==='頭',nose=c==='鼻'
    const at=head?3.5:nose?3.35:3.5,u=k(at,1.1)
    x=557;y=285-(head?82*a(2.9,1.2):0)
    rabbitX=221;rabbitY=291
    pose=t>5?'laugh':head?(t>2.9?'jump':'idle'):nose?(t<3.35?'think':'surprised'):(t<2.95?'idle':'laugh')
    rabbitPose=t<4.2?'hungry':t<5.2?'eat':'happy'
    const sneeze=nose?6*sin(42*t)*span(2.4,3.35,.16):0
    x+=sneeze
    bx=mix(x-(head?16:64),rabbitX+42,u)
    by=mix(head?Math.max(72,y-102):nose?y-22:y-8,rabbitY, u)-(head?26:91)*4*u*(1-u)
    roll=360*u;size=(head?1:.74)*(1-e(at+.89,.24))*(!head&&!nose?1-.4*e(2.95,.33):1)
  }
  if(morning)tilt=7*sin(4*t)
  if(page==='bank'){
    rabbitPose=t<1.7?'dash':'wave'
    rabbitY-=28*a(1.85,.55)+17*a(3.5,.58)
  }
  if(pace){
    rabbitPose=fast&&t>3?'surprised':slow&&t>6?'happy':'reach'
    rabbitY-=30*(fast?a(3.66,.61):a(6.1,.75))
  }
  if(missing){
    rabbitX+=39*e(0,1)
    rabbitY+=13*a(1.8,.8)+12*a(3.1,.77)
    tilt=-8*a(2,.9)+10*a(3.3,.87)
  }
  if(end){
    rabbitY-=18*a(4.45,.46)+41*a(5.65,.75)+23*a(6.48,.6)
    if(t>5.4)tilt=6*sin(8*t)
  }
  const rabbit=morning||['bank','pace','finish','missing','snack'].includes(page)
  const leaf=c==='葉'||boat||page==='bank'||pace||finish||missing
  return <>
    <Sunset river t={t} night={0} scroll={scroll}/>
    <Sun x={673} y={97} r={5*sin(t*2)}/>
    {rabbit&&<Art name="🏠" x={morning?576:100} y={178} size={225}/>}
    {rabbit&&<>
      <ellipse cx={rabbitX} cy={water?318:387} rx="76" ry="11" fill="#16404d40"/>
      <At x={rabbitX} y={rabbitY+(water?68:104)-pulse*24} w={2-breath(t+.6)} h={breath(t+.6)}><Art name={'bunny/'+rabbitPose} x={0} y={water?-90:-104} size={water?187:218} r={morning?tilt:0} flip/></At>
    </>}
    {morning&&[.6,2.3].map(at=><Pop key={at} x={rabbitX} y={rabbitY+44} k={k(at,.58)}/>)}
    {!morning&&<>
      <ellipse cx={x} cy={water?318:392} rx="87" ry="12" fill="#16404d44"/>
      {(pose==='dash'||pose==='stride')&&!slow&&<Speed x={x} y={y-19} t={t}/>}
      <At x={x} y={y+(water?96:117)} w={2-breath(t)} h={breath(t)}><Art name={'comet/'+pose} x={0} y={water?-96:-117} size={water?205:250} r={tilt}/></At>
    </>}
    {water&&<River t={t} scroll={scroll}/>}
    {save&&t<3.1&&<At x={mix(433,leafX,e(2.25,.85))} y={mix(233,leafY,e(2.25,.85))-50*a(2.25,.85)} r={360*e(2.25,.85)}>
      {c==='石'?<Art name="prop:rock" x={0} y={0} size={88}/>:<Leaf x={0} y={0} r={0}/>}
    </At>}
    {leaf&&(!save||t>=3.1)&&<Leaf x={leafX} y={leafY} r={bob+(finish?23*a(5,.5):0)}/>}
    {fast&&t>5.55&&<Splash x={leafX} t={t-5.55}/>}
    {c==='石'&&t>3.1&&<Splash x={420} t={t-3.1}/>}
    {c==='石'&&t>3.55&&t<5.65&&<Art name="💦" x={x-38} y={y+44*e(3.6,1.9)} size={78}/>}
    {(fast||slow)&&t>2.25&&t<6.5&&seq(4).map(i=>{
      const back=fast&&t>4,wind=(t*(fast?2.1:.65)+i*.24)%1
      return <path key={i} d={`M${(back?220:562)+(back?1:-1)*wind*265} ${280+20*i}q${back?64:-64} 16 ${back?92:-92} 0`} fill="none" stroke="white" strokeWidth={fast?8:4} strokeLinecap="round" opacity={sin(PI*wind)}/>
    })}
    {!morning&&!missing&&<Bun x={bx} y={by-33*pulse} s={size} t={t} r={roll+12*pulse}/>}
    {c==='鼻'&&<At x={x-66} y={by}>
      {seq(4).map(i=>{
        const u=k(3.35,.42)
        return <circle key={i} cx={-114*u} cy={u*(i-1.5)*38} r={11*(1-u)} fill="#c2f8ff" opacity={sin(PI*u)}/>
      })}
    </At>}
    {reach&&<Pop x={457} y={c==='手'?316:343} k={k(c==='手'?2.85:3,.45)}/>}
    {end&&t>5.4&&<Sparkles x={rabbitX} y={rabbitY} t={t}/>}
    {hits>0&&hits%3===0&&pulse>.01&&<Sparkles x={morning||missing?rabbitX:bx} y={morning||missing?rabbitY:by} t={t}/>}
  </>
}

export const reels: Reel[] = [
  { id: 'blackpaw', Scene: BlackPaw, hero: '電光豹', thirdTap: boing, quickReturn: true, spots, pieces },
  { id: 'fastbun', Scene: FastBun, hero: '電光豹', thirdTap: burp, quickReturn: true, spots, pieces },
]
