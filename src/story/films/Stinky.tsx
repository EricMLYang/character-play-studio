import {useId,type ReactNode} from 'react'
import {PI,Pop,abs,cos,ink,seq,sides,sin,timing,type Point,type Reel,type Shot} from './ReelKit'
import {GROUND as G,Impact,Puddle,Water,mix,poses,shake,stop,track} from './CrewKit'
import {Bolt,Bubbles,C,Dark,Dizzy,Flies,Fog,HIT,Hearts,Meadow,NameSlam,Pic,Puff,Rain,Rays,Shards,Soot,Spark,Stand,Steam,Stink,Suck,View,WordShot,bounce,cycle,kingReel,lerp,on,step,still,toss} from './KingKit'
import {Img} from '../../anim/Tinted'
import {cheer} from '../../lib/sfx'

// 《臭臭魔王》：打不怕、只怕洗澡。魔王在左邊（面向右），楊捷睿、爸爸、兔子在右邊捏鼻子。
// 從第三頁起花都垂著、太陽躲在雲後面，一直到他被洗白才好起來。

const S=410, BX=225, YX=552, DX=656, NX=752
type Act={pose:string;since:number}
/** 臭臭魔王：身上會冒臭氣、有蒼蠅。smell 是現在多臭 */
function Stinker({t,act,x=BX,y=G,size=S,smell=1,right=true,...q}:{t:number;act:Act;x?:number;y?:number;size?:number;smell?:number;right?:boolean;hop?:number;r?:number;squash?:number;flip?:number}){
  const up=q.hop??0
  return <>{smell>0&&<Stink x={x} y={y-up-size*.46} t={t} k={smell} n={6} w={size*.74} h={size*.42} s={1.1}/>}
    <C who="stinkking" act={act} x={x} y={y} size={size} right={right} t={t} {...q}/>
    {smell>.3&&<Flies x={x} y={y-up-size*.74} t={t} r={size*.33} s={34}/>}</>
}
/** 右邊三個人：楊捷睿、爸爸、兔子 */
function Gang({t,boy,dad,bun,x=[YX,DX,NX],hop=[0,0,0],r=[0,0,0],right=[false,false,false],k=1,y=G}:{t:number;boy?:Act;dad?:Act;bun?:Act;x?:number[];hop?:number[];r?:number[];right?:boolean[];k?:number;y?:number}){
  return <>{dad&&<C who="eric" act={dad} x={x[1]} y={y} size={292*k} t={t} hop={hop[1]} r={r[1]} right={right[1]}/>}
    {bun&&<C who="bunny" act={bun} x={x[2]} y={y} size={222*k} t={t} hop={hop[2]} r={r[2]} right={right[2]}/>}
    {boy&&<C who="yang" act={boy} x={x[0]} y={y} size={248*k} t={t} hop={hop[0]} r={r[0]} right={right[0]}/>}</>
}
const mouth:Point=on(BX,G,S,.40,.45,true), GREEN=['#c9d64a','#a9b92f','#e3eb86']

// ── 第一段：誰的腳 ──
function Smell({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),FALL=4.1,RUN=5,go=e(RUN,.95)
  const dadX=mix(238,DX,go),boyX=mix(414,YX,go),bunX=mix(590,NX,go),sock=t>2.95&&t<FALL+.1,near=e(3.45,.25),face=on(dadX,G,292,.4,.45)
  const dad=poses(t,[[0,'eat'],[.95,'laugh'],[1.6,'stinky'],[2.45,'surprised'],[2.85,'reach'],[3.5,'ponder'],[3.85,'dizzy'],[FALL,'flat'],[4.75,'surprised'],[RUN,'flee'],[6,'scared']])
  const boy=poses(t,[[0,'eat'],[.75,'happy'],[1.2,'stinky'],[2.1,'point'],[FALL+.05,'surprised'],[4.6,'stinky'],[RUN,'flee'],[6,'scared']])
  const bun=poses(t,[[0,'eat'],[.85,'happy'],[1.4,'stinky'],[2.35,'point'],[FALL+.1,'surprised'],[4.65,'stinky'],[RUN,'flee'],[6,'scared']])
  return <View z={track(t,[[0,1.1],[1.9,1.1],[2.5,1.24],[4.1,1.2],[4.7,1]])} x={track(t,[[0,414],[1.9,414],[2.5,326],[4.2,330],[4.7,400]])} y={track(t,[[0,260],[2.5,280],[4.7,225]])} q={shake(t,FALL,.4)??shake(t,4.5,.4)}>
    <Meadow t={t} gas={.4*e(4.3,1.2)}/>
    <C who="eric" act={dad} x={dadX} size={292} t={t} hop={t>RUN&&t<6?step(t,14):t>4.75&&t<RUN?20*a(4.75,.25):0}/>
    <C who="yang" act={boy} x={boyX} size={248} t={t} hop={t>RUN&&t<6?step(t+.1,16):18*a(FALL,.3)}/><C who="bunny" act={bun} x={bunX} size={222} t={t} hop={t>RUN&&t<6?step(t+.2,18):18*a(FALL+.05,.3)}/>
    {/* 紅白格子的野餐布 */}
    <g strokeLinejoin="round"><path d="M288 402H528L566 444H250Z" fill="#fff" stroke="#c8414b" strokeWidth="5"/>{seq(4).map(i=><path key={i} d={`M${318+i*56} 402h26L${336+i*68+4} 444h-34Z`} fill="#ff7b83" opacity=".8"/>)}<path d="M276 416H540M262 431H554" stroke="#ff7b83" strokeWidth="8" opacity=".55"/></g>
    {[['🍙',312,404,58],['🍉',372,408,66],['🥪',452,402,62],['🍓',508,412,46]].map(([n,x,y,s],i)=><Pic key={i} name={n as string} x={x as number} y={(y as number)-bounce(t-FALL,14)} size={s as number}/>)}
    {/* 先是一條細細的臭味飄過大家的鼻子，然後一大片 */}
    {t>.7&&<Fog from={[-60,250]} to={[720,210]} k={.9*e(.7,1.6)} t={t*.8} w={26} o={.75*(1-e(4.2,.4))} colors={GREEN}/>}
    {/* 大家看爸爸的腳；爸爸脫下襪子聞一聞 */}
    {t>2.05&&t<3.1&&<Stink x={dadX-4} y={G+16} t={t*1.6} k={e(2.05,.3)*(1-e(2.9,.2))} n={4} w={150} h={46} s={.6}/>}
    {sock&&<Pic name="prop:sock" x={mix(dadX-58,face[0]-14,near)} y={mix(G-120,face[1]+6,near)-60*a(2.95,.4)+(t>FALL?90*k(FALL,.1):0)} size={92} r={10*sin(t*9)}/>}
    {t>3.75&&t<FALL&&<Pop x={face[0]} y={face[1]} k={k(3.8,.3)} color="#c9d64a"/>}<Dizzy x={dadX-40} y={G-150} t={t} k={t>FALL+.1?1-e(4.7,.15):0}/><Puff x={dadX-20} y={G-14} k={k(FALL,.5)} s={.9}/>
    <Fog from={[-110,300]} to={[430,220]} k={e(4.35,1.5)} t={t} w={190} o={.95} colors={GREEN}/>
  </View>
}
function Come({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),FOOT=[.5,1.02,1.54],BLOW=4,x=track(t,[[0,-240],[.24,-240],[.5,-110],[.72,-110],[1.02,40],[1.24,40],[1.54,BX]])
  const up=FOOT.reduce((m,f)=>m+46*a(f-.27,.27),0),jolt=FOOT.reduce((m,f)=>m+44*a(f,.3),0),lean=22*e(BLOW+.1,.3)*(1-e(5.5,.4))
  return <View q={FOOT.map(f=>shake(t,f,.7)).find(Boolean)??shake(t,2.2,.4)} z={track(t,[[0,1.08],[1.5,1.08],[2,1]])} x={400} y={260}>
    <Meadow t={t} gas={.4}/>{t>1.7&&<Rays x={BX} y={210} t={t} k={e(1.7,.3)*(1-e(4.4,.4))} color="#eef59a" o={.3}/>}
    <Fog from={[-110,300]} to={[430,220]} k={1} t={t} w={190} o={1-e(1.1,.9)} colors={GREEN}/>
    <Stinker t={t} act={poses(t,[[0,'walk'],[1.62,'happy'],[2.5,'laugh'],[3.35,'smug'],[BLOW,'breath'],[5.35,'laugh']])} x={x} hop={up+(t>1.62&&t<2.1?70*a(1.62,.4):0)} squash={FOOT.reduce((m,f)=>m+.16*a(f,.24),0)+.18*a(2.02,.24)+(t>3.6&&t<BLOW?-.1*k(3.6,.4):0)}/>
    {FOOT.map((f,i)=><Shards key={f} x={x+40} y={G} k={k(f,.6)} n={7+i*2} reach={150} color="#8a6b3a" size={13}/>)}
    <Gang t={t} boy={poses(t,[[0,'scared'],[1.6,'surprised'],[3.2,'scared'],[BLOW+.2,'stinky'],[5.5,'dizzy']])} dad={poses(t,[[0,'scared'],[1.6,'surprised'],[3.3,'point'],[BLOW+.28,'stinky']])} bun={poses(t,[[0,'scared'],[1.65,'surprised'],[3.1,'scared'],[BLOW+.36,'stinky']])} x={[YX+lean,DX+lean,NX+lean*.6]} hop={[jolt,jolt*.8,jolt*1.2]} r={[lean*.3,lean*.3,lean*.3]}/>
    <NameSlam text="臭臭魔王" t={t} at={2.15} gone={4.35} x={556} y={84} size={92} color="#8b9a1c" faint/>
    <Fog from={mouth} to={[690,236]} k={k(BLOW+.05,.6)} t={t*1.4} w={120} o={1-e(5.3,.5)} colors={GREEN}/>
    {t>4.4&&<Flies x={620} y={190} t={t} n={3} r={150} s={30}/>}
  </View>
}
/** 小鳥飛過來，聞到就四腳朝天掉下來 */
function FaintBird({t,at,x,high}:{t:number;at:number;x:number;high:number}){
  const {k}=timing(t),fly=k(at-1.15,1.15),fall=k(at,.45),wake=t>5,run=k(5.05,1.05)
  if(fly<=0)return null
  const px=mix(900,x,fly)+run*620,py=wake?G+20-26*abs(sin(t*13)):mix(high+10*sin(t*9),G+22,fall*fall)-bounce(t-at-.45,34)
  return <><g transform={`translate(${px} ${py}) rotate(${wake?0:-180*Math.min(1,fall*1.3)}) scale(${wake?-1:1} 1)`}><image href="/props/bird.png" x="-42" y="-42" width="84" height="84"/>{!wake&&fall===0&&<path d={`M4 0Q28 ${-52*sin(t*26)} 56 ${-40*sin(t*26)}Q36 8 4 12Z`} fill="#2f7fd6" stroke={ink} strokeWidth="4" strokeLinejoin="round"/>}</g>
    <Dizzy x={px} y={py-58} t={t} r={34} k={fall===1&&!wake?.65:0}/></>
}
function Down({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),UP=.55,pit=on(BX,G,S,.61,.47,true),flower=(i:number)=>e(1.05+i*.17,.45)
  const gang=(d:number,last:string)=>poses(t,[[0,'stinky'],[.45,'surprised'],[1+d,'stinky'],[2.9+d*.5,'surprised'],[3.75+d,last]])
  return <View q={shake(t,UP+.05,.4)} z={track(t,[[0,1],[.7,1.06],[1.6,1]])} x={track(t,[[0,400],[.7,300],[1.6,400]])}>
    <Meadow t={t} droop={flower} gas={mix(.4,1,e(.8,1.6))} sun={t<3.85?'sun-happy':'sun-shock'} cover={k(4.1,1)}/>
    <Stinker t={t} act={poses(t,[[0,'laugh'],[UP,'armpit'],[3.4,'happy'],[4.1,'armpit'],[5.5,'laugh']])} hop={30*a(UP-.05,.25)} squash={.2*a(UP+.2,.24)} r={t>UP&&t<3.4?3*sin(t*7):0}/>
    <Fog from={pit} to={[760,120]} k={e(UP+.1,1.4)} t={t} w={170} o={.85*(1-e(3.1,.5))} colors={GREEN}/>{t>4.15&&<Fog from={pit} to={[690,60]} k={e(4.15,.7)} t={t*1.3} w={90} o={.85*(1-e(5.3,.4))} colors={GREEN}/>}
    <Gang t={t} boy={gang(0,'point')} dad={gang(.14,'scared')} bun={gang(.28,'cry')} hop={[24*a(3.35,.3),20*a(3.35,.3),24*a(3.35,.3)]}/>
    <FaintBird t={t} at={2.75} x={378} high={96}/><FaintBird t={t} at={3.1} x={462} high={140}/>
  </View>
}

// ── 選「用什麼打他」 ──
const HAND:Point=[YX-42,150]
/** 等他選字時的樣子：花垂著、太陽躲著 */
const Sick=({t,...q}:{t:number;gas?:number;cover?:number;sun?:string;droop?:number|((i:number)=>number)})=><Meadow t={t} droop={1} gas={1} cover={1} sun="" {...q}/>
const thrower=(t:number,more:[number,string][])=>poses(t,[[0,'stinky'],[.32,'know'],[.62,'lift'],[1,'throw'],...more])
function Hit({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),belly:Point=[BX+44,226]
  if(c==='花'){
    // 花送給他聞：吸一大口，花黑了、花瓣掉光，還給爸爸，爸爸的臉也黑了
    const BACK=4.75,FACE=5.3,sniff:Point=[BX+104,236],off=e(3.95,.3),nose:Point=[mix(sniff[0],BX+196,off),mix(sniff[1],206,off)],face=on(DX,G,292,.44,.4),fly=k(BACK,FACE-BACK),black=e(3.35,.5)
    const at:Point=t<2.25?[mix(belly[0],BX+176,e(1.55,.35)),mix(belly[1],252,e(1.55,.35))]:t<BACK?lerp([BX+176,252],nose,e(2.25,.35)):[mix(nose[0],face[0],fly),mix(nose[1],face[1],fly)-110*sin(PI*fly)]
    const act=poses(t,[[0,'laugh'],[1.02,'surprised'],[1.75,'happy'],[2.3,'smug'],[3.75,'surprised'],[4.3,'smug'],[BACK-.12,'reach'],[5.5,'laugh'],[7.4,'smug']])
    return <View q={shake(raw,HIT,p*.5)??shake(t,FACE,.3)} z={track(t,[[2.1,1],[2.7,1.18],[3.9,1.18],[4.5,1]])} x={track(t,[[2.1,400],[2.7,300],[3.9,300],[4.5,400]])} y={track(t,[[2.1,225],[2.7,240],[4.5,225]])}><Sick t={t}/>
      <Stinker t={t} act={act} squash={(t>2.6&&t<3.4?-.1*k(2.6,.7):0)+.14*a(3.4,.3)} smell={1-.6*a(2.6,1)}/>
      {t>2.6&&t<3.5&&<Suck x={sniff[0]-20} y={sniff[1]-10} t={t} k={e(2.6,.2)*(1-e(3.3,.2))} reach={180} spread={70}/>}
      <Gang t={t} boy={thrower(t,[[1.7,'happy'],[2.7,'peek'],[3.6,'surprised'],[FACE,'laugh'],[7,'stinky']])} bun={poses(t,[[0,'stinky'],[1.7,'happy'],[2.8,'listen'],[3.6,'cry'],[FACE,'surprised'],[6.1,'giggle'],[7.05,'stinky']])}/>
      {t<FACE||t>7?<C who="eric" act={poses(t,[[0,'stinky'],[1.7,'happy'],[3.6,'surprised'],[7,'stinky']])} x={DX} size={292} t={t}/>:<Soot who="eric" x={DX} size={292} t={t} k={1-e(6.75,.25)} hop={20*a(FACE,.25)}/>}
      {t>1.55&&t<FACE&&<Dark k={.92*black} tint={[.1,.08,.1]}><Pic name="prop:flower-big" x={at[0]} y={at[1]} size={(170+50*p)*e(1.55,.3)*(1-.1*black)} r={t<BACK?-14+8*sin(t*5)-34*e(2.25,.35)-30*black:-400*fly} h={1-.16*black}/></Dark>}
      {t>3.9&&t<5.3&&seq(5).map(i=>{const u=k(3.95+i*.12,.8);return u>0&&u<1&&<ellipse key={i} cx={nose[0]-20+i*16+16*sin(u*9)} cy={nose[1]-30+200*u} rx="13" ry="8" fill="#2a2433" transform={`rotate(${u*200} ${nose[0]-20+i*16} ${nose[1]-30+200*u})`}/>})}
      <Puff x={sniff[0]+30} y={sniff[1]-20} k={k(3.5,.6)} s={.72} color="#6b6475" edge="#3f3a49"/><Pop x={belly[0]+90} y={belly[1]} k={k(1.55,.35)} color="#ff9ac2"/>
      <Impact x={face[0]} y={face[1]} k={k(FACE,.3)} power={.1}/><Puff x={face[0]} y={face[1]} k={k(FACE+.03,.7)} s={.9} color="#4a4455" edge="#2a2433"/>{t>5.6&&t<6.8&&<Steam x={DX} y={130} t={t} n={2} color="#6b6475"/>}
      <WordShot c={c} t={raw<HIT?raw:t} hand={HAND} target={belly}/>
    </View>
  }
  // 雷：打到臭氣就爆炸，全部的人都變黑，只剩眼睛一眨一眨
  const BOOM=2.2,WASH=6,TX=450,TY=G-64,in0=e(.12,.75),out=k(6.5,1),black=t>=BOOM?1-e(WASH,.35):0,fx=t<1?mix(760,TX,in0):TX+460*out*out,fy=t<1?mix(-60,TY,in0):TY-420*out*out
  const act=t<BOOM?poses(t,[[0,'fly'],[.86,'windup'],[HIT,'bang'],[1.9,'happy']]):poses(t,[[BOOM,'zapped'],[WASH,'oops'],[6.5,'fly']]),cough=[[3.3,YX,G-130],[3.75,DX,G-150],[4.15,NX,G-112],[4.6,BX+8,G-206]]
  return <View q={shake(raw,HIT,.3+p*.4)??shake(t,BOOM,1)}><Sick t={t} gas={t>BOOM?.6:1}/>
    {t<BOOM?<Stinker t={t} act={poses(t,[[0,'laugh'],[1,'surprised'],[1.75,'laugh'],[2,'surprised']])} r={t>1.75?4*sin(t*50):0}/>:<><Soot who="stinkking" x={BX} size={S} right t={t} k={black} hop={16*a(BOOM,.3)} grin={t>4.95?Math.min(1,k(4.95,.15))*(1+.1*sin(t*22)):0} act={black>.4?still('surprised'):poses(t,[[6.2,'laugh'],[7.4,'smug']])}/><Stink x={BX} y={G-S*.46} t={t} k={1-black} n={6} w={S*.74} h={S*.42} s={1.1}/></>}
    {t>=WASH&&<Flies x={BX} y={G-S*.74} t={t} r={S*.33} s={34}/>}
    {/* 臭氣先發亮，再砰 */}
    {t>1.6&&t<BOOM&&<g fill="#ffb43a">{seq(9).map(i=><circle key={i} cx={BX+120*cos(i*2.4+t*3)} cy={180+90*sin(i*1.9+t*4)} r={(16+i%3*12)*k(1.6,.55)} opacity=".75"/>)}</g>}
    {t<BOOM?<Gang t={t} boy={poses(t,[[0,'stinky'],[.4,'point'],[1.6,'happy'],[2,'surprised']])} dad={poses(t,[[0,'stinky'],[.5,'surprised'],[1.65,'laugh'],[2,'surprised']])} bun={poses(t,[[0,'stinky'],[.5,'happy'],[2,'scared']])}/>:
      [['eric',DX,292],['bunny',NX,222],['yang',YX,248]].map(([w,x,s],i)=><Soot key={w} who={w as string} x={x as number} size={s as number} t={t} k={t>WASH+i*.12?1-e(WASH+i*.12,.35):1} hop={30*a(BOOM,.35)} act={t>WASH+.4+i*.12?poses(t,[[WASH+.4+i*.12,'dizzy'],[7,'stinky']]):still('surprised')}/>)}
    <C who="thunder" act={act} x={fx} y={fy} size={244} t={t} hop={t>1&&t<BOOM?8*sin(t*6):t<WASH?-TY+G-64+8*sin(t*5):0} shadow={false}/>
    <Bolt from={[TX-46,-20]} to={[BX+20,190]} k={k(HIT,.6)} w={14+16*p}/><Bolt from={[TX-120,-20]} to={[BX-60,230]} k={k(HIT+.12,.5)} w={9+10*p} seed={3}/>
    <Impact x={330} y={226} k={k(BOOM,.55)} power={1.5} color="#ffcf6a"/><Puff x={330} y={250} k={k(BOOM+.05,1)} s={2.2} color="#6a6278" edge="#3b3548"/><Puff x={600} y={280} k={k(BOOM+.16,.9)} s={1.6} color="#7d758a" edge="#4a4458"/>
    {cough.map(([at,x,y],i)=><Puff key={i} x={x-40+(i===3?90:0)} y={y} k={k(at,.7)} s={.42} color="#8a8396" edge="#55506a"/>)}
    {black>.5&&seq(4).map(i=><Steam key={i} x={[BX,YX,DX,NX][i]} y={[104,160,130,190][i]} t={t+i} n={2} s={.8} color="#8a8396" o={.8}/>)}
    {t>WASH&&seq(4).map(i=><Puff key={i} x={[BX,YX,DX,NX][i]} y={G-110} k={k(WASH+.05+i*.1,.6)} s={1} color="#6a6278" edge="#3b3548"/>)}
    <WordShot c={c} t={raw<HIT?raw:t} hand={[TX-20,104]} target={[BX+30,150]}/>
  </View>
}

// ── 大腳怪對臭臭魔王：看誰比較臭 ──
function Foot({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),FOOT=[.36,.8,1.22],DUEL=2.2,END=4.45,x=track(t,[[0,960],[.36,820],[.5,820],[.8,670],[.95,670],[1.22,520],[4.95,520],[5.95,980]])
  const jolt=FOOT.reduce((m,f)=>m+38*a(f,.28),0),sole=on(520,G,340,.2,.42),mid=400+58*sin((t-DUEL)*4.4),on1=e(DUEL,.35)*(1-e(END,.25)),aside=e(.4,.8)*(1-e(5.15,.8)),shiver=on1>0?4*sin(t*50):0
  const BROWN=['#d99a5a','#b5743a','#f0c690']
  return <View q={FOOT.map(f=>shake(t,f,.6)).find(Boolean)??(on1>.5?`translate(${2.5*sin(t*47)} ${2*cos(t*41)})`:undefined)} z={track(t,[[2,1],[2.6,1.08],[4.3,1.12],[4.9,1]])} x={track(t,[[2,400],[2.6,390],[4.9,400]])} y={235}><Sick t={t}/>
    <Stinker t={t} act={poses(t,[[0,'smug'],[.36,'surprised'],[1.5,'angry'],[DUEL,'breath'],[END,'surprised'],[5,'laugh']])} x={BX-10*on1+shiver} squash={FOOT.reduce((m,f)=>m+.05*a(f,.24),0)}/>
    <Gang t={t} boy={poses(t,[[0,'stinky'],[.36,'surprised'],[1.4,'happy'],[DUEL+.2,'stinky'],[3.4,'dizzy'],[END+.2,'surprised'],[5.2,'stinky']])} dad={poses(t,[[0,'stinky'],[.36,'surprised'],[1.5,'laugh'],[DUEL+.3,'stinky'],[END+.3,'surprised'],[5.3,'stinky']])} bun={poses(t,[[0,'stinky'],[.4,'surprised'],[1.4,'happy'],[DUEL+.1,'stinky'],[3.6,'dizzy'],[END+.2,'surprised'],[5.2,'stinky']])} x={[YX+94*aside,DX+66*aside,NX+26*aside]} hop={[jolt,jolt*.8,jolt*1.2]}/>
    <C who="bigfoot" act={poses(t,[[0,'walk'],[1.3,'show'],[DUEL-.15,'sole'],[3.5,'show'],[END,'sole'],[4.72,'stinky'],[4.98,'flee']])} x={x+shiver*.8} size={340} t={t} hop={FOOT.reduce((m,f)=>m+30*a(f-.24,.24),0)+(t>4.98?step(t,18):0)} squash={FOOT.reduce((m,f)=>m+.12*a(f,.22),0)}/>
    {/* 兩股臭氣頂在一起 */}
    <Fog from={mouth} to={[mid,222]} k={on1} t={t*1.6} w={96} colors={GREEN}/><Fog from={sole} to={[mid,222]} k={on1} t={t*1.6} w={96} colors={BROWN}/>
    {on1>.4&&<><Puff x={mid} y={216} k={(t*2.4)%1} s={.75} color="#e6e07a" edge="#8b7a2c"/><Dizzy x={mid} y={210} t={t*2} r={56} k={1}/></>}
    {FOOT.map(f=><Shards key={f} x={x-30} y={G} k={k(f,.6)} n={8} reach={140} color="#8a6b3a" size={12}/>)}{t>1.3&&t<DUEL&&<Stink x={sole[0]} y={sole[1]-30} t={t*1.5} k={e(1.3,.3)} n={3} w={100} h={90} s={.8}/>}
    <Pop x={x-60} y={190} k={k(4.72,.3)} color="#f0c690"/>
  </View>
}

// ── 選「叫誰來洗他」 ──
function Call({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t)
  if(c==='牛'){
    // 牛用舌頭洗，一下、兩下、三下；自己先臭昏，四腳朝天
    const LICK=[2.5,3.1,3.7],FALL=4.95,UP=6.1,size=206+34*p,x=t<HIT?442:t<UP?track(t,[[HIT,442],[1.9,442],[2.35,378],[4.5,384],[FALL,408]]):408+560*k(UP+.1,.95)**1.4,sick=e(4.05,.7)
    const m=on(x,G,size,.24,.62),now=LICK.find(l=>t>=l&&t<l+.5),u=now?k(now,.5):0,tip:Point=[m[0]-52-26*sin(PI*u),m[1]+30-170*u],over=t>=FALL&&t<UP
    return <View q={shake(raw,HIT,p*.6)??shake(t,FALL+.2,.6)} z={track(t,[[2.2,1],[2.7,1.16],[4.4,1.16],[4.9,1]])} x={track(t,[[2.2,400],[2.7,300],[4.4,300],[4.9,400]])} y={track(t,[[2.2,225],[2.7,250],[4.9,225]])}><Sick t={t}/>
      <Stinker t={t} act={poses(t,[[0,'laugh'],[1.1,'surprised'],[2.4,'laugh'],[4.3,'happy'],[FALL+.2,'surprised'],[5.8,'laugh'],[7.4,'smug']])} r={now?6*sin(t*20):0} hop={now?12*abs(sin(t*12)):0}/>
      <Gang t={t} boy={thrower(t,[[1.7,'happy'],[2.6,'laugh'],[4.2,'surprised'],[UP,'point'],[7.1,'stinky']])} dad={poses(t,[[0,'stinky'],[1.6,'surprised'],[2.7,'happy'],[4.2,'surprised'],[UP+.1,'laugh'],[7.15,'stinky']])} bun={poses(t,[[0,'stinky'],[1.6,'happy'],[4.3,'surprised'],[7.2,'stinky']])} hop={[24*a(FALL+.2,.3),20*a(FALL+.2,.3),24*a(FALL+.2,.3)]}/>
      {t>=HIT&&x<920&&<Dark k={.62*sick} tint={[.13,.34,.01]}>{over?<g transform={`translate(${x} ${G-bounce(t-FALL-.2,40)}) rotate(${-180*k(FALL,.2)})`}><Img href="/props/cow-stand.png" x={-size/2} y={-.06*size} size={size}/></g>:<Stand name="prop:cow-stand" x={x} size={size} t={t} flip={t>=UP} hop={t>=UP?step(t,18,16):t>1.9&&t<2.35?step(t,12):0} squash={.24*a(HIT,.3)} r={t>4.4&&t<FALL?8*sin(t*13):0} foot={.44}/>}</Dark>}
      {now&&<g fill="none" strokeLinecap="round"><path d={`M${m[0]} ${m[1]}Q${m[0]-40} ${mix(m[1],tip[1],.4)+26} ${tip[0]} ${tip[1]}`} stroke="#8d2340" strokeWidth="38"/><path d={`M${m[0]} ${m[1]}Q${m[0]-40} ${mix(m[1],tip[1],.4)+26} ${tip[0]} ${tip[1]}`} stroke="#ff8fa6" strokeWidth="28"/></g>}
      {t>2.6&&t<4.4&&<Spark x={BX+90} y={250} t={t} k={.6} r={60} n={4}/>}<Dizzy x={x-40} y={over?G-120:G-size*.9} t={t} k={t>4.4&&t<UP+.2?1:0}/>{sick>.2&&<Flies x={x} y={G-size*.6} t={t} n={3} r={90}/>}{over&&<Stink x={x} y={G-size*.8} t={t} k={1} n={4} w={150} h={90} s={.8}/>}
      <Puff x={442} y={G-60} k={k(HIT,.6)} s={1.2}/><Shards x={408} y={G} k={k(FALL+.2,.6)} n={9} reach={170} color="#8a6b3a"/>
      <WordShot c={c} t={raw<HIT?raw:t} hand={HAND} target={[442,G-130]} rise={110}/>
    </View>
  }
  // 雨：打到小雲，小雲變大雲，大雨一直倒；他跑來跑去躲不掉，變得又瘦又長
  const x=track(t,[[2.35,BX],[2.75,372],[2.95,372],[3.4,96],[3.6,96],[4,330],[4.15,330],[4.45,BX]]),run=t>2.35&&t<4.45,wet=t>=4.45,cloud=e(HIT,.5),cx=mix(t<1?mix(880,430,e(.1,.75)):430,392,e(1.9,.9)),rain=e(1.95,.4),dry=1-e(3.4,1.6)
  return <View q={shake(raw,HIT,p*.4)??shake(t,2,.3)}><Sick t={t} gas={dry} /><rect x="-120" y="-120" width="1040" height="690" fill="#2c4a80" opacity={.28*rain}/>
    <Pic name={cloud>.1?'prop:cloud-cry':'prop:cloud-happy'} x={cx} y={mix(84,92,cloud)} size={mix(130,250+90*p,cloud)} r={3*sin(t*4)} w={1+.1*sin(t*3)*cloud}/>
    {wet&&<Puddle x={BX} k={e(4.45,1.5)} w={150}/>}
    <Stinker t={t} act={t<2.35?poses(t,[[0,'laugh'],[1.6,'surprised'],[2,'scared']]):run?cycle(t,.4,['walk','scared']):still('wet')} x={x+(wet?3*sin(t*36):0)} right={!(t>2.95&&t<3.55)} hop={run?step(t,26,15):18*a(4.45,.3)} smell={dry>.4?dry:0} squash={wet?.03*sin(t*16)+.2*a(4.45,.3):0}/>
    <Rain t={t} k={rain} n={64}/>
    <Gang t={t} boy={thrower(t,[[1.7,'happy'],[2.5,'laugh'],[4.5,'point'],[5.6,'giggle']])} dad={poses(t,[[0,'stinky'],[1.6,'surprised'],[2.2,'hold'],[3,'happy'],[4.6,'surprised'],[5.4,'laugh']])} bun={poses(t,[[0,'stinky'],[1.7,'happy'],[2.6,'laugh'],[4.6,'surprised'],[5.5,'happy']])}/>
    {t>2&&<Pic name="prop:umbrella" x={DX} y={mix(-160,150,e(2,.35))} size={330} r={2*sin(t*3)}/>}
    {rain>.5&&seq(6).map(i=>{const u=(t*2.6+i*.37)%1;return <ellipse key={i} cx={i<3?DX-90+i*90:90+((i*173+Math.floor(t*2.6+i*.37)*97)%360)} cy={i<3?92+abs(i-1)*26:G+18} rx={6+16*u} ry={3+4*u} fill="none" stroke="#e6f7ff" strokeWidth="3" opacity={1-u}/>})}
    <Pop x={430} y={84} k={k(HIT,.35)} color="#bfe9ff"/><WordShot c={c} t={raw<HIT?raw:t} hand={HAND} target={[430,84]} rise={-50}/>
  </View>
}

// ── 毛裡面的東西 ──
const JUNK:[string,number,number,number,number][]=[['prop:toilet',420,328,132,-10],['🧦',356,372,62,10],['🍌',484,378,56,-20],['prop:alarm-clock',490,316,74,14],['prop:chair',360,300,108,-26],['📺',436,248,104,8],['🚲',372,216,116,-12],['prop:umbrella',470,176,112,38],['🎸',402,150,104,-34],['prop:duck',430,82,84,0]]
/** 一座雜物山。n 掉了幾樣；suck 是被吸進小偷布袋裡多少、sack 布袋在哪裡 */
function Pile({t,from,suck,sack}:{t:number;from?:(i:number)=>[number,Point];suck?:(i:number)=>number;sack?:Point}){
  return <>{JUNK.map(([n,x,y,s,r],i)=>{const [u,p]=from?from(i):[1,[0,0] as Point],v=suck?suck(i):0,land=u>=1
    if(u<=0||v>=1)return null
    const px=v>0&&sack?mix(x,sack[0],v):mix(p[0],x,u),py=v>0&&sack?mix(y,sack[1],v)-60*sin(PI*v):mix(p[1],y,u)-130*sin(PI*u)
    return <Pic key={i} name={n} x={px} y={py-(n==='prop:duck'&&land?6*abs(sin(t*7)):0)} size={s*(v>0?1-.8*v:Math.min(1,.4+u))} r={land?r+500*v:r-420*(1-u)}/>})}</>
}
function Things({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),SH=.45,DRY=1.4,S0=1.75,GAP=.3,shaking=t>SH&&t<DRY,start=(i:number)=>S0+i*GAP,busy=t>S0&&t<S0+GAP*10+.3
  const pops=seq(10).reduce((m,i)=>m+a(start(i),.24),0)
  return <View q={shake(t,DRY,.4)??(shaking?`translate(${3*sin(t*60)} 0)`:undefined)}><Sick t={t} gas={e(1.4,.8)}/><rect x="-120" y="-120" width="1040" height="690" fill="#2c4a80" opacity={.28*(1-e(.1,.7))}/><Rain t={t} k={1-e(.1,.5)} n={50}/>
    <Puddle x={BX} k={1-e(1.4,.8)} w={150}/>
    <Pile t={t} from={i=>[k(start(i),.55),[BX+40,200+i%3*40]]}/>
    <Stinker t={t} act={poses(t,[[0,'wet'],[DRY,'happy'],[S0,'laugh'],[2.9,'surprised'],[3.6,'laugh'],[4.7,'happy'],[5.5,'surprised']])} right={shaking?sin(t*36)>0:true} smell={e(DRY,.5)} hop={shaking?8*abs(sin(t*30)):busy?22*pops:0} r={busy?8*sin(t*21):shaking?9*sin(t*36):0} squash={-.16*a(DRY,.3)-.06*pops}/>
    {shaking&&seq(26).map(i=>{const u=(t*2.3+i*.618)%1,q=i*2.4;return <ellipse key={i} cx={BX+cos(q)*(70+300*u)} cy={210+sin(q)*(60+190*u)+120*u*u} rx="7" ry="12" transform={`rotate(${q*57+90} ${BX+cos(q)*(70+300*u)} ${210+sin(q)*(60+190*u)+120*u*u})`} fill="#a9e4ff" stroke="#4aa8dc" strokeWidth="3" opacity={1-u}/>})}
    <Puff x={BX} y={230} k={k(DRY,.6)} s={2} color="#dfe88e" edge="#8b9a1c"/>
    <Gang t={t} boy={poses(t,[[0,'laugh'],[.55,'duck'],[1.5,'surprised'],[2.6,'point'],[3.6,'laugh'],[4.8,'surprised']])} dad={poses(t,[[0,'laugh'],[.55,'duck'],[1.5,'stinky'],[2.3,'surprised'],[3.2,'stinky'],[4.3,'point'],[5.3,'surprised']])} bun={poses(t,[[0,'happy'],[.55,'duck'],[1.5,'stinky'],[2.7,'surprised'],[4.9,'giggle']])}/>
    {t<.6&&<Pic name="prop:umbrella" x={DX} y={mix(150,-170,e(.1,.4))} size={330}/>}
  </View>
}
/** 從毛裡冒出來的頭：下半身被一叢一叢的綠毛擋住 */
function OutOfFur({x,y,k,size,children}:{x:number;y:number;k:number;size:number;children:ReactNode}){
  const id=useId()
  if(k<=0)return null
  return <g transform={`translate(${x} ${y})`}><defs><clipPath id={id}><rect x={-size} y={-size*2} width={size*2} height={size*2}/></clipPath></defs><g clipPath={`url(#${id})`}><g transform={`translate(0 ${size*.62*(1-k)})`}>{children}</g></g>
    {seq(7).map(i=><path key={i} d={`M${-size*.42+i*size*.14-12} 14q4 ${-34-i%3*9} 16 ${-40-i%2*10}q2 24 10 44z`} fill={i%2?'#9aa82a':'#7f8c1f'} stroke="#343b0c" strokeWidth="4" strokeLinejoin="round"/>)}</g>
}
function Thief({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),OUT=2.1,LAND=2.55,GRAB=3.6,RUN=4.7,fur:Point=[BX+4,318],fly=k(OUT,LAND-OUT),bx=t<RUN?mix(fur[0],352,fly):track(t,[[RUN,352],[5.95,980]]),full=e(GRAB+.1,.8)
  const act=t<LAND?still('fall'):poses(t,[[LAND,'splat'],[3.05,'stinky'],[3.4,'happy'],[GRAB-.1,'grab'],[4.35,'show'],[RUN,'getaway']])
  return <View q={shake(t,LAND,.4)} z={track(t,[[.35,1],[.8,1.36],[OUT,1.36],[LAND,1]])} x={track(t,[[.35,400],[.8,300],[OUT,300],[LAND,400]])} y={track(t,[[.35,225],[.8,262],[OUT,262],[LAND,225]])}><Sick t={t}/>
    <Pile t={t} suck={i=>k(GRAB+i*.06,.32)} sack={[bx+40,G-90]}/>
    <Stinker t={t} act={poses(t,[[0,'surprised'],[.3,'laugh'],[1.25,'surprised'],[OUT,'scared'],[LAND+.1,'surprised'],[3.6,'laugh']])} r={t>.3&&t<1.2?7*sin(t*24):0} hop={24*a(OUT,.3)}/>
    {t<OUT&&<OutOfFur x={fur[0]} y={fur[1]} k={k(.8,.28)} size={176}><g transform={`translate(0 ${4*sin(t*18)}) scale(${sin(t*4.6)>0?1:-1} 1)`}><image href={`/hero/burglar/${t<1.42?'surprised':'scared'}.png`} x="-128" y="-158" width="256" height="256"/></g></OutOfFur>}
    <Pop x={fur[0]} y={fur[1]-70} k={k(.82,.35)}/>
    <Gang t={t} boy={poses(t,[[0,'surprised'],[1,'point'],[LAND,'surprised'],[3.1,'laugh'],[GRAB+.3,'surprised'],[RUN+.1,'stomp']])} dad={poses(t,[[0,'surprised'],[1.1,'surprised'],[LAND+.1,'laugh'],[GRAB+.4,'surprised'],[RUN+.2,'point']])} bun={poses(t,[[0,'giggle'],[1.1,'surprised'],[3.1,'giggle'],[GRAB+.4,'surprised'],[RUN+.2,'angry']])}/>
    {t>=OUT&&bx<940&&<><C who="burglar" act={act} x={bx} y={G+(t<LAND?-0:26)} size={mix(258,312,full)} right={t>=GRAB-.1} t={t} hop={t<LAND?(G-fur[1])*(1-fly)+80*sin(PI*fly):t>RUN?step(t,20,16):0} flip={t<LAND?-420*fly:undefined} squash={.28*a(LAND,.26)} shadow={t>=LAND}/>
      {t>LAND+.1&&<Stink x={bx} y={G-120} t={t*1.4} k={t<GRAB?1:.8} n={3} w={110} h={80} s={.7}/>}</>}
    <Puff x={352} y={G+10} k={k(LAND,.5)} s={.8}/>{t>RUN&&seq(3).map(i=><Puff key={i} x={400+i*130} y={G+14} k={k(RUN+.2+i*.26,.45)} s={.45}/>)}
  </View>
}

// ── 選「洗哪裡」 ──
function Wash({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t)
  if(c==='牙'){
    // 牙齒刷得亮晶晶，可是一開口……大家全部被吹走
    const teeth:Point=on(BX,G,S,.47,.46,true),B=1.75,DONE=3.3,BLOW=4.25,brush=t>B&&t<DONE,sw=sin((t-B)*15)
    const gone=(i:number)=>k(BLOW+.22+i*.09,.62),back=(i:number)=>e(6.25+i*.12,.85),px=(x:number,i:number)=>t<6?x+(560*gone(i)**1.3):mix(x+330,x,back(i)),up=(i:number)=>t<6?150*sin(PI*Math.min(1,gone(i)*.8)):10*abs(sin(t*9+i)),spin=(i:number)=>t<6?430*gone(i):0
    const face=(i:number,first:[number,string][])=>t<BLOW+.22?poses(t,first):t<6.1?still('surprised'):poses(t,[[6.1,'sneak'],[7.05+i*.1,'dizzy'],[7.5,'stinky']])
    return <View q={shake(raw,HIT,p*.4)??shake(t,BLOW+.15,.8)} z={track(t,[[1.6,1],[2,1.2],[3.9,1.24],[4.2,1]])} x={track(t,[[1.6,400],[2,290],[3.9,290],[4.2,400]])} y={track(t,[[1.6,225],[2,215],[4.2,225]])}><Sick t={t}/>
      <Stinker t={t} act={poses(t,[[0,'laugh'],[1.1,'surprised'],[DONE+.05,'laugh'],[3.85,'smug'],[BLOW,'breath'],[5.4,'surprised'],[5.9,'laugh'],[7.4,'smug']])} r={brush?3*sw:0} squash={t>3.9&&t<BLOW?-.13*k(3.9,.35):.12*a(BLOW,.3)}/>
      {brush&&<><Pic name="🪥" x={teeth[0]+46+30*sw} y={teeth[1]+8} size={170} r={-38+5*sw}/>{seq(9).map(i=>{const u=(t*1.9+i*.37)%1;return <circle key={i} cx={teeth[0]-44+i*12+24*sw*u} cy={teeth[1]+10+(i%2?-1:1)*46*u} r={(8+i%3*6)*sin(PI*u)} fill="#fff" stroke="#a9d8ee" strokeWidth="3"/>})}</>}
      {t>DONE&&t<BLOW&&<><g transform={`translate(${teeth[0]} ${teeth[1]}) scale(${1+.08*sin(t*9)})`}><path d="M-46 -20Q0 -4 46 -20Q42 22 0 28Q-42 22 -46 -20Z" fill="#fff" stroke={ink} strokeWidth="5" strokeLinejoin="round"/><path d="M-24 -13V21M0 -9V26M24 -13V21" stroke="#b9cde0" strokeWidth="4"/></g><Spark x={teeth[0]} y={teeth[1]} t={t*1.4} k={1.5} r={64} n={5}/></>}
      <Gang t={t} boy={t<1.6?thrower(t,[]):face(0,[[1.6,'happy'],[DONE,'surprised'],[3.75,'laugh']])} dad={face(1,[[0,'stinky'],[1.7,'happy'],[DONE,'laugh']])} bun={face(2,[[0,'stinky'],[1.7,'happy'],[DONE+.1,'happy']])} x={[px(YX,0),px(DX,1),px(NX,2)]} hop={[up(0),up(1),up(2)]} r={[spin(0),spin(1),spin(2)]}/>
      <Fog from={mouth} to={[900,220]} k={k(BLOW+.03,.5)} t={t*1.8} w={230} o={1-e(5.5,.7)} colors={GREEN}/>
      <WordShot c={c} t={raw<HIT?raw:t} hand={HAND} target={teeth} rise={70}/>
    </View>
  }
  // 頭：洗髮精一擠，泡泡越來越多；大家衝上去搓，爸爸拿水管一沖，白的！
  const top:Point=[BX-4,104],FOAM=2.2,RUB=2.55,RINSE=4.25,POOF=5.2,foam=e(HIT+.1,.7)*(1-e(POOF,.15)),rub=t>RUB+.4&&t<RINSE,bx=track(t,[[RUB-.2,YX],[RUB+.4,362],[RINSE,362],[RINSE+.5,YX]]),nx=track(t,[[RUB-.1,NX],[RUB+.55,468],[RINSE,468],[RINSE+.55,NX]]),water=k(RINSE,.3)*(1-e(POOF+.05,.3)),hose:Point=[DX-92,250]
  return <View q={shake(raw,HIT,p*.4)??shake(t,POOF,.6)}><Sick t={t} gas={1-e(3.2,2)}/>
    {t>=POOF&&<Rays x={BX} y={220} t={t} k={e(POOF,.3)} color="#fff" o={.45}/>}
    {t<POOF?<Stinker t={t} act={poses(t,[[0,'laugh'],[1.1,'surprised'],[FOAM,'foam'],[RINSE,'surprised'],[4.5,'foam']])} smell={1-e(HIT+.1,.6)} r={rub?4*sin(t*17):t>RINSE?4*sin(t*44):0} squash={rub?.05*sin(t*17):0} size={S*(1+.06*foam)}/>:<C who="stinkking" act={poses(t,[[POOF,'clean'],[6.1,'cleanHappy'],[7,'clean']])} x={BX} size={S} right t={t} hop={bounce(t-POOF,60)} squash={-.3*a(POOF,.3)}/>}
    {foam>0&&<g fill="#fff" stroke="#a9d8ee" strokeWidth="4" opacity={t<FOAM?1:.95}>{seq(t<FOAM?16:12).map(i=>{const q=i*2.4,d=t<FOAM?1:1.12;return <circle key={i} cx={BX+cos(q)*(40+i%4*26)*d+5*sin(t*4+i)} cy={(t<FOAM?130:250)+sin(q)*(t<FOAM?38:110)*d+4*cos(t*3+i)} r={(22+i%3*12)*foam*(1+.12*sin(t*5+i))}/>})}</g>}
    <Bubbles x={BX+60} y={300} t={t*1.3} k={foam+.4*e(POOF,.4)} n={18} w={420} h={300}/>
    <Gang t={t} boy={t<RUB-.2?thrower(t,[[1.7,'laugh']]):poses(t,[[RUB-.2,'dash'],[RUB+.4,'push'],[RINSE,'flee'],[RINSE+.5,'laugh'],[POOF+.05,'surprised'],[6.2,'happy']])} bun={poses(t,[[0,'stinky'],[1.7,'happy'],[RUB-.1,'dash'],[RUB+.55,'push'],[RINSE,'flee'],[RINSE+.55,'laugh'],[POOF+.1,'surprised'],[6.3,'happy']])} dad={poses(t,[[0,'stinky'],[1.7,'surprised'],[2.8,'laugh'],[RINSE-.4,'push'],[POOF+.25,'surprised'],[6.4,'happy']])} x={[bx,DX,nx]} hop={[rub?22*abs(sin(t*9)):t>RUB-.2&&t<RINSE+.5?step(t,14):t>6.2?26*abs(sin(t*8)):0,t>6.4?14*abs(sin(t*7)):0,rub?24*abs(sin(t*10+1)):t>RUB-.2&&t<RINSE+.5?step(t+.2,16):t>6.3?24*abs(sin(t*8+1)):0]}/>
    {t>RINSE-.45&&t<POOF+.4&&<><path d={`M880 ${G+30}Q760 ${G+40} 720 ${G-60}T${hose[0]+16} ${hose[1]}`} stroke="#1f6f4a" strokeWidth="22" fill="none" strokeLinecap="round"/><path d={`M880 ${G+30}Q760 ${G+40} 720 ${G-60}T${hose[0]+16} ${hose[1]}`} stroke="#3fc07f" strokeWidth="13" fill="none" strokeLinecap="round"/></>}
    <Water from={hose} to={[BX+40,190]} k={water} t={t} power={.3+.5*p}/>
    <Puff x={BX} y={226} k={k(POOF-.05,.7)} s={1.9} color="#fff" edge="#a9d8ee"/><Spark x={BX} y={220} t={t} k={t>POOF?1.7:0} r={190} n={9}/>
    <WordShot c={c} t={raw<HIT?raw:t} hand={HAND} target={top} rise={-40}/>
  </View>
}

// ── 白白的大毛球 ──
const Ball=({t,act,x=BX,y=G,size=S,...q}:{t:number;act:Act;x?:number;y?:number;size?:number;hop?:number;r?:number;squash?:number;shadow?:boolean})=><C who="stinkking" act={act} x={x} y={y} size={size} right t={t} {...q}/>
function Clean({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),FLUFF=1.5,JUMP=3.05,HIT1=3.6,LAND=4.7,size=mix(S,500,e(FLUFF,.25)),up=(i:number)=>1-e(.2+i*.13,.5),u=k(JUMP,HIT1-JUMP),v=k(HIT1,LAND-HIT1)
  const jx=t<JUMP?YX:t<HIT1?mix(YX,400,u):mix(400,YX,v),jh=t<HIT1?90*u+90*sin(PI*u):t<LAND?90*(1-v)+300*sin(PI*v)*.9:0
  return <View q={shake(t,FLUFF,.3)}><Meadow t={t} droop={up} cover={1-e(.3,1)} sun="sun-happy"/><Rays x={BX} y={220} t={t} k={1-e(4.6,1)} color="#fff" o={.45}/>
    <Ball t={t} act={poses(t,[[0,'clean'],[FLUFF,'cleanHappy'],[2.7,'cleanLove'],[HIT1,'cleanHappy'],[5.2,'clean']])} size={size} hop={t>FLUFF&&t<2.7?18*abs(sin((t-FLUFF)*7)):0} squash={t<FLUFF?.05*sin(t*40)*e(.9,.4):-.12*a(FLUFF,.3)+.18*a(HIT1,.35)} r={t<FLUFF&&t>.9?5*sin(t*38):0}/>
    <Puff x={BX} y={210} k={k(FLUFF-.03,.55)} s={1.7} color="#fff" edge="#cfe0ee"/><Spark x={BX} y={210} t={t} k={1.6} r={210} n={9}/>
    {seq(12).map(i=>{const w=(t*.5+i*.37)%1;return t>FLUFF&&<path key={i} d="M0 0q7 -14 14 0q-7 12 -14 0z" fill="#fff" stroke="#cfe0ee" strokeWidth="2" transform={`translate(${BX+(i-6)*52+30*sin(w*7+i)} ${90+320*w}) rotate(${w*400}) scale(1.4)`} opacity={sin(PI*w)}/>})}
    <Gang t={t} boy={t<JUMP?poses(t,[[0,'happy'],[FLUFF,'surprised'],[2.2,'laugh']]):t<LAND?still(t<HIT1?'jump':'happy'):poses(t,[[LAND,'laugh'],[5.6,'point']])} dad={poses(t,[[0,'happy'],[FLUFF+.05,'surprised'],[2.4,'laugh'],[HIT1,'surprised'],[LAND,'laugh']])} bun={poses(t,[[0,'happy'],[FLUFF+.1,'surprised'],[2.5,'happy'],[HIT1,'surprised'],[LAND,'giggle']])} x={[jx,DX,NX]} hop={[jh+bounce(t-LAND,24),0,t>2.5&&t<3.5?22*abs(sin(t*8)):0]} r={[t>HIT1&&t<LAND?-360*v:0,0,0]}/>
    <Pop x={400} y={G-170} k={k(HIT1,.35)}/><Puff x={YX} y={G} k={k(LAND,.4)} s={.5}/>
    {[0,1].map(i=><g key={i} opacity={e(2.4+i*.4,.3)}><Pic name="prop:bird" x={mix(900,-80,k(2.4+i*.5,3.2))} y={80+i*46+10*sin(t*6+i)} size={64}/></g>)}
  </View>
}
const TUB=364, TBX=226, TBY=G+22, SOAK=330
/** 木頭浴缸：children 坐在裡面，前面的木板會擋住下半身。foam 泡泡滿出來多少 */
function Tub({t,x=TBX,y=TBY,size=TUB,foam=1,squash=0,hop=0,children}:{t:number;x?:number;y?:number;size?:number;foam?:number;squash?:number;hop?:number;children?:ReactNode}){
  const id=useId(),L=-size/2,T=-.94*size,tub=<image href="/props/bathtub.png" x={L} y={T} width={size} height={size}/>
  return <><ellipse cx={x} cy={y+2} rx={size*.46*(1-Math.min(.6,hop/500))} ry={size*.05} fill="#1d183844"/><g transform={`translate(${x} ${y-hop}) scale(${1+squash} ${1-squash})`}>{tub}{children}
    <defs><clipPath id={id}><path d={`M${L} ${T+.3*size}H${L+.05*size}Q${L+.12*size} ${T+.475*size} ${L+.5*size} ${T+.485*size}T${L+.95*size} ${T+.3*size}H${L+size}V${T+size}H${L}Z`}/></clipPath></defs><g clipPath={`url(#${id})`}>{tub}</g>
    {foam>0&&<g fill="#fff" stroke="#a9d8ee" strokeWidth="4">{seq(13).map(i=>{const u=i/12,q=PI*(1-u);return <circle key={i} cx={size*.43*cos(q)+3*sin(t*3+i)} cy={T+size*(.33+.15*sin(q))+4*sin(t*4+i*1.7)} r={(17+i%3*9)*foam}/>})}</g>}</g></>
}
/** 泡在裡面唱歌的大毛球 */
const Soaking=({t,act,sway=1,y=0}:{t:number;act:Act;sway?:number;y?:number})=><g transform={`translate(0 ${-TUB*.16-y}) rotate(${5*sway*sin(t*4)}) scale(-1 1)`}><image href={`/hero/stinkking/${act.pose}.png`} x={-SOAK/2} y={-.953*SOAK} width={SOAK} height={SOAK}/></g>
const Notes=({t,x,y,k=1}:{t:number;x:number;y:number;k?:number})=><>{seq(4).map(i=>{const u=(t*.6+i/4)%1;return <Pic key={i} name={i%2?'🎵':'🎶'} x={x+70+i*24+26*sin(u*8+i)} y={y-130*u} size={54*k*sin(PI*u)} r={14*sin(t*5+i)}/>})}</>
/** 頭上一坨泡泡，像帽子 */
const Suds=({x,y,k,t,s=1}:{x:number;y:number;k:number;t:number;s?:number})=>k<=0?null:<g fill="#fff" stroke="#a9d8ee" strokeWidth="4" transform={`translate(${x} ${y}) scale(${k*s})`}>{[[-30,0,22],[28,2,20],[0,-6,28],[-14,-26,20],[14,-28,18],[0,-46,15]].map(([a,b,r],i)=><circle key={i} cx={a} cy={b+2*sin(t*5+i)} r={r}/>)}</g>
function More({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),DROP=.5,LEAP=.95,IN=1.62,fall=k(.1,DROP-.1),u=k(LEAP,IN-LEAP),inTub=t>=IN,wave=e(IN,.6),gang=(d:number)=>poses(t,[[0,'laugh'],[DROP,'surprised'],[IN,'duck'],[2.2+d,'surprised'],[2.8+d,'laugh'],[4.3+d,'happy'],[5.4,'laugh']]),heads=[[YX-4,G-236],[DX-2,G-276],[NX-8,G-198]]
  return <View q={shake(t,DROP,.6)??shake(t,IN,.5)}><Meadow t={t}/>
    {inTub?<Tub t={t} foam={wave*(1+.1*sin(t*5))} squash={.14*a(IN,.3)}><Soaking t={t} act={poses(t,[[IN,'cleanHappy'],[2.6,'cleanLove'],[3.3,'cleanHappy'],[4.6,'clean'],[5.2,'cleanHappy']])} y={26*a(IN+.05,.4)}/></Tub>:
      <><Tub t={t} x={mix(TBX,TBX,u)} foam={0} hop={420*(1-fall*fall)+bounce(t-DROP,30)} squash={.16*a(DROP,.24)}/><Ball t={t} act={poses(t,[[0,'clean'],[DROP,'cleanLove'],[LEAP,'cleanHappy']])} x={track(t,[[0,BX],[.12,BX],[.42,430],[LEAP,430],[IN,TBX]])} size={t<LEAP?mix(500,400,e(0,.4)):mix(400,340,u)} hop={t<LEAP?40*a(.12,.34):250*sin(PI*Math.min(1,u*.86))}/></>}
    {/* 水噴出來，每個人頭上都多了一頂泡泡帽 */}
    {t>IN&&t<2.7&&seq(22).map(i=>{const v=k(IN+i%4*.04,.95),q=-PI*(.06+.88*((i*.618)%1));return v>0&&v<1&&<circle key={i} cx={TBX+cos(q)*(330+i%5*50)*v} cy={G-190+sin(q)*260*v+420*v*v} r={(10+i%4*7)*(1-v*.4)} fill={i%2?'#fff':'#bfe9ff'} stroke="#6fbfe6" strokeWidth="3"/>})}
    <Gang t={t} boy={gang(0)} dad={gang(.12)} bun={gang(.24)} hop={[30*a(DROP,.3)+(t>2.9?16*abs(sin(t*6)):0),24*a(DROP,.3)+(t>3?12*abs(sin(t*6+1)):0),30*a(DROP,.3)+(t>3.1?18*abs(sin(t*6+2)):0)]}/>
    {t>2.3&&heads.map(([x,y],i)=><Suds key={i} x={x} y={y-(t>2.9?[16*abs(sin(t*6)),12*abs(sin(t*6+1)),18*abs(sin(t*6+2))][i]:0)} t={t} k={e(2.25+i*.1,.25)} s={.95}/>)}
    <Bubbles x={400} y={400} t={t} k={wave} n={22} w={760} h={380}/>{t>2.5&&<Notes t={t} x={TBX+40} y={170} k={e(2.5,.4)}/>}
    <Puff x={430} y={G} k={k(.42,.4)} s={.6}/><Shards x={TBX} y={G+14} k={k(DROP,.6)} n={10} reach={190} color="#8a6b3a" size={13}/>
  </View>
}

// ── 換大家排隊、大家臭了 ──
const LINE=[452,556,652,748]
function Line({t,acts,smell,hop=[0,0,0,0],x=LINE,skip=false}:{t:number;acts:Act[];smell:(i:number)=>number;hop?:number[];x?:number[];skip?:boolean}){
  const who=['yang','eric','bunny','bigfoot'],size=[230,264,204,262]
  return <>{skip?null:[3,2,1,0].map(i=><g key={i}><C who={who[i]} act={acts[i]} x={x[i]} size={size[i]} t={t} hop={hop[i]}/>{smell(i)>0&&<><Stink x={x[i]} y={G-size[i]*.62} t={t+i} k={smell(i)} n={3} w={100} h={84} s={.72}/><Flies x={x[i]} y={G-size[i]*.9} t={t+i*3} n={1+i%2} r={44} s={26}/></>}</g>)}</>
}
function Queue({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),smell=(i:number)=>e(1.9+[.5,0,.9,1.3][i],.5),far=e(0,.6)
  const acts=[poses(t,[[0,'laugh'],[.6,'wait'],[1.6,'yawn'],[2.4,'surprised'],[3.2,'stinky'],[4.6,'cry'],[5.4,'stinky']]),poses(t,[[0,'laugh'],[.7,'wait'],[1.9,'surprised'],[2.6,'smug'],[3.4,'stinky'],[4.7,'wait'],[5.5,'tired']]),poses(t,[[0,'laugh'],[.8,'wait'],[2.1,'stinky'],[3.2,'surprised'],[3.8,'stinky'],[4.8,'angry'],[5.6,'stinky']]),poses(t,[[0,'walk'],[.9,'wait'],[2.3,'stinky'],[3.4,'blush'],[4.4,'stinky'],[5.3,'tired']])]
  return <View><Meadow t={t} sun="" droop={(i)=>i>3?e(3.4+i*.12,.5):0} gas={.5*e(2.6,1.6)}/>
    {/* 太陽從這頭走到那頭：他洗了好久好久 */}
    <Pic name={t<3.4?'prop:sun-happy':'prop:sun-shock'} x={track(t,[[0,690],[1,690],[5,452]])} y={84-22*sin(PI*k(1,4))} size={116} r={t*20}/>
    <Tub t={t} foam={1+.1*sin(t*5)}><Soaking t={t} act={cycle(t,.8,['cleanHappy','cleanLove','cleanHappy','clean'])}/></Tub><Notes t={t} x={TBX+40} y={150}/><Bubbles x={TBX+30} y={260} t={t} n={12} w={360} h={220}/>
    <Line t={t} acts={acts} smell={smell} x={[mix(YX,LINE[0],far),mix(DX,LINE[1],far),mix(NX,LINE[2],far),mix(980,LINE[3],e(0,.9))]} hop={[t<.6?step(t,12):t>4.6&&t<5.4?0:0,t<.7?step(t+.1,12):18*a(4.7,.25)+18*a(5,.25),t<.8?step(t+.2,12):0,t<.9?step(t,16):0]}/>
    {[1.9,2.4,2.8,3.2].map((at,i)=><Puff key={i} x={[LINE[1],LINE[0],LINE[2],LINE[3]][i]} y={G-120} k={k(at,.6)} s={.9} color="#dfe88e" edge="#8b9a1c"/>)}
  </View>
}

// ── 最後：大毛球最愛什麼 ──
function Last({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),hand:Point=[LINE[0]-40,166],ball:Point=[TBX+6,190],stay=(more:(i:number)=>[number,string][])=>[0,1,2,3].map(i=>poses(t,[...(i===0?[[0,'stinky'],[.32,'know'],[.62,'lift'],[1,'throw']]:[[0,i===1?'tired':'stinky']]) as [number,string][],...more(i)]))
  if(c==='抱'){
    // 大家衝上去抱，全部陷進毛裡，只剩腳在外面踢呀踢
    const LEAP=1.75,LAND=2.4,u=k(LEAP,LAND-LEAP),CX=400,BIG=mix(400,424+30*p,e(LAND,.3)),GO=[2.7,2.95,3.2,3.5],END=[.48,.48,.46,.52]
    const spot:[number,number,number][]=[[CX-138,262,100],[CX+144,274,-100],[CX-84,116,150],[CX+92,122,-146]],size=[230,264,204,262],who=['yang','eric','bunny','bigfoot'],inFur=t>4.05
    const act=t<LEAP?cycle(t,.8,['cleanHappy','cleanLove']):poses(t,[[LEAP,'cleanHappy'],[4,'cleanLove'],[6.2,'cleanHappy'],[7,'cleanLove']])
    return <View q={shake(raw,HIT,p*.3)??shake(t,LAND,.6)} z={track(t,[[3.6,1],[4.4,1.08]])} x={400} y={track(t,[[3.6,225],[4.4,222]])}><Meadow t={t} droop={i=>i>3?1-e(4.4+i*.1,.5):0} gas={.5*(1-e(2.4,1))}/>{t>4&&<Rays x={CX} y={230} t={t} k={e(4,.5)} color="#ffd3e4" o={.5}/>}
      <Tub t={t} foam={1}>{t<LEAP&&<Soaking t={t} act={act}/>}</Tub>
      {/* 陷進毛裡：人畫在毛球後面，只有外面那一截看得到 */}
      {seq(4).map(i=>{const v=k(GO[i],END[i]),w=v*v*(3-2*v),[sx,sy,sr]=spot[i],kick=v>=1?9*sin(t*(11+i)+i):0
        return t<GO[i]?<C key={i} who={who[i]} act={i===0?poses(t,[[0,'stinky'],[.32,'know'],[.62,'lift'],[1,'throw'],[1.7,'happy']]):poses(t,[[0,i===1?'tired':'stinky'],[LAND+i*.05,'happy']])} x={LINE[i]+(t>LAND?46*e(LAND,.3):0)} size={size[i]} t={t} hop={36*a(LAND,.3)}/>:
          v<1?<C key={i} who={who[i]} act={still('hug')} x={mix(LINE[i]+46,sx,w)} size={size[i]} t={t} hop={(G-sy)*w+110*sin(PI*v)} r={sr*w*.6} shadow={false}/>:
          <g key={i} transform={`translate(${sx} ${sy}) rotate(${sr+kick})`}><image href={`/hero/${who[i]}/${i===3?'walk':'dash'}.png`} x={-size[i]/2} y={-.62*size[i]} width={size[i]} height={size[i]}/></g>})}
      {t>=LEAP&&<Ball t={t} act={act} x={mix(TBX,CX,u)} y={G+6} size={BIG} hop={t<LAND?60*(1-u)+190*sin(PI*u):0} squash={.24*a(LAND,.3)+GO.reduce((m,g,i)=>m+.13*a(g+END[i]-.05,.3),0)+(inFur?.025*sin(t*7):0)}/>}
      {GO.map((g,i)=><Puff key={g} x={spot[i][0]} y={spot[i][1]} k={k(g+END[i]-.05,.5)} s={.8} color="#fff" edge="#cfe0ee"/>)}<Puff x={CX} y={G} k={k(LAND,.5)} s={1.4} color="#fff" edge="#cfe0ee"/>
      <Hearts x={CX} y={190} t={t} k={e(4.2,.4)*1.2} n={8} w={680}/>
      <WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={ball} rise={70}/>
    </View>
  }
  if(c==='蝶'){
    // 一隻、兩隻、好多隻停在頭上，一起拍翅膀，把他從浴缸裡拉上天
    const LIFT=4.5,up=e(LIFT,3.2),rise=t<LIFT?6*sin(t*3):0,N=11,bx=TBX+(14+44*sin((t-LIFT)*1.7))*up,by=132*up,big=mix(SOAK,250,up),flap=(i:number)=>.55+.45*abs(sin(t*13+i))
    const head=(i:number):Point=>{const q=PI*(1.06-i*(1.12/(N-1)));return [bx+cos(q)*(96+i%2*30)*big/SOAK,G-38-by-.576*big-sin(q)*(70+i%2*34)*big/SOAK-rise]}
    return <View q={shake(raw,HIT,p*.3)}><Meadow t={t} droop={i=>i>3?1-e(3.4+i*.1,.5):0} gas={.5*(1-e(2.2,1.2))}/>
      <Tub t={t} foam={1}>{t<LIFT&&<Soaking t={t} act={t<1.6?cycle(t,.8,['cleanHappy','cleanLove']):poses(t,[[1.6,'clean'],[2.3,'cleanLove'],[3.4,'cleanHappy']])} sway={.6}/>}</Tub>
      <Line t={t} acts={stay(i=>[[1.8+i*.1,'surprised'],[2.8+i*.1,'happy'],[LIFT+.1,'surprised'],[5.6+i*.1,i%2?'wave':'happy']])} smell={i=>1-e(2+i*.1,.8)} hop={[0,1,2,3].map(i=>t>5.6?18*abs(sin(t*7+i)):0)}/>
      {t>=LIFT&&<><Ball t={t} act={poses(t,[[LIFT,'cleanHappy'],[6.2,'cleanLove'],[7,'cleanHappy']])} x={bx} y={G-TUB*.16+20-by} size={big} r={7*sin(t*3)} shadow={false}/>{seq(9).map(i=>{const u=(t*1.1+i*.37)%1;return <circle key={i} cx={bx-60+i*15} cy={G-60-by+90*u} r={(9+i%3*5)*(1-u*.4)} fill="#dff6ff" stroke="#7fc4e8" strokeWidth="3" opacity={(1-u)*(1-e(6.6,.6))}/>})}</>}
      {seq(N).map(i=>{const at=1.55+i*.23,u=e(at,.75),from:Point=[i%2?-80:880,[40,220,120,300,20][i%5]],h=head(i),x=mix(from[0],h[0],u)+(u<1?30*sin(t*5+i):0),y=mix(from[1],h[1],u)+(u<1?34*sin(t*6+i*2):3*sin(t*9+i))
        return t>at&&<Pic key={i} name={u<1?'prop:butterfly-side':'prop:butterfly'} x={x} y={y} size={u<1?84:88*big/SOAK+6} w={flap(i)} flip={u<1&&i%2===1} r={u<1?0:(i-(N-1)/2)*7}/>})}
      <Pop x={ball[0]} y={110} k={k(HIT,.35)} color="#ffb02e"/><WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={[ball[0],116]} rise={0}/>
    </View>
  }
  // 土：看到泥巴就忍不住。撲通一聲，白的又變臭臭的，大家一個一個昏倒
  const MUD=400,LEAP=2.35,LAND=3,DIRT=3.3,u=k(LEAP,LAND-LEAP),FALL=[4.5,4.72,4.94,5.16]
  return <View q={shake(raw,HIT,p*.5)??shake(t,LAND,.9)??FALL.map(f=>shake(t,f+.16,.25)).find(Boolean)}><Meadow t={t} droop={i=>i>3?1:e(4+i*.12,.4)} gas={mix(.5,1,e(3.4,.6))}/>
    <Tub t={t} foam={1}>{t<LEAP&&<Soaking t={t} act={t<1.6?cycle(t,.8,['cleanHappy','cleanLove']):poses(t,[[1.6,'clean'],[1.95,'cleanLove']])} sway={t>1.9?1.6:1}/>}</Tub>
    {t>=HIT&&<Pic name="prop:mud" x={MUD} y={G+8} size={(250+70*p)*e(HIT,.25)*(1+.35*e(LAND,.2))} h={.5}/>}
    <Line t={t} acts={stay(i=>[[1.7+i*.08,'surprised'],[LAND,'duck'],[3.6+i*.05,'surprised'],[4.1+i*.06,'stinky'],[FALL[i],'dizzy'],[FALL[i]+.2,i===3?'dizzy':'flat']])} smell={i=>1-e(1.7+i*.1,.4)+(t>5.4?e(5.4,.5):0)} x={LINE.map((x,i)=>x+[62,46,28,14][i]*e(1.9,.4))} hop={FALL.map(f=>24*a(f,.2)+30*a(LAND,.3))}/>
    {t>=LEAP&&t<DIRT&&<Ball t={t} act={poses(t,[[LEAP,'cleanHappy']])} x={mix(TBX,MUD-60,u)} size={mix(340,400,u)} hop={60*(1-u)+220*sin(PI*u)} squash={.34*a(LAND,.3)}/>}
    {t>=DIRT&&<Stinker t={t} act={poses(t,[[DIRT,'happy'],[4.2,'armpit'],[5.4,'laugh'],[6.3,'happy'],[7,'laugh']])} x={MUD-60} size={400} hop={bounce(t-DIRT,60)+(t>6.3&&t<7?22*abs(sin(t*9)):0)} squash={-.14*a(DIRT,.3)}/>}
    <Puff x={MUD-60} y={250} k={k(DIRT-.06,.65)} s={1.7} color="#a8753f" edge="#6b431c"/><Shards x={MUD-40} y={G-10} k={k(LAND,.9)} n={24} reach={380} color="#8a5a2c" size={18}/>
    {t>4.2&&<Fog from={on(MUD-60,G,400,.61,.47,true)} to={[800,180]} k={e(4.2,.6)} t={t*1.3} w={150} o={1-e(5.6,.6)} colors={GREEN}/>}
    {FALL.map((f,i)=>t>f+.3&&<Dizzy key={f} x={LINE[i]+20} y={i===3?G-250:G-120} t={t+i} r={36} k={.8}/>)}
    <Pop x={MUD} y={G-20} k={k(HIT,.35)} color="#d9a25e"/><WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={[MUD,G-70]} rise={90}/>
  </View>
}

export const reels:Reel[]=[kingReel('stinky','臭臭魔王',{smell:Smell,come:Come,down:Down,hit:Hit,foot:Foot,call:Call,things:Things,thief:Thief,wash:Wash,clean:Clean,more:More,queue:Queue,last:Last},cheer)]
