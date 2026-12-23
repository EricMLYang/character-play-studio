import {useId,type ReactNode} from 'react'
import {Art,At,Pop,ink,sin,cos,abs,seq,sides,timing,type Shot,type Reel} from './ReelKit'
import {Actor,Bitten,Puff,Shadow,Sweat} from './PullDoor'
import {Daylight} from './FrostLion'
import {rumble} from '../../lib/sfx'

// 《天下來了》：天是一大塊布，由誰撐著、撐多高（sx、H）決定它的形狀；太陽、月亮縫在布上。
// 大力神舉著天的樣子用 lift 姿勢圖，眼睛、鼻子、嘴巴另外畫在臉上，才能跟著鼻子上的東西轉。
const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const GROUND=400, SIZE=300
/** 舉直時手掌的高度；身體壓到 h 時，天就在 GROUND-REACH*h */
const REACH=250, HELD=GROUND-REACH
const NOSE:[number,number]=[-21,-136]
const LEAF='M0 -50Q46 -34 40 8Q34 44 0 58Q-36 42 -40 6Q-44 -34 0 -50Z'

function Sky({sx=400,H,sag=78,slope=0,t,sun=true,sunR=0,yawn=0,stars=true,flowers=0}:{
  sx?:number;H:number;sag?:number;slope?:number;t:number;sun?:boolean;sunR?:number;yawn?:number;stars?:boolean;flowers?:number}){
  const id=useId()
  const hem=(x:number)=>H+sag*(1-Math.exp(-(((x-sx)/215)**2)))+slope*(x-sx)+5*sin(x/38+t*2.4)
  const xs=seq(93).map(i=>-60+i*10)
  const line=(d:number)=>xs.map(x=>`${x} ${hem(x)-d}`).join('L')
  const slide=slope*520
  return <g>
    <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={H-260} x2="0" y2={H+90}>
      <stop offset="0" stopColor="#2f7fd6"/><stop offset="1" stopColor="#8fdcff"/></linearGradient></defs>
    <path d={`M-60 -700L${line(0)}L860 -700Z`} fill={`url(#${id})`} stroke="#1f5fa8" strokeWidth="7" strokeLinejoin="round"/>
    <path d={`M${line(15)}`} fill="none" stroke="#fff" strokeWidth="5" strokeDasharray="17 13" strokeLinecap="round"/>
    {[[262,64,.8],[545,58,.95],[404,104,.6]].map(([x,d,s],i)=><g key={i} transform={`translate(${x+slide*.4+8*sin(t+i)} ${hem(x)-d-22}) scale(${s})`} fill="#fff" opacity=".94">
      <circle cx="-26" r="20"/><circle r="29" cy="-9"/><circle cx="29" r="21"/><rect x="-46" width="96" height="21" rx="10"/></g>)}
    {sun&&<><Daylight x={128+slide} y={hem(128+slide)-94} s={.6} t={t} open={yawn} />
      <Moon x={676+slide} y={hem(676+slide)-88} r={sunR+6*sin(t*2)}/></>}
    {stars&&[[588,150],[742,146],[620,40]].map(([x,d],i)=><Star key={i} x={x+slide} y={hem(x)-d} size={34+6*sin(t*4+i*2)} r={12*sin(t*2+i)}/>)}
    {flowers>0&&seq(20).map(i=>{const x=20+i*40,u=Math.max(0,Math.min(1,flowers*20-i));return u>0&&<Art key={i} name={['🌸','🌺','🌼'][i%3]} x={x} y={hem(x)-24-(i*47%112)} size={(56+i*13%22)*u*(1+.08*sin(t*4+i))} r={t*18+i*40}/>})}
  </g>
}
function Star({x,y,size=50,r=0,face=false}:{x:number;y:number;size?:number;r?:number;face?:boolean}){
  return <At x={x} y={y} r={r} s={size/100}>
    <path d="M0 -50L15 -19L49 -14L24 10L31 45L0 28L-31 45L-24 10L-49 -14L-15 -19Z" fill="#ffe04a" stroke="#e08a1e" strokeWidth="8" strokeLinejoin="round"/>
    {face&&<>{sides.map(d=><circle key={d} cx={d*11} cy="-2" r="5" fill={ink}/>)}<path d="M-7 9Q0 17 7 9" stroke={ink} strokeWidth="4" fill="none" strokeLinecap="round"/></>}
  </At>
}
function Bird({x,y,r=0,flap=0,squat=0}:{x:number;y:number;r?:number;flap?:number;squat?:number}){
  return <At x={x} y={y} r={r} s={.62}><g stroke={ink} strokeWidth="5" strokeLinejoin="round">
    <path d="M-9 26V42M11 26V42" stroke="#e8862c" strokeWidth="6" strokeLinecap="round"/>
    <path d="M30 6L62 -12L56 16Z" fill="#2f8fe0"/>
    <ellipse cy={squat*5} rx={38+squat*5} ry={34-squat*5} fill="#5db9ff"/><ellipse cx="-10" cy="12" rx="20" ry="17" fill="#fff" stroke="none"/>
    <path d="M-36 -6L-60 3L-35 12Z" fill="#ffb02e"/>
    <circle cx="-19" cy="-9" r="6" fill={ink} stroke="none"/><circle cx="-21" cy="-11" r="2" fill="#fff" stroke="none"/>
    <g transform={`rotate(${-50*flap} 6 0)`}><path d="M2 -4Q36 -18 40 8Q22 22 2 10Z" fill="#2f8fe0"/></g>
    <path d="M-6 -33q-4 -14 6 -18M4 -34q2 -12 13 -13" fill="none" strokeLinecap="round"/></g></At>
}
const Egg=({x,y,r=0,s=1}:{x:number;y:number;r?:number;s?:number})=><At x={x} y={y} r={r} s={s}><path d="M0 -29C17 -29 24 -4 24 7A24 22 0 0 1 -24 7C-24 -4 -17 -29 0 -29Z" fill="#fffdf4" stroke={ink} strokeWidth="4"/><circle cx="-8" cy="-6" r="4" fill="#9ed6ff"/><circle cx="9" cy="4" r="5" fill="#9ed6ff"/><circle cx="-6" cy="13" r="4" fill="#9ed6ff"/></At>
function Moon({x,y,r=0,s=1}:{x:number;y:number;r?:number;s?:number}){
  return <At x={x} y={y} r={r} s={s}>
    <path d="M18 -46A48 48 0 1 0 38 34A40 40 0 1 1 18 -46Z" fill="#fff0a0" stroke="#d9a53a" strokeWidth="5" strokeLinejoin="round"/>
    <path d="M-30 -2q7 8 14 0" stroke={ink} strokeWidth="5" fill="none" strokeLinecap="round"/><circle cx="-16" cy="16" r="5" fill="#ff9d80"/>
  </At>
}
/** 天的外面：什麼都沒有，只有淡淡的紙 */
function Land({t}:{t:number}){
  return <>
    <rect x="-100" y="-100" width="1000" height="700" fill="#fff4dc"/>
    {seq(28).map(i=><circle key={i} cx={(i*137)%820} cy={(i*83)%330} r={4+i%3*2} fill="#f2dfb4"/>)}
    <path d="M-60 338Q90 224 262 322Q420 214 580 318Q720 232 880 330V520H-60Z" fill="#8fd08a"/>
    <path d="M-60 356Q210 318 420 346T880 340V560H-60Z" fill="#a9df6d"/>
    {seq(9).map(i=><g key={i} transform={`translate(${40+i*92} ${424-(i%3)*12}) rotate(${7*sin(t*2+i)})`}><path d="M0 0V-20" stroke="#4fa84a" strokeWidth="5"/><circle cy="-24" r="8" fill={i%2?'#ff9ac2':'#ffd44c'}/></g>)}
  </>
}
type Face={look?:[number,number];nose?:number;red?:number;mouth?:'grin'|'wobble'|'ah'|'blow'|'tongue';open?:number;shut?:boolean}
/** 舉著天的大力神：h 是被壓扁的程度；children 畫在鼻子上（鼻子的座標是 0,0） */
function Atlas({x,h=1,r=0,look=[0,0],nose=1,red=0,mouth='grin',open=0,shut=false,children}:{x:number;h?:number;r?:number;children?:ReactNode}&Face){
  const k=SIZE/500, [lx,ly]=look
  return <g transform={`translate(${x} ${GROUND}) rotate(${r}) scale(${1+.35*(1-h)} ${h})`}>
    <image href="/hero/hercules/lift.png" x={-SIZE/2} y={-.953*SIZE} width={SIZE} height={SIZE}/>
    <g transform={`scale(${k}) translate(-250 -476.5)`} strokeLinecap="round" strokeLinejoin="round">
      {mouth!=='grin'&&<><path d="M190 266Q190 254 222 256Q256 254 256 270Q254 300 226 302Q196 300 190 266Z" fill="#fdba75"/>
        {mouth==='wobble'&&<path d="M197 280q7 -9 14 0t14 0t14 0t12 -2" fill="none" stroke="#3c1305" strokeWidth="5"/>}
        {mouth==='blow'&&<circle cx="216" cy="281" r="9" fill="#8a2f2f" stroke="#3c1305" strokeWidth="5"/>}
        {(mouth==='ah'||mouth==='tongue')&&<g transform="translate(223 280)"><ellipse rx={15+9*open} ry={7+15*open} fill="#8a2f2f" stroke="#3c1305" strokeWidth="5"/>
          <ellipse cy={5+9*open} rx={9+6*open} ry={4+6*open} fill="#ff7f86"/>{mouth==='tongue'&&<path d="M-9 8Q-14 38 2 38Q14 36 10 8Z" fill="#ff7f86" stroke="#3c1305" strokeWidth="4"/>}</g>}</>}
      {[[197,235],[248,238]].map(([ex,ey],i)=><g key={i}>
        <ellipse cx={ex} cy={ey} rx={i?20:17} ry="25" fill={shut?'#fdba75':'#fff'} stroke={shut?'none':'#3c1305'} strokeWidth="4"/>
        {shut?<path d={`M${ex-15} ${ey-4}Q${ex} ${ey+12} ${ex+15} ${ey-4}`} fill="none" stroke="#3c1305" strokeWidth="6"/>
          :<><circle cx={ex+8*lx+(i?-1:1)*4*abs(ly)*(ly>0?1:0)} cy={ey+11*ly} r="12" fill="#3c1305"/><circle cx={ex+8*lx+4} cy={ey+11*ly-5} r="4" fill="#fff"/></>}
      </g>)}
      <g transform="translate(215 250)">
        <ellipse cy="2" rx={9*nose+3} ry={7*nose+3} fill={red>0?`rgb(${mix(248,255,red)},${mix(170,62,red)},${mix(106,52,red)})`:'#f8a566'} stroke="#8a4b22" strokeWidth="4"/>
        <ellipse cx={-3*nose} cy={-2*nose} rx={2.6*nose} ry={1.8*nose} fill="#fff" opacity=".75"/>
      </g>
    </g>
    <g transform={`translate(${NOSE[0]} ${NOSE[1]})`}>{children}</g>
  </g>
}
function Leaf({x=0,y=0,r=0,s=1}:{x?:number;y?:number;r?:number;s?:number}){
  return <At x={x} y={y} r={r} s={s}><path d={LEAF} fill="#5cc25f" stroke="#2c7a43" strokeWidth="6" strokeLinejoin="round"/><path d="M0 -42V50M0 -14L22 -26M0 8L24 -2M0 -4L-22 -16M0 18L-24 8" stroke="#2c7a43" strokeWidth="4" fill="none" strokeLinecap="round"/></At>
}
/** 會推天的山：從地上長出來，臉上用力 */
function Peak({x,h,t,push=0}:{x:number;h:number;t:number;push?:number}){
  return <g transform={`translate(${x} ${GROUND+12}) scale(${1+.1*push*sin(t*22)*.2} ${h})`} strokeLinejoin="round">
    <path d="M-190 0L-128 -120L-96 -132L-46 -276Q0 -330 44 -280L98 -140L134 -118L190 0Z" fill="#7f9a86" stroke={ink} strokeWidth="7"/>
    <path d="M-46 -276Q0 -330 44 -280L62 -232L34 -250L12 -222L-12 -250L-36 -222L-62 -230Z" fill="#fff" stroke={ink} strokeWidth="6"/>
    {sides.map(s=><g key={s}><ellipse cx={s*34} cy="-158" rx="13" ry={push>.5?5:17} fill={ink}/><path d={`M${s*52} ${push>.5?-176:-196}L${s*20} ${push>.5?-184:-192}`} stroke={ink} strokeWidth="8" strokeLinecap="round"/><ellipse cx={s*62} cy="-126" rx="15" ry="9" fill="#ff9d80"/></g>)}
    <path d={push>.5?'M-20 -112q10 -9 20 0t20 0':'M-26 -122Q0 -84 26 -122Z'} fill={push>.5?'none':'#8a2f2f'} stroke={ink} strokeWidth="7" strokeLinecap="round"/>
  </g>
}
const Tree=({x,h=1,w=1}:{x:number;h?:number;w?:number})=><g transform={`translate(${x} 392) scale(${w} ${h})`}><Art name="🌳" x={0} y={-90} size={190}/></g>

function SkyFall({page:p,c,t,hits,pulse}:Shot){
  const {ease:e,arc:a,k,span}=timing(t)
  let sx=400,H=HELD,sag=78,slope=0,skyFront=false,sky=true,sun=true,stars=true,yawn=0,flowers=0
  let hx=400,h=1+.012*sin(t*5),r=0,atlas=true,z=1,cx=400,cy=225,dim=0,shake=0
  let face:Face={look:[.5*sin(t*1.3),-.7]}, onNose:ReactNode=null, tree=1
  let bx=632,by=GROUND+2,bpose='happy',bs=190,br=0,bright=false
  const front:ReactNode[]=[],back:ReactNode[]=[]
  let hero:ReactNode=null
  /** 選字頁的頭一秒半：字卡在飛，身體先動著 */
  const warm=c?1-e(1.4,.4):0
  const tired=.045*abs(sin(t*4.6))*warm
  h-=tired

  if(p==='fall'){
    const fall=e(.3,2.4)
    atlas=false;sag=0;skyFront=true
    H=mix(78,250,fall)-26*a(2.7,.7)+7*sin(t*30)*span(.3,2.7,.2);shake=5*span(.3,3,.2)
    tree=Math.min(1,(392-H)/186)
    bpose=t<1.1?'point':t<2.5?'surprised':'duck';bx=470;bs=210;by=GROUND+2-(t<2.4?16*abs(sin(t*7)):0);br=t>2.5?3*sin(t*24):0
    const run=e(3.1,1.4)
    hero=<Actor who="hercules" pose={t<4.5?'dash':'surprised'} right x={mix(-140,250,run)} y={GROUND-12*abs(sin(t*14))*(1-k(4.4,.1))} size={250} h={.64+.03*sin(t*9)} w={1.08}/>
    front.push(<Puff key="p" x={640} y={300} k={k(2.65,.7)}/>)
  }
  if(p==='hold'){
    const up=e(.9,1.7),over=.07*a(2.3,.6)
    h=mix(.6,1,up)+over+.014*sin(t*34)*span(.4,2.6,.2);sag=78*up;tree=Math.min(1,(392-(GROUND-REACH*h+30))/186)
    face={look:[.3*sin(t*2),-1],mouth:t<2.6?'wobble':'grin'}
    bpose=t<1.6?'duck':t<2.6?'surprised':'happy';by-=t>2.6?34*abs(sin((t-2.6)*5)):0
    front.push(<Pop key="p" x={400} y={HELD+4} k={k(2.45,.7)}/>);if(t<3.2)front.push(<Sweat key="w" x={400} y={196} t={t}/>)
  }
  if(p==='hold'&&t>2.8){r=3*sin((t-2.8)*3);h+=.03*abs(sin((t-2.8)*5))}
  if(p==='stay'){
    // 腳一跨出去，天就往那邊倒，趕快跑回來；換一邊再試
    const s=sin((t-.7)*2.28)*span(.7,6.15,.35)
    hx=sx=400+96*s;slope=.19*s;r=-7*s;h=1-.05*abs(sin(t*9))*abs(s)
    face={look:[s,-.5],mouth:abs(s)>.5?'ah':'wobble',open:.6}
    bpose=abs(s)>.55?'flee':'surprised';bx=632-70*s;by-=18*abs(sin(t*9))*abs(s);bright=s>0
    if(abs(s)>.4)front.push(<Sweat key="w" x={hx} y={196} t={t}/>)
  }
  const zoom=(big:number,on:number,off=0)=>{const u=e(on,.9)-(off?e(off,.8):0);z=mix(1,big,u);cx=mix(400,hx-4,u);cy=mix(225,248,u)}
  if(p==='nose'){
    zoom(1.95,.25,7.05)
    const inn=k(2.05,.85), hop=t>2.9?abs(sin((t-2.9)*5.1)):0, land=t>2.9?1-hop:0
    if(c==='蟲'){
      const blow=span(4.7,5.4,.2), side=t>2.9?20*sin((t-2.9)*2.55):0
      const y=t<2.05?999:t<2.9?mix(-150,-15,inn)-40*a(2.05,.85):-15-30*hop-22*blow
      if(t>2.05)onNose=<At x={mix(170,0,inn)+side} y={y} r={14*sin(t*8)}><Art name="prop:caterpillar" x={0} y={0} size={50}/></At>
      face={look:t<2.2?[.4*sin(t*2),-.6]:[side/30-.1,.75-.5*hop],nose:1.2-.3*land*(t>2.9?1:0),red:e(3,3)*.6,mouth:blow>.3?'blow':t>3?'wobble':'grin'}
      r=2.5*sin(t*13)*span(3,7,.4)
      if(blow>.05)front.push(<g key="b" opacity={blow}>{seq(3).map(i=><path key={i} d={`M${hx-30-((t*160+i*16)%46)} ${284-i*9}q-9 -7 -18 0`} stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round"/>)}</g>)
    }else{
      const lay=t>=4.4, away=e(4.4,.8), wig=span(3.1,4.4,.2)
      if(t>2.05)onNose=<>
        {lay&&<Egg x={6*sin(t*3)} y={-22-22*a(4.4,.5)} r={13*sin(t*3)} s={.74*e(4.35,.2)}/>}
        <Bird x={mix(170,0,inn)+72*away+3*sin(t*30)*wig} y={mix(-150,-30,inn)-40*a(2.05,.85)-(t>2.9&&t<4.4?8*hop:0)-22*away-46*a(4.4,.8)-(t>5.2?14*abs(sin(t*6)):0)} r={6*sin(t*(lay?5:16))} flap={t<2.9||lay?.5+.5*sin(t*24):0} squat={wig}/></>
      face={look:t<2.2?[.4*sin(t*2),-.6]:lay?[.16*sin(t*3),.8]:[0,.7],nose:1.2,red:e(3,3)*.6,mouth:lay?'ah':t>3?'wobble':'grin',open:lay?.5+.3*sin(t*6):0}
      r=1.8*sin(t*11)*span(3,7,.4)
      if(t>4.4&&t<5.1)front.push(<Pop key="p" x={hx+NOSE[0]} y={GROUND+NOSE[1]-20} k={k(4.4,.6)*.6}/>)
    }
    bpose=t>3?'giggle':'surprised'
  }
  if(p==='red'){
    zoom(1.8,.1,5.5)
    const breath=a(1.5,.9)+a(2.6,.9)+a(3.7,1.2), big=e(.4,4.6)
    face={look:[.1,.8-1.6*breath],nose:1.2+1.5*big+.28*sin(t*9)*big,red:.5+.5*big,mouth:breath>.12?'ah':'wobble',open:breath}
    r=5*breath;h=1+.05*breath+.008*sin(t*30)*big
    front.push(<g key="i" opacity={Math.min(1,breath*1.5)}>{seq(6).map(i=>{const u=(t*1.6+i/6)%1,ang=i*1.05+2.2;return <circle key={i} cx={hx-16+84*(1-u)*cos(ang)} cy={282+60*(1-u)*sin(ang)} r={5*u} fill="#fff" stroke="#8ac5e8" strokeWidth="2"/>})}</g>)
    bpose='scared'
  }
  const hot={nose:2.7+.25*sin(t*9),red:1}
  if(p==='dont'){
    const big=span(1.8,3,.3)+span(4.2,5.6,.3)
    h=1-.05*abs(sin(t*6))+.05*big;r=4*sin(t*7)*(1-big)+6*big
    face={...hot,look:[.8,.1],mouth:big>.3?'ah':'wobble',open:big*.8}
    H+=5*sin(t*31)*(.4+big);slope=.02*sin(t*9)
    bs=214;bx=600-46*abs(sin(t*1.6));by-=44*abs(sin(t*5.4));bpose=t%1.6<.8?'wait':'surprised';br=6*sin(t*5.4)
    front.push(<Sweat key="w" x={bx} y={190} t={t}/>)
  }
  if(p==='wrap'){
    face={...hot,look:[.2,.7],mouth:'wobble'}
    if(c==='手'){
      // 手一放，天整塊蓋下來：只看得見腳和布底下兩個拱來拱去的包
      const drop=k(2.5,.65),up=e(5.5,1.3),down=t>=2.3&&t<5.5
      if(down){
        atlas=false
        hero=<Actor who="hercules" pose={t<2.75?'think':'surprised'} right x={hx} size={270} h={t<2.75?1:.62}/>
        H=mix(HELD,366,drop*drop)-16*a(3.15,.45);sag=78*(1-drop);skyFront=t>2.6
      }else if(t>=5.5){h=mix(.16,1,up)+.05*a(6.7,.5);sag=78*up;skyFront=up<.6;H=GROUND-REACH*h}
      const lump=span(3.1,5.75,.25)
      if(lump>0)front.push(...[[hx+46*sin(t*2.6),104,1],[bx-60+52*sin(t*3.3+1),82,2]].map(([x,w,i])=><g key={'l'+i} opacity={lump} transform={`translate(${x} ${H-6}) rotate(${5*sin(t*5+i)})`}>
        <path d={`M${-w} 0Q${-w*.86} ${-w*1.5} 0 ${-w*1.55}Q${w*.86} ${-w*1.5} ${w} 0`} fill="#a9e6ff" stroke="#1f5fa8" strokeWidth="6" strokeLinecap="round"/>
        {i===2&&sides.map(s=><path key={s} d={`M${s*24-12} ${-w*1.42}q${s*4+12} -70 26 2`} fill="#a9e6ff" stroke="#1f5fa8" strokeWidth="6" strokeLinejoin="round"/>)}
        <text textAnchor="middle" y={-w*.5} fontSize={w*.8} fontWeight="900" fill="#fff" stroke="#1f5fa8" strokeWidth="6" paintOrder="stroke">?</text></g>))
      bpose=t<2.4?'surprised':t<6?'duck':'dizzy';by-=t<2.4?14*abs(sin(t*5)):0;tree=Math.max(.12,Math.min(1,(392-H-20)/186))
      front.push(<Puff key="u" x={400} y={384} k={k(3.1,.7)} n={13}/>)
    }else{
      zoom(1.5,3.1,7.1)
      const leap=e(2.1,1.05),home=e(3.6,.9),on=t>=3.15
      bx=mix(mix(632,486,leap),632,home);by=GROUND+2-(on?0:130*sin(leap*3.14))-(t>4.6?30*abs(sin(t*5)):t<2?14*abs(sin(t*5)):0);bpose=t<2.1?'know':!on?'leap':t<4.4?'walk':'happy';bs=196
      const puff=t>4.4?.5+.5*sin(t*4.6-2):0
      if(!on)front.push(<Leaf key="f" x={mix(bx-52,hx+NOSE[0],k(2.7,.45))} y={mix(by-110,GROUND+NOSE[1],k(2.7,.45))} r={-30+20*sin(t*6)} s={.8}/>)
      else onNose=<At x={1} y={16} s={.74+.22*puff+.2*a(3.15,.5)} r={6*sin(t*9)*puff}><Leaf s={.72} r={78}/><path d="M-40 -9Q0 -22 40 -9M-40 13Q0 24 40 13" stroke="#ff6b6b" strokeWidth="6" fill="none"/><path d="M40 0q18 -18 22 -2t-22 2q18 18 22 6t-22 -6" fill="#ff6b6b" stroke="#a83a4c" strokeWidth="3"/></At>
      face={nose:on?1:hot.nose,red:1,look:on?[.5*sin(t*3),-.5]:[.9,.1],mouth:on?(puff>.6?'ah':'grin'):'wobble',open:puff*.6}
      front.push(<Pop key="p" x={hx+NOSE[0]} y={GROUND+NOSE[1]} k={k(3.15,.6)}/>)
    }
  }
  if(p==='achoo'){
    const inh=a(.3,.75)+e(1.05,.45)*(t<1.6?1:0),boom=k(1.6,1.3)
    if(t<1.6){
      face={nose:1,red:1,look:[0,-1],mouth:'ah',open:inh};r=9*inh;h=1+.08*inh
      onNose=<Leaf x={1} y={16} s={.54+.12*inh} r={78}/>
    }else{
      atlas=false;const back1=e(1.6,.5)-e(4,1)
      hero=<><Shadow x={hx+80*back1} rx={78} y={GROUND+3}/><Actor who="hercules" pose={t<3?'sneeze':t<4.4?'surprised':'scared'} x={hx+80*back1} y={GROUND-26*a(1.6,.5)-(t>3?26*abs(sin((t-3)*4.6)):0)} size={280} r={12*a(1.6,.8)+(t>3?6*sin((t-3)*3):0)}/></>
      H=mix(HELD,-460,boom*(2-boom));slope=.5*sin(boom*8)*(1-boom);sag=78+90*boom
      front.push(<Leaf key="f" x={hx-40-560*k(1.6,.8)} y={262-120*k(1.6,.8)} r={900*k(1.6,.8)} s={.8}/>,<Puff key="1" x={hx-120} y={300} k={k(1.6,.8)} n={11}/>)
      front.push(<g key="l" opacity={span(1.6,2.7,.12)}>{seq(9).map(i=><path key={i} d={`M${hx-60-40*i%70} ${284+i*4-18}L${hx-300-i*24} ${120+i*42}`} stroke="#fff" strokeWidth="9" strokeLinecap="round" strokeDasharray="60 40" strokeDashoffset={-t*700}/>)}</g>)
    }
    shake=11*span(1.6,2.6,.15)
    bx=632+70*(e(1.6,.4)-e(3.4,.8));br=22*span(1.65,3.2,.3)*sin(t*16);bpose=t<1.6?'scared':t<3.3?'flee':'surprised';by-=26*span(1.7,3.2,.3)+(t>3.4?20*abs(sin((t-3.4)*5.5)):0)
    tree=1
  }
  const drop=(at:number)=>{const u=k(at,.7);return u<1?-540*(1-u*u):-54*abs(sin((t-at-.7)*5))*Math.exp(-(t-at-.7)*1.5)}
  const sunDown=(x:number,y0:number)=><Daylight key="sun" x={x} y={322+y0} s={.72} t={t} open={.3+.3*sin(t*5)} red mood="sad"/>
  if(p==='nosky'){
    sky=false;atlas=false
    front.push(sunDown(166+20*sin(t*1.7)*e(2,1),drop(.25)),<Moon key="m" x={676} y={346+drop(1.3)} r={-20+14*sin(t*2)} s={1.15}/>)
    front.push(...seq(3).map(i=><Star key={i} face x={262+i*122} y={416+drop(2.1+i*.5)} size={58} r={t<2.8+i*.5?t*200:12*sin(t*3+i)}/>))
    const heat=e(3.2,.6)
    hero=<><Shadow x={400} rx={78} y={GROUND+3}/><Actor who="hercules" pose={t<3.2?'surprised':'hot'} x={400} y={GROUND-(t<3?24*abs(sin(t*5)):0)} size={266} r={(t<3.2?0:4*sin(t*7))}/></>
    if(heat>.1)front.push(<Sweat key="w" x={400} y={150} t={t}/>,<Sweat key="v" x={572} y={210} t={t+.4}/>)
    bpose=t<3.2?'surprised':'hot';bx=560;by-=t<3.2?20*abs(sin(t*6)):0
  }
  if(p==='bring'){
    sun=false;stars=false;sag=0
    let sunUp=0
    const hang=26+7*sin(t*2.4)
    if(c==='推'){
      const shove=k(2.65,.9),fly=k(3.3,.9),ret=e(6.9,1),onTop=t>=4.2
      atlas=false;H=t<6?mix(hang,-260,shove*shove):mix(-260,hang,ret);bx=520
      const jump=a(2.1,1)
      hero=<><Shadow x={330} rx={78*(1-.4*jump)} y={GROUND+3}/><Actor who="hercules" pose={t<2.1?'reach':t<3.1?'jump':t<4.4?'surprised':'cry'} right x={330} y={GROUND-172*jump-14*abs(sin(t*4.6))*warm} size={266}/></>
      // 山頂上掛著一小塊天，像頂帽子
      back.push(<g key="m" transform="translate(650 352)"><path d="M-150 0L-34 -176Q0 -212 34 -176L150 0Z" fill="#7f9a86" stroke={ink} strokeWidth="6"/><path d="M-58 -140L-34 -176Q0 -212 34 -176L58 -140L30 -152L6 -128L-24 -152Z" fill="#fff" stroke={ink} strokeWidth="5"/></g>)
      if(t>3.3&&t<7.3)back.push(<At key="s" x={mix(420,650,fly)+6*sin(t*3)*(onTop?1:0)} y={mix(-90,182,fly*fly)-(t>6.9?300*ret:0)-20*a(4.2,.5)} r={onTop?5*sin(t*3):fly*380} s={1.5}>
        <path d="M-66 14Q-54 -40 0 -44Q56 -40 68 14Q56 4 46 18Q34 6 22 20Q8 6 -4 20Q-18 6 -28 19Q-42 6 -50 17Q-58 6 -66 14Z" fill="#62b9f5" stroke="#1f5fa8" strokeWidth="5" strokeLinejoin="round"/><path d="M-52 -4Q0 -30 54 -4" stroke="#fff" strokeWidth="4" strokeDasharray="9 7" fill="none"/><circle cx="-14" cy="-24" r="7" fill="#fff"/><circle cx="-4" cy="-28" r="9" fill="#fff"/><circle cx="8" cy="-23" r="7" fill="#fff"/></At>)
      if(t>4.2)front.push(<Pop key="p" x={650} y={176} k={k(4.2,.6)}/>)
      bpose=t<2.6?'happy':t<4.3?'surprised':'laugh'
    }else{
      const jump=t<2.75?a(2.1,1.3):0,pull=e(2.75,.8),lift=e(4.2,1.05),grab=t>=2.75&&t<4.2
      H=t<2.75?hang:t<4.2?mix(hang,352,pull)-14*a(3.55,.4):0
      if(t<4.2){
        atlas=false;skyFront=grab
        hero=<><Shadow x={400} rx={70} y={GROUND+3}/><Actor who="hercules" pose={t<2.1?'reach':t<2.75?'jump':'pull'} right x={400} y={grab?mix(GROUND-172,GROUND,pull):GROUND-172*jump-14*abs(sin(t*4.6))*warm} size={266} h={grab?1-.3*pull:1}/></>
        tree=Math.max(.2,Math.min(1,(392-H)/186))
      }else{h=mix(.2,1,lift)+.06*a(5.1,.5);H=GROUND-REACH*h;sag=78*lift;skyFront=lift<.6;tree=Math.max(.2,Math.min(1,(372-H)/186))}
      sunUp=e(5,1)
      if(sunUp>=1){sun=true;stars=true}
      face={look:[.3*sin(t*3),-.9],mouth:t<5.2?'wobble':'grin'}
      bpose=t<2.7?'know':t<4.6?'duck':'happy';bx=560;by-=t>5?32*abs(sin(t*5)):0
      if(t>5)front.push(<Pop key="p" x={400} y={HELD} k={k(5.05,.7)}/>)
    }
    if(sunUp<1&&!(skyFront&&H>300)){
      // 太陽、月亮、星星從草地跳回天上
      const u=sunUp,up=90*sin(u*3.14)
      front.push(<Daylight key="sun" x={mix(150,128,u)} y={mix(322,122,u)-up*.4} s={mix(.72,.6,u)} t={t} open={.4} red={u<.4} mood={u<.4?'sad':'grin'}/>,<Moon key="m" x={mix(700,676,u)} y={mix(346,126,u)-up*.4} s={1}/>)
    }
  }
  if(p==='stars'){
    stars=false
    bs=250;const run=sin(t*1.5);bx=590+62*run;by-=30*abs(sin(t*5));bpose=t<1?'surprised':t%2<1?'happy':'laugh';bright=cos(t*1.5)>0
    hx=sx=330;face={look:[.9,.2+.2*sin(t*4)],mouth:'grin'}
    front.push(...seq(4).map(i=>{
      // 四顆星輪流從天上跳下來，在耳朵上彈
      const at=.3+i*.75,u=k(at,.7),b=abs(sin((t-at)*4.4+i)),x=bx-66+i*44
      return <Star key={i} face x={mix(588+i*50,x,u)} y={mix(60,by-226-52*b,u)-60*sin(u*3.14)*(u<1?1:0)} size={60} r={u<1?t*300:16*sin(t*5+i)}/>
    }))
  }
  if(p==='tired'){
    const sink=.5+.5*sin(t*2.4-1.2)
    h=.96-.13*sink+.014*sin(t*33);r=3.5*sin(t*2);yawn=.4+.5*sink
    face={look:[.6*sin(t*1.2),.2],mouth:'tongue',open:.45+.35*sin(t*7),shut:sink>.9}
    bs=190;bpose=t<2.7?'ponder':'jump';const j=t>2.7?abs(sin((t-2.7)*4.4)):0;by-=92*j;bx=600
    front.push(<Sweat key="w" x={hx} y={176+34*sink} t={t}/>,<Sweat key="v" x={hx} y={196+34*sink} t={t+.5}/>)
    if(h)H=GROUND-REACH*h
  }
  if(p==='who'){
    const swap=t>=3.25,leave=e(3.25,.9)
    face={look:[.9,-.1],mouth:t<2.4?'tongue':'ah',open:.5+.3*sin(t*7)}
    const relax=(pose:string,x:number,extra=0)=>{atlas=false;hero=<><Shadow x={x} rx={78} y={GROUND+3}/><Actor who="hercules" pose={pose} right={t<4.1} x={x} y={GROUND+extra} size={262}/></>}
    if(c==='山'){
      const grow=e(2.1,1.3),high=e(3.3,1.4)
      bx=mix(632,236,e(2,.7));bpose=t<2?'surprised':t<2.75?'dash':t<5.4?'happy':'sleep';by-=t>2.75&&t<5.4?26*abs(sin(t*5)):0
      if(t>2.1)back.push(<Peak key="m" x={570} h={mix(.02,.78,grow)+.28*high+.02*sin(t*4)} t={t} push={span(2.7,4.6,.2)}/>)
      sx=mix(400,570,e(2.8,.9));H=swap?mix(HELD,60,high):HELD;sag=mix(78,58,high)
      if(swap){relax(t<4?'happy':t<4.9?'yawn':'sleep',mix(400,300,leave),t<4?-20*abs(sin(t*6)):0)
        if(t>4.9){hero=<><Shadow x={250} rx={120} y={GROUND+5}/><g transform={`translate(0 ${3*sin(t*2.6)})`}><Actor who="hercules" pose="sleep" right x={300} y={GROUND+6} size={262} r={-9+3*sin(t*2.6)}/></g></>;dim=.38*e(4.9,1);bx=176}}
      if(t>5)front.push(...seq(3).map(i=>{const u=(t*.45+i/3)%1;return <text key={'z'+i} x={330+70*u+12*sin(u*9)} y={210-130*u} fontSize={24+26*u} fontWeight="900" fill="#fff6c9" stroke={ink} strokeWidth="6" paintOrder="stroke">Z</text>}))
    }
    if(c==='樹'){
      const grow=e(2.1,1.5)
      tree=0;back.push(<g key="t" transform={`translate(570 408) scale(${mix(.5,.86,grow)} ${mix(.45,.8,grow)+.02*sin(t*5)})`}><Art name="🌳" x={0} y={-172} size={372}/></g>)
      sx=mix(400,570,e(2.8,.9));H=swap?mix(HELD,136,e(3.3,.9)):HELD;sag=mix(78,46,e(3.3,.9))
      bx=mix(632,150,e(2,.8));bpose=t<2?'surprised':t<2.8?'dash':t>5?'happy':'know';by-=t>2.8?28*abs(sin(t*5.2)):0
      if(swap)relax(t<4.2?'happy':t%1.6<.8?'laugh':'happy',mix(400,320,leave),-18*abs(sin(t*4.4)))
      flowers=k(3.9,2)
      if(t>4.4)front.push(...seq(9).map(i=>{const u=(t*.3+i*.23)%1;return <Art key={'p'+i} name="🌸" x={40+i*92+24*sin(t*2+i)} y={110+330*u} size={26} r={t*90+i*50}/>}))
    }
    if(c==='爸'){
      const inn=e(2,.95),ex=mix(960,474,inn),holds=t>=3.05,bites=Math.min(8,Math.floor(Math.max(0,t-3.6)/.45)),m=abs(sin(t*9))
      if(swap)relax(t<4.2?'happy':'drool',mix(400,214,leave),-16*abs(sin(t*5)))
      sx=mix(400,418,e(3,.4));H=holds?146+4*sin(t*4):HELD
      bx=mix(632,690,e(2.2,.5));bpose=t<3?'surprised':'drool';by-=t>3?12*abs(sin(t*5)):0
      const ey=GROUND-(holds?0:14*abs(sin(t*13)))
      if(t>2)front.push(<Shadow key="s" x={ex} rx={84} y={GROUND+3}/>,<Actor key="e" who="eric" pose={holds?'know':'dash'} x={ex} y={ey+4} size={320} r={holds?1.5*sin(t*4):0}/>)
      if(holds)front.push(<At key="c" x={ex+72} y={268-20*m*(t>3.6&&bites<8?1:0)} r={8*sin(t*5)} s={e(3.05,.3)}>
        <Bitten spots={[[-34,-30],[-10,-42],[18,-38],[38,-14],[-40,-4],[-16,-14],[12,-8],[36,14]].map(([x,y])=>[x,y,19])} n={bites}><Art name="🍪" x={0} y={0} size={96}/></Bitten></At>)
      if(t>3.6&&bites<8)front.push(...seq(6).map(i=>{const u=(t*1.5+i/6)%1;return <circle key={'k'+i} cx={ex+40+(i-2)*15*(1+u)} cy={250-34*sin(u*3)+120*u*u} r={7*(1-u*.6)} fill="#e9a94f" stroke="#8a4b22" strokeWidth="2.5"/>}))
    }
  }
  if(H===HELD&&atlas)H=GROUND-REACH*h
  const curtain=sky&&<Sky sx={sx} H={H-10*pulse} sag={sag} slope={slope} t={t} sun={sun} stars={stars} yawn={yawn} flowers={flowers}/>
  return <g transform={`translate(${400+shake*sin(t*53)} ${225+shake*cos(t*47)}) scale(${z}) translate(${-cx} ${-cy})`}>
    <Land t={t}/>
    {!skyFront&&curtain}
    {back}
    {tree>.3&&!(p==='bring'&&c==='推')&&!(p==='who'&&c==='山')&&<Tree x={744} h={tree} w={2-Math.max(.5,tree)}/>}
    {dim>0&&<rect x="-100" y="-100" width="1000" height="700" fill="#4a3fa8" opacity={dim}/>}
    <Shadow x={bx} rx={52*(1-Math.min(.5,(GROUND-by)/200))} y={GROUND+4}/>
    <Actor who="bunny" pose={bpose} x={bx} y={by} size={bs} r={br} right={bright}/>
    {atlas?<><Shadow x={hx} rx={78} y={GROUND+3}/><Atlas x={hx} h={Math.max(.46,h)+.05*pulse} r={r} {...face}>{onNose}</Atlas></>:hero}
    {skyFront&&curtain}
    {front}
    {pulse>0&&<Pop x={hx} y={250} k={pulse}/>}
    {hits>0&&hits%3===0&&pulse>0&&seq(6).map(i=><Star key={'h'+i} x={hx+150*pulse*cos(i*1.05)} y={240+130*pulse*sin(i*1.05)} size={52*pulse}/>)}
  </g>
}

export const reels:Reel[]=[{
  id:'skyfall',Scene:SkyFall,hero:'大力神',thirdTap:rumble,quickReturn:true,
  spots:{蟲:[[340,250],[380,214],[420,250]],鳥:[379,240],手:[330,160],葉:[379,264],推:[400,110],拉:[400,60],山:[570,250],樹:[570,230],爸:[474,250]},
  pieces:{蟲:[[0,1,2,3,4,5],[6,7,8,9,10,11],[12,13,14,15,16,17]],拉:[[3,4,5,6,7]]},
}]
