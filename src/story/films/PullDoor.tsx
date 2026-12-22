import {useId,type ReactNode} from 'react'
import {Art,At,Pop,World,ink,sin,cos,abs,seq,sides,timing,type Shot,type Reel} from './ReelKit'
import {rumble} from '../../lib/sfx'

// 《大力神開門》：主角用姿勢圖，房子、門、蛋糕和所有會變形的東西用 SVG 畫。
// 門上那張「拉」從頭到尾都在，孩子可以自己讀；每一段都從同一個站位開始、回到同一個站位（HOME）。
const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const GROUND=378
/** 大力神站的地方、房子的中心 */
const HOME=300, HOUSE=560
/** 門框中心（房子裡的座標）與門的大小 */
const DOORWAY=-82, DW=104, DH=164

/** 站在 (x,y) 的角色：以腳底為支點轉、壓扁、拉長。圖都朝左，right 是朝右 */
export function Actor({who,pose,x,y=GROUND,size=250,r=0,h=1,w=1,right=false}:{
  who:'hercules'|'bunny'|'eric';pose:string;x:number;y?:number;size?:number;r?:number;h?:number;w?:number;right?:boolean}){
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${(right?-1:1)*w} ${h})`}>
    <image href={`/hero/${who}/${pose}.png`} x={-size/2} y={-.953*size} width={size} height={size}/>
  </g>
}
export const Shadow=({x,rx,y=GROUND+2}:{x:number;rx:number;y?:number})=><ellipse cx={x} cy={y} rx={rx} ry={rx*.13} fill="#27436533"/>

/** 門：腳底中心是 (0,0)。kind 是最後換上去的新門 */
function Door({kind='wood',t=0,wiggle=0}:{kind?:'wood'|'餅'|'冰';t?:number;wiggle?:number}){
  if(kind==='餅')return <g>
      <rect x={-DW/2} y={-DH} width={DW} height={DH} rx="24" fill="#e9a94f" stroke="#8a4b22" strokeWidth="7"/>
      <rect x={-DW/2+10} y={-DH+10} width={DW-20} height={DH-20} rx="17" fill="none" stroke="#f9cf83" strokeWidth="6" strokeDasharray="3 13" strokeLinecap="round"/>
      {[[-24,-128],[20,-112],[-10,-84],[28,-62],[-28,-44],[8,-26],[-2,-142]].map(([x,y],i)=><ellipse key={i} cx={x} cy={y} rx="9" ry="7" fill="#6b341c" transform={`rotate(${i*31} ${x} ${y})`}/>)}
  </g>
  if(kind==='冰')return <g>
    <rect x={-DW/2} y={-DH} width={DW} height={DH} rx="14" fill="#a9efff" stroke="#3c93d8" strokeWidth="7" opacity=".93"/>
    <path d="M-34 -146L-12 -146L-40 -96V-128ZM18 -92L36 -92L2 -24L-16 -24Z" fill="white" opacity=".8"/>
    {seq(4).map(i=><At key={i} x={-34+i*23} y={-DH+20+(i%2)*60} r={t*30+i*20} s={.7}><path d="M0 -14V14M-12 -7L12 7M-12 7L12 -7" stroke="white" strokeWidth="5" strokeLinecap="round"/></At>)}
  </g>
  return <g>
    <rect x={-DW/2} y={-DH} width={DW} height={DH} rx="12" fill="#c4703a" stroke={ink} strokeWidth="6"/>
    {[-1,0,1].map(i=><path key={i} d={`M${i*26} ${-DH+8}V-8`} stroke="#94492a" strokeWidth="4"/>)}
    <circle cx={-DW/2+17} cy="-66" r="9" fill="#ffd44c" stroke={ink} strokeWidth="4"/>
    <At x={4} y={-DH+48} r={4*sin(t*2)+wiggle*9} s={1+wiggle*.24}>
      <rect x="-37" y="-38" width="74" height="74" rx="10" fill="#fffdf0" stroke="#e24b4b" strokeWidth="6"/>
      <circle cy="-31" r="5" fill="#e24b4b"/>
      <text textAnchor="middle" y="24" fontSize="58" fontWeight="700" fill="#2b2340" style={{fontFamily:'var(--kai)'}}>拉</text>
    </At>
  </g>
}

/** 門橫著舉在頭上（門的中心在 x,y） */
const Held=({x,y,r=0}:{x:number;y:number;r?:number})=><At x={x} y={y} r={r}><g transform={`rotate(90) translate(0 ${DH/2})`}><Door t={0}/></g></At>
/** 被咬過的東西：spots 是一口一口的位置，n 是咬了幾口 */
export function Bitten({spots,n,children}:{spots:number[][];n:number;children:ReactNode}){
  const id=useId()
  return <>
    <mask id={id} maskUnits="userSpaceOnUse" x="-160" y="-240" width="320" height="280"><rect x="-160" y="-240" width="320" height="280" fill="white"/>
      {spots.slice(0,n).map(([x,y,R=28],i)=><g key={i} fill="black"><circle cx={x} cy={y} r={R}/>{seq(6).map(j=><circle key={j} cx={x+(R-3)*cos(j)} cy={y+(R-3)*sin(j)} r={R*.38}/>)}</g>)}
    </mask>
    <g mask={`url(#${id})`}>{children}</g>
  </>
}
const COOKIE_BITES=[[44,-150],[14,-160],[-24,-156],[46,-108],[6,-122],[-38,-118],[42,-64],[4,-82],[-34,-76],[44,-20],[8,-42],[-32,-36],[14,-4],[-30,-2]].map(([x,y])=>[x,y,30])
const CAKE_BITES=[[-74,-96],[76,-92],[-70,-48],[74,-44],[-52,-104],[54,-100],[-46,-20],[50,-16]].map(([x,y])=>[x,y,30])
/** 房子：底邊中心是 (0,0)。door 是門框裡的門，inside 是窗裡的人 */
function House({x,y=GROUND,r=0,sq=1,door,window:pane,cake=true,night=false}:{
  x:number;y?:number;r?:number;sq?:number;door?:ReactNode;window?:ReactNode;cake?:boolean;night?:boolean}){
  const id=useId()
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${2-sq} ${sq})`} strokeLinejoin="round">
    <rect x="78" y="-300" width="38" height="80" fill="#b75b50" stroke={ink} strokeWidth="6"/>
    <rect x="-162" y="-196" width="324" height="196" rx="8" fill={night?'#c9b0d8':'#fff0cf'} stroke={ink} strokeWidth="7"/>
    <path d="M-192 -188L-104 -292H104L192 -188Z" fill={night?'#a04468':'#f0605a'} stroke={ink} strokeWidth="7"/>
    {[-1,0,1].map(i=><path key={i} d={`M${i*76-34} -214q17 19 34 0t34 0`} fill="none" stroke="#ffffff66" strokeWidth="6" strokeLinecap="round"/>)}
    <g transform={`translate(${DOORWAY} 0)`}>
      <rect x={-DW/2-6} y={-DH-6} width={DW+12} height={DH+6} rx="14" fill="#5a3550" stroke={ink} strokeWidth="5"/>
      <rect x={-DW/2+3} y={-DH+4} width={DW-6} height={DH-6} rx="9" fill={night?'#3b2850':'#ffd98a'}/>
      {cake&&<><path d="M-34 -4V-34H34V-4" stroke="#9a5a34" strokeWidth="7" fill="none"/><Art name="🎂" x={0} y={-62} size={62}/></>}
      {door}
    </g>
    <defs><clipPath id={id}><rect x="26" y="-160" width="112" height="104" rx="10"/></clipPath></defs>
    <rect x="26" y="-160" width="112" height="104" rx="10" fill={night?'#ffe07a':'#9adcf5'} stroke={ink} strokeWidth="6"/>
    <g clipPath={`url(#${id})`}>{pane}</g>
    <path d="M18 -54H146" stroke={ink} strokeWidth="14" strokeLinecap="round"/><path d="M20 -54H144" stroke="#fff" strokeWidth="6" strokeLinecap="round"/>
  </g>
}
/** 前景的樹、柵欄和花：房子被推走時往後退，看得出跑了多遠 */
function Yard({off=0}:{off?:number}){
  return <>{seq(9).map(i=>{
    const x=((i*173-off)%1557+1557)%1557-220
    return i%3===0?<Art key={i} name="🌳" x={x} y={290} size={170}/>
      :<g key={i} transform={`translate(${x} 340)`}>{seq(3).map(j=><path key={j} d={`M${j*26-26} 36V-14l9 -11l9 11V36Z`} fill="#fff6e2" stroke="#a8815f" strokeWidth="4"/>)}<path d="M-34 8H52" stroke="#a8815f" strokeWidth="5"/></g>
  })}</>
}
export const Sweat=({x,y,t,n=3}:{x:number;y:number;t:number;n?:number})=><>{seq(n).map(i=>{
  const u=(t*1.5+i/n)%1
  return <At key={i} x={x+(i-1)*34+(i-1)*42*u} y={y-46*sin(u*3)+30*u} s={1-u*.5}><path d="M0 -14Q12 4 0 9Q-12 4 0 -14Z" fill="#7fdcff" stroke="#2c8ed0" strokeWidth="3"/></At>
})}</>
const Gust=({t,k=1,dir=-1}:{t:number;k?:number;dir?:number})=><g opacity={k}>{seq(8).map(i=>{
  const u=(t*.85+i*.29)%1, x=dir<0?900-1100*u:-100+1100*u
  return <path key={i} d={`M${x} ${84+i*37}q${dir*46} -22 ${dir*92} 0t${dir*92} -4q${dir*28} -26 ${dir*4} -30`} fill="none" stroke="#fff" strokeWidth={7-i%3} strokeLinecap="round" opacity=".85"/>
})}</g>
export const Puff=({x,y,k,n=7}:{x:number;y:number;k:number;n?:number})=>k<=0||k>=1?null:<>{seq(n).map(i=>
  <circle key={i} cx={x+(i-(n-1)/2)*24*(1+k)} cy={y-(22+i*13%30)*k} r={(17+i*7%11)*(1-k*.7)} fill="#fff" opacity={.9*(1-k)}/>)}</>

function Outside({page:p,c,t,hits,pulse}:Shot){
  const {ease:e,arc:a,k,span}=timing(t)
  const night=p==='gone'||p==='newdoor'
  const off=p==='oops'||p==='wind'||p==='save'||p==='table'||night // 門已經拆下來了
  const breathe=.012*sin(t*5)
  let hx=HOME,hy=GROUND,hr=0,hh=1+breathe,hw=1-breathe,pose='idle',right=true
  let tilt=0,houseX=HOUSE,houseR=0,houseSq=1,yard=0,houseY=GROUND
  let bx=95,by=-8,bpose='wave',br=0 // 窗裡的小兔（房子的座標）
  let door:ReactNode=off?null:<Door t={t}/>
  let cake=!off||p==='oops'
  const front:ReactNode[]=[],back:ReactNode[]=[]
  let rabbit:ReactNode=null

  if(p==='smell'){
    const run=e(0,1.6)
    hx=mix(-60,HOME,run);pose=t<1.75?'dash':t<2.6?'surprised':t<4.2?'drool':'happy'
    hy=GROUND-20*abs(sin(t*11))*(1-k(1.55,.2))-(t>2.6?26*abs(sin((t-2.6)*4.2)):0);hr=t<1.75?6:0
    br=8*sin(t*8);bpose='wave'
    // 蛋糕的香味飄過去
    front.push(<path key="s" d={`M${430-6*sin(t*3)} 258q-26 ${-28+8*sin(t*4)} -46 -8t-44 -6t-34 -4`} fill="none" stroke="#ff9ac2" strokeWidth="9" strokeLinecap="round" strokeDasharray="150" strokeDashoffset={150*(1-e(1.7,1.1))} opacity={span(1.7,5.6,.5)}/>)
    front.push(<At key="c" x={560} y={mix(140,86,e(2.4,.7))+5*sin(t*3)} s={e(2.4,.6)}><circle r="52" fill="#fff" stroke={ink} strokeWidth="5"/><Art name="🎂" x={0} y={-3} size={78}/></At>)
  }
  if(p==='shut'){
    const hit=a(.62,.36)+a(1.52,.36)+a(2.42,.36), strain=span(3.3,5.1,.3)
    hx=HOME+62+44*hit+34*strain;pose=t<3.1?'push':t<5.1?'push':'tired'
    hw=1-.08*hit+.06*strain;hh=1+breathe+.05*hit-.09*strain;hr=8*strain+strain*2.4*sin(t*38)
    if(t>=5.1){hx=mix(HOME+96,HOME+40,e(5.1,.4));hr=5*sin(t*9)}
    houseR=1.6*hit*sin(t*40)+strain*1.2*sin(t*34);houseSq=1-.03*hit
    bpose='surprised';by=-8-10*hit
    front.push(<Pop key="p" x={452} y={268} k={k(.8,.45)||k(1.7,.45)||k(2.6,.45)}/>)
    if(t>2.8)front.push(<Sweat key="w" x={hx-24} y={170} t={t}/>)
  }
  if(p==='note'){
    // 鼻子抬得高高的，走過來走過去，就是不看門
    pose=t<3?'walk':'smug';right=t<1.6||t>=3
    hx=t<1.6?mix(HOME+52,HOME+70,e(0,1.5)):t<3?mix(HOME+70,HOME-60,e(1.6,1.4)):mix(HOME-60,HOME,e(3,.9))
    hy=GROUND-13*abs(sin(t*7))*(t<3.9?1:0);hr=t>=3.9?-6+4*sin(t*4):0
    const w=a(1.9,.8)+a(3.1,.8)+a(4.3,.8)+a(5.3,.8)
    door=<Door t={t} wiggle={w}/>
    bpose='point';br=6*sin(t*9)
    front.push(<g key="r" opacity={w}>{seq(10).map(i=><path key={i} d="M0 -62v-20" transform={`translate(482 262) rotate(${i*36+t*30})`} stroke="#ffcf2e" strokeWidth="8" strokeLinecap="round"/>)}</g>)
  }
  if(p==='bash'){
    const head=c==='頭', back1=e(2.05,.7), go=k(2.85,.4), hurt=t>=3.25, home=e(6.4,1)
    hx=t<3.25?mix(mix(HOME,HOME-105,back1),HOME+92,go*go):mix(mix(HOME+92,HOME-24,e(3.25,.65)),HOME,home)
    hy=GROUND-(hurt?54*a(3.25,.65):0)
    pose=t<1.7?'smug':t<2.85?(head?'sneak':'stomp'):t<3.25?(head?'bow':'kick'):t<6.9?(head?'dizzy':'cry'):'idle'
    if(head){hr=t<3.25?26*go:hurt&&t<6.9?7*sin(t*6):0}
    else if(hurt&&t<6.6){hy-=30*abs(sin((t-3.9)*4.5))*(t>3.9?1:0);hr=9*sin(t*9);pose='kick'}
    if(!hurt&&t>2){hh=1-.12*back1*(1-go);hw=1+.1*back1*(1-go)}
    const hit=a(3.22,.42);houseR=3*hit*sin(t*45);houseSq=1-.05*hit;by=-8-20*hit
    bpose=hurt?(t<5?'surprised':'giggle'):'point'
    front.push(<Pop key="p" x={450} y={258} k={k(3.25,.62)}/>)
    if(head)front.push(<At key="f" x={hx-4} y={hy-222+7*sin(t*6)+(t>6.7?230*k(6.7,.6):0)} s={e(4.35,.5)*(1-k(6.95,.35))} r={12*sin(t*6)}>
      <path d="M0 6V54" stroke="#3aa04c" strokeWidth="9"/><Art name="🌼" x={0} y={-20} size={98}/></At>)
    else if(hurt)front.push(<At key="f" x={mix(hx+74,hx+42,home)} y={hy-34} s={span(3.3,6.8,.35)*(1+.12*sin(t*13))} r={-12}>
      <path d="M-26 22Q-40 -14 -14 -24Q16 -40 42 -22Q66 -12 58 14Q50 30 -26 22Z" fill="#ff5c50" stroke={ink} strokeWidth="6"/>
      {seq(4).map(i=><circle key={i} cx={32+i*9} cy={-23+i*7} r={10-i} fill="#ff7a6c" stroke={ink} strokeWidth="4"/>)}
      {seq(3).map(i=><path key={'z'+i} d={`M${-10+i*26} -44q8 -10 0 -20`} stroke="#ff8d4a" strokeWidth="6" fill="none" strokeLinecap="round"/>)}
    </At>)
  }
  if(p==='peek'){
    // 小兔整個人探出窗外，一直指著門
    const lean=e(.3,.6)
    pose=t<2.7?'listen':'think';hr=t<2.7?5*sin(t*4):-4+3*sin(t*3)
    bpose=''
    const tap=abs(sin(t*6))
    rabbit=<Actor who="bunny" pose={t<1.4?'reach':'point'} x={HOUSE+mix(92,62,lean)} y={GROUND-mix(20,62,lean)-15*tap} size={mix(150,196,lean)} r={-14*lean-5*tap}/>
    door=<Door t={t} wiggle={a(2.6,.7)+a(3.7,.7)+a(4.8,.7)}/>
    hy=GROUND-(t>2.7?0:12*abs(sin(t*5)));hx=HOME+(t>2.7?14*sin((t-2.7)*2.4):0)
    front.push(<g key="q" opacity={e(2.7,.4)}>{seq(2).map(i=><text key={i} x={hx-64+i*96} y={132+9*sin(t*4+i)} fontSize="56" fontWeight="900" fill="#ff8a3d" stroke="#fff" strokeWidth="8" paintOrder="stroke">?</text>)}</g>)
  }
  if(p==='act'&&c==='推'){
    tilt=7*span(2.75,4.5,.45)
    const strain=span(1.9,2.75,.25), far=e(2.7,1.85)-e(5.4,1.7), fast=span(2.8,4.4,.3)
    hx=mix(HOME,HOME+92,e(1.5,.45))-92*e(7.1,.6)
    pose=t<1.4?'idle':t<4.6?'push':t<5.35?'surprised':t<7.2?'pull':'tired'
    hr=t<4.6?12*strain+10*fast:t<7.2&&t>5.35?-10:0
    hy=GROUND-9*abs(sin(t*15))*fast-6*abs(sin(t*11))*span(5.4,7.1,.2)
    yard=1180*far;houseY=GROUND+16*far
    houseX=HOUSE+18*fast-4*sin(t*20)*span(5.4,7.1,.2)
    houseR=5*fast+2.2*sin(t*24)*(fast+span(5.4,7.1,.2)*.6)+1.2*strain*sin(t*40);houseSq=1-.05*a(4.45,.5)
    bpose=t<2.6?'wave':t<4.9?'scared':t<7.1?'dizzy':'tired';by=-8-14*abs(sin(t*12))*fast
    if(far>.02)back.push(<Puff key="d" x={HOUSE-120} y={GROUND} k={(t*2.4)%1} n={5}/>)
    if(fast>0)front.push(<g key="l" opacity={fast}>{seq(5).map(i=><path key={i} d={`M${210-((t*900+i*97)%240)} ${210+i*36}h-90`} stroke="#fff" strokeWidth="7" strokeLinecap="round"/>)}</g>)
    if(t>5.3)front.push(<Sweat key="w" x={hx} y={166} t={t}/>)
  }
  if(p==='act'&&c==='拉'){
    const strain=span(2,3.35,.4), free=t>=3.35, fly=e(3.35,1.15), land=t>=4.5
    pose=t<1.6?'idle':!free?'pull':!land?'surprised':t<5.7?'flat':'laugh'
    hx=!free?mix(HOME,HOME+72,e(1.4,.5))-20*strain+2*strain*sin(t*40):mix(HOME+52,HOME-40,fly)+40*e(5.7,.7)
    hr=!free?-15*strain:!land?-24*a(3.35,1.15):0;hy=GROUND-58*a(3.35,1.15)
    houseR=1.6*strain*sin(t*36)-3*a(3.35,.5);houseSq=1+.05*strain-.08*a(3.35,.5)
    bpose=free?'happy':'know';by=-8-(free?18*abs(sin(t*6)):0)
    cake=true
    // 門先被拉彎，再整扇飛出來，最後壓在他身上；他把門舉起來
    door=free?null:<g transform={`translate(${-13*strain} 0) skewX(${5*strain})`}><Door t={t}/></g>
    if(free){
      const up=e(5.6,.8)
      front.push(<At key="d" x={mix(mix(HOUSE+DOORWAY,HOME-30,fly),HOME,up)} y={mix(mix(GROUND,GROUND-60,fly)-150*a(3.35,1.15),GROUND-222,up)} r={mix(-270*fly,-270,up)+(land?2*sin(t*8):0)}><g transform={`translate(0 ${DH/2*fly})`}><Door t={t}/></g></At>)
      if(t>=5.7){pose='lift'}
      front.push(<Pop key="p" x={HOUSE+DOORWAY} y={280} k={k(3.35,.6)}/>,<Puff key="u" x={HOME-30} y={GROUND} k={k(4.45,.8)}/>)
    }
  }
  if(p==='oops'){
    const look=sin(t*2.1)
    pose=t<3.2?'lift':'lift';hx=HOME+16*look;hr=4*look;hy=GROUND-10*abs(sin(t*4.2))
    front.push(<Held key="d" x={hx+6*look} y={hy-222} r={7*sin(t*4.2)}/>,<Sweat key="w" x={hx} y={250} t={t}/>)
    bpose=''
    const out=e(.6,.9)
    rabbit=<Actor who="bunny" pose={t<1.6?'walk':t<3.6?'surprised':'laugh'} x={mix(HOUSE+DOORWAY+10,HOUSE+DOORWAY+40,out)} y={GROUND+6-10*abs(sin(t*(t>3.6?9:4)))} size={mix(140,178,out)}/>
    front.push(<g key="q" opacity={span(1.7,5.9,.3)}><text x={HOUSE+DOORWAY-10} y={176-6*sin(t*5)} fontSize="64" fontWeight="900" fill="#ff5c50" stroke="#fff" strokeWidth="9" paintOrder="stroke">!</text></g>)
  }
  // 這一頁 6.2 秒結束時剛好回到中間，下一頁從中間接著飄
  const tf=p==='wind'?t-6.2:t, cakeAir={x:440+62*sin(tf*1.9),y:116+32*sin(tf*3.1)}
  if(p==='wind'){
    const u=e(1.5,1.5)
    pose='lift';hr=-9*span(.6,6.2,.4)+3*sin(t*7);hx=HOME-14*sin(t*2)
    front.push(<Held key="d" x={hx-12} y={hy-222} r={-8+12*sin(tf*5.5)}/>)
    cake=false
    bpose='';rabbit=<Actor who="bunny" pose={t<1.6?'surprised':'reach'} x={HOUSE+DOORWAY+48-10*sin(t*4)} y={GROUND+6-(t>1.7?34*abs(sin(t*5)):0)} size={178} r={t>1.7?-6:0}/>
    front.push(<At key="c" x={mix(HOUSE+DOORWAY+10,cakeAir.x,u)} y={mix(300,cakeAir.y,u)-50*a(1.5,1.5)} r={-360*u+14*sin(t*4)} s={1+.25*u}><Art name="🎂" x={0} y={0} size={86}/></At>,<Gust key="g" t={t} k={e(.2,.5)}/>)
    houseR=1.2*sin(t*13)*e(.3,.5)
  }
  if(p==='save'){
    const step=10*abs(sin(t*4.6))
    cake=false;bpose=''
    const got=c==='接', d1=c==='丟'
    const windK=got?1-e(3.4,.8):1
    let dx=HOME-12,dy=GROUND-222-step,dr=-8+12*sin(t*5.5)*(1-e(got?2:1.5,.4)),cx=cakeAir.x,cy=cakeAir.y,cr=14*sin(t*4)
    pose='lift';hr=-6+3*sin(t*7);hy=GROUND-step
    let bp='reach',jump=34*abs(sin(t*5))
    if(got){
      // 看準蛋糕落下來的地方跑過去，用門當盤子接
      const go=e(2.1,1.25),fall=k(3.1,.95)
      hx=mix(HOME,HOME+104,go);hy=GROUND-9*abs(sin(t*14))*span(2.1,3.35,.15)+15*a(4.05,.4)
      hh=1+breathe-.11*a(4.05,.4);hr=0
      dx=hx;dy=hy-222+10*a(4.05,.4);dr=mix(dr,0,go)+(t>4.05?9*sin((t-4.05)*3.4)*e(4.3,.6):0)
      cx=mix(cakeAir.x,dx,e(2.6,1.2));cy=t<3.1?mix(cakeAir.y,58,e(2.3,.8)):mix(58,dy-DW*0-88,fall*fall)
      if(t>=4.05){cy=dy-88-16*abs(sin((t-4.05)*5))*(1-e(4.05,1.3))}
      cr=mix(cr,0,e(2.9,.9))
      if(t>=4.4){const s=sin((t-4.05)*3.4)*e(4.3,.6);hx-=30*s;hr=-7*s;dx=hx-6*s;cx=dx+(cx-dx)+34*s;cy+=5*abs(s);cr=dr}
      bp=t<4.1?'reach':'happy';jump=t<4.1?20*abs(sin(t*5)):40*abs(sin(t*6))
      front.push(<Pop key="p" x={dx} y={dy-60} k={k(4.05,.65)}/>)
    }
    if(d1){
      const out=e(2.3,1.1), backK=k(3.6,1.15), hurt=t>=4.75, home=e(6.3,1)
      pose=t<1.7?'lift':t<2.3?'lift':t<4.75?(t<3.2?'throw':'smug'):t<6.9?'dizzy':'lift'
      const gone=t>=2.3&&t<4.75
      if(gone){dx=t<3.5?mix(HOME,1000,out):mix(1000,HOME+10,backK);dy=t<3.5?mix(GROUND-222,60,out):mix(70,GROUND-196,backK*backK);dr=t*760}
      if(hurt){dx=mix(mix(HOME+10,HOME-116,e(4.75,.6)),HOME-12,home);dy=mix(mix(GROUND-196,GROUND-28,e(4.75,.6))-70*a(4.75,.6),GROUND-222,home);dr=mix(-20+200*e(4.75,.6),180,home)*(1-home)-8*home}
      hx=HOME;hr=t>1.6&&t<2.3?-14*e(1.7,.5):gone&&t<3.2?12:hurt&&t<6.9?8*sin(t*6):0
      if(hurt)hh=1+breathe-.2*a(4.75,.4)
      bp=t<3.4?'surprised':hurt&&t<6.6?'giggle':'reach';jump=hurt&&t<6.6?5*abs(sin(t*9)):jump
      front.push(<Pop key="p" x={HOME+6} y={196} k={k(4.75,.65)}/>)
    }
    rabbit=<Actor who="bunny" pose={bp} x={HOUSE+DOORWAY+(got?mix(48,120,e(2.1,.9)):48)-10*sin(t*4)} y={GROUND+6-jump} size={178}/>
    front.push(<Held key="d" x={dx} y={dy} r={dr}/>,<At key="c" x={cx} y={cy} r={cr} s={1.25}><Art name="🎂" x={0} y={0} size={86}/></At>)
    if(windK>.02)front.push(<Gust key="g" t={t} k={windK*.8}/>)
  }
  if(p==='table'){
    cake=false;bpose=''
    const bite=Math.floor(Math.max(0,t-1.2)), chew=abs(sin(t*9))
    hx=204;pose=(t%1.4<.7)?'eat':'drool';hy=GROUND+4-8*chew;hh=1+.03*chew
    const x=404
    front.push(<g key="t">
      {sides.map(s=><g key={s}><rect x={x+s*56-19} y={300} width="38" height="80" rx="8" fill="#b87a49" stroke={ink} strokeWidth="6"/><ellipse cx={x+s*56} cy="300" rx="19" ry="7" fill="#ecc38f" stroke={ink} strokeWidth="5"/></g>)}
      <g transform={`translate(${x} ${296+4*a(.3,.5)}) scale(1.42 .52)`}><g transform={`rotate(90) translate(0 ${DH/2})`}><Door t={0}/></g></g>
      <At x={x} y={262} s={1+.05*a(1.6,.3)}><Bitten spots={CAKE_BITES} n={bite*2}><Art name="🎂" x={0} y={-52} size={156}/></Bitten></At>
      {seq(6).map(i=>{const u=(t*1.1+i/6)%1;return <circle key={i} cx={x+(i%2?1:-1)*(60+74*u)} cy={236-54*sin(u*3)+40*u} r={7*(1-u)} fill={i%3?'#fff3d6':'#ff9ac2'} stroke="#d58a66" strokeWidth="2"/>})}
    </g>)
    rabbit=<Actor who="bunny" pose={(t%1.6<.9)?'eat':'drool'} x={598} y={GROUND+4-10*abs(sin(t*8+1))} size={206}/>
  }
  if(p==='gone'){
    cake=false;bpose=''
    pose=t<3.6?'scared':t<4.5?'ponder':'know';hr=t<3.6?3*sin(t*26):4*sin(t*4);hx=HOME+(t<3.6?24*sin(t*1.8):24*sin(6.48)*(1-e(3.6,.5)));hy=GROUND-(t>4.5?22*abs(sin((t-4.5)*5)):0)
    rabbit=<Actor who="bunny" pose={t<4.5?'cold':'surprised'} r={2.5*sin(t*29)} x={HOUSE+DOORWAY+14+5*sin(t*31)} y={GROUND+4} size={172}/>
    front.push(<Gust key="g" t={t} k={span(.3,4.4,.5)*.8}/>)
    // 樹後面一雙一雙眼睛眨呀眨
    back.push(...seq(3).map(i=><At key={i} x={52+i*62} y={268-i*38+4*sin(t*2+i)} s={1.45*span(.6+i*.5,6.3,.3)} h={sin(t*2.3+i*2)>.93?.1:1}>{sides.map(s=><g key={s}><ellipse cx={s*10} rx="8" ry="10" fill="#fff49a"/><circle cx={s*10+3*sin(t)} r="4" fill={ink}/></g>)}</At>))
    front.push(<At key="b" x={hx+4} y={92-9*sin(t*5)} s={e(4.4,.4)}><circle r="44" fill="#fff6a055"/><Art name="💡" x={0} y={0} size={72}/></At>)
  }
  if(p==='newdoor'){
    cake=false;bpose=''
    const drop=k(2,.42), inPlace=t>=2.42
    const dy=-420*(1-drop*drop), squash=1-.12*a(2.42,.3)
    const put=(kid:ReactNode)=><g transform={`translate(0 ${dy}) scale(${2-squash} ${squash})`}>{kid}</g>
    houseSq=1-.03*a(2.42,.3)
    front.push(<Puff key="u" x={HOUSE+DOORWAY} y={GROUND} k={k(2.42,.7)}/>)
    pose=t<2.4?'know':'happy'
    if(c==='餅'){
      const bites=t<3.1?0:Math.min(14,1+Math.floor((t-3.1)/.22)), done=t>6.25, m=abs(sin(t*9.5))
      door=done?null:put(<Bitten spots={COOKIE_BITES} n={bites}><Door kind="餅"/></Bitten>)
      const bx2=mix(HOUSE+122,HOUSE+4,e(2.3,.7))
      rabbit=<Actor who="bunny" pose={t<3.1?'drool':done?'full':m>.5?'eat':'laugh'} x={bx2} y={GROUND+6-(done?0:t<3.1?20*abs(sin(t*4.6)):11*m)} size={done?218+8*sin(t*5):200} r={t>3.1&&!done?-9*m:0}/>
      pose=t<3.4?'happy':t<6.3?'surprised':'cry';hr=3*sin(t*5);hx=HOME-20*e(3.4,.5)
      if(inPlace&&!done)front.push(...seq(7).map(i=>{const u=(t*1.4+i/7)%1;return <circle key={'c'+i} cx={HOUSE+DOORWAY+(i-3)*19*(1+u)} cy={250-40*sin(u*3)+130*u*u} r={8*(1-u*.6)} fill="#e9a94f" stroke="#8a4b22" strokeWidth="3" opacity={t>3.1?1:0}/>}))
    }
    if(c==='花'){
      // 門是一朵一朵花排起來的；噴嚏一來，花全部飛出去
      const blow=k(4.55,2.6), itch=span(2.9,4.55,.25)
      const flowers=seq(24).map(i=>{
        const x0=-34+(i%4)*23, y0=-DH+18+Math.floor(i/4)*27, ang=i*2.4, far=blow*(330+i*37%260)
        const x=x0+far*cos(ang)*.95, y=y0+far*sin(ang)*.62-60*sin(blow*3)+680*blow*blow*blow
        return <Art key={i} name={['🌸','🌼','🌺'][i%3]} x={x} y={y} size={46+6*sin(t*4+i)} r={ang*50+blow*400}/>
      })
      door=blow>0?null:put(<g>{flowers}</g>)
      if(blow>0&&blow<1)front.push(<g key="f" transform={`translate(${HOUSE+DOORWAY} ${GROUND})`}>{flowers}</g>)
      hx=mix(HOME,HOME+64,e(2.4,.6))-96*e(4.55,.4)+32*e(5.4,.8)
      pose=t<2.7?'happy':t<4.2?'sneak':t<4.55?'blow':t<5.2?'sneeze':'giggle'
      hr=itch*(-12*a(3,.5)-15*a(3.6,.5)-22*e(4.1,.35))+16*a(4.55,.5);hh=1+breathe+.09*e(4.1,.35)*(t<4.55?1:0)
      front.push(<Puff key="s" x={hx+90} y={262} k={k(4.55,.6)}/>)
      rabbit=<g><Actor who="bunny" pose={t<4.5?'happy':t<5.7?'surprised':'laugh'} x={HOUSE+92} y={GROUND+6-(t>5.7?18*abs(sin(t*7)):8*abs(sin(t*4)))} size={190}/>
        {t>5.3&&<Art name="🌼" x={HOUSE+68} y={GROUND-172-(t>5.7?18*abs(sin(t*7)):0)} size={62*e(5.3,.3)} r={t*40}/>}</g>
    }
    if(c==='冰'){
      const stuck=t>=3.25, pull=stuck?a(3.9,.95)+a(4.95,.95)+a(6,.95)+a(7.05,.95):0
      door=put(<Door kind="冰" t={t}/>)
      // 臉貼在冰上：腳往後退，臉留在原地，中間拉得長長的
      const nose=HOUSE+DOORWAY-DW/2+16
      hx=t<3.25?mix(HOME,nose-66,e(2.6,.6)):nose-66-46*pull
      pose=t<2.6?'know':t<3.25?'sneak':'cold'
      hr=stuck?10+6*pull+1.5*sin(t*40)*pull:8*e(2.6,.6);hw=1+.16*pull;hh=1+breathe-.07*pull
      houseR=-2.2*pull;houseX=HOUSE-8*pull
      if(stuck)front.push(<g key="n">
        <path d={`M${nose+4} 264Q${(nose+hx+34)/2} ${272+4*pull} ${hx+24+12*pull} 268V288Q${(nose+hx+34)/2} ${282-4*pull} ${nose+4} 292Z`} fill="#ff9d80" stroke={ink} strokeWidth="5" strokeLinejoin="round"/>
        <ellipse cx={nose+7} cy="278" rx="10" ry="17" fill="#ff7f6b" stroke={ink} strokeWidth="5"/></g>,
        <Sweat key="w" x={hx-20} y={150} t={t}/>)
      const tug=HOME-92-40*pull
      rabbit=<Actor who="bunny" pose={t<2.9?'surprised':t<3.85?'dash':pull>.35?'pull':'tired'} x={mix(HOUSE+110,tug,e(2.9,.95))} y={GROUND+6-(t<2.9?14*abs(sin(t*4.6)):t<3.85?16*abs(sin(t*13)):0)} size={186} right={t>=3.85} r={t>3.85?-8*pull:0}/>
    }
  }
  if(c&&p!=='save'){const k0=abs(sin(t*4.6))*(1-e(1.3,.4));hy-=16*k0;hh+=.03*k0}
  const showBunny=bpose&&<Actor who="bunny" pose={bpose} x={bx-14} y={by-22} size={150} r={br}/>
  const rabbitFirst=p==='newdoor'&&c==='冰'
  return <g transform={`rotate(${tilt} 400 260) translate(400 260) scale(${1+.022*tilt}) translate(-400 -260)`}>
    <World night={night} water={false} t={t}/>
    <Yard off={yard}/>
    {back}
    <Shadow x={houseX} rx={184} y={GROUND+3}/>
    <House x={houseX} y={houseY} r={houseR} sq={houseSq} door={door} window={showBunny} cake={cake} night={night}/>
    {rabbitFirst&&rabbit}
    <Shadow x={hx} rx={70*(1-Math.min(.5,(GROUND-hy)/160))}/>
    {!rabbitFirst&&rabbit}
    <Actor who="hercules" pose={pose} x={hx} y={hy-26*pulse} r={hr+pulse*8} h={hh} w={hw} right={right}/>
    {front}
    {pulse>0&&<Pop x={hx} y={230} k={pulse}/>}
    {hits>0&&hits%3===0&&seq(6).map(i=><Art key={i} name="⭐" x={hx+150*pulse*cos(i*1.05)} y={230+130*pulse*sin(i*1.05)} size={52*pulse}/>)}
  </g>
}

/** 門上的大特寫：畫面上只有那張「拉」和他湊過來的臉，讓孩子自己讀 */
function CloseUp({t,pulse}:Shot){
  const {ease:e,arc:a}=timing(t)
  const near=e(.2,1.3), w=a(1.6,.9)+a(3,.9)+a(4.4,.9)
  return <>
    <rect width="800" height="450" fill="#ffefcd"/>
    {seq(5).map(i=><path key={i} d={`M0 ${40+i*92}H800`} stroke="#f3d9a6" strokeWidth="6"/>)}
    <At x={mix(500,474,near)} y={mix(452,600,near)} s={mix(1.9,3.35,near)}>
      <rect x={-DW/2-8} y={-DH-8} width={DW+16} height={DH+20} rx="14" fill="#5a3550"/>
      <Door t={t} wiggle={w*.5+pulse*.5}/>
    </At>
    <Actor who="hercules" pose={t<3?'peek':'ponder'} right x={mix(-140,136,e(.7,.9))} y={486+7*sin(t*3)} size={400} r={5*sin(t*1.7)+pulse*6}/>
    {seq(3).map(i=><text key={i} x={210+i*44} y={104-i*20+8*sin(t*4+i)} fontSize={54+i*8} fontWeight="900" fill="#ff8a3d" stroke="#fff" strokeWidth="9" paintOrder="stroke" opacity={e(2.5+i*.4,.3)}>?</text>)}
  </>
}

const PullDoor=(shot:Shot)=>shot.page==='read'?<CloseUp {...shot}/>:<Outside {...shot}/>

export const reels:Reel[]=[{
  id:'pulldoor',Scene:PullDoor,hero:'大力神',thirdTap:rumble,quickReturn:true,
  spots:{頭:[300,190],腳:[345,350],推:[478,280],拉:[478,280],丟:[300,160],接:[404,160],餅:[478,290],花:[478,290],冰:[478,290]},
  pieces:{拉:[[3,4,5,6,7]],丟:[[1,2,3,4,5]]},
}]
