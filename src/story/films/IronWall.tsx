import {useId,type ReactNode} from 'react'
import {Flame,PI,Pop,Zzz,abs,cos,ink,seq,sin,timing,type Point,type Reel,type Shot} from './ReelKit'
import {GROUND as G,Impact,Speed,Tile,mix,poses,shake,stop,track} from './CrewKit'
import {Backdrop,Bolt,C,Confetti,Dark,Dizzy,HIT,Hearts,NameSlam,Peak,Pic,Puff,Puffy,Rays,Shards,Spark,Stand,Steam,View,WordShot,bounce,cycle,kingReel,lerp,on,repeat,step,still} from './KingKit'
import {Img} from '../../anim/Tinted'
import {cheer} from '../../lib/sfx'

// 《鐵甲魔王》：打不壞，因為裡面有一隻小小的蟲在開。魔王在左邊（面向右），楊捷睿、忍者、大力士、石頭人在右邊排一排。

const S=430, IX=212, HOME=[478,566,660,752], SIZE=[228,222,292,284], WHO=['yang','shinobi','strongman','golem']
type Act={pose:string;since:number}
const King=({t,act,x=IX,y=G,size=S,...q}:{t:number;act:Act;x?:number;y?:number;size?:number;hop?:number;r?:number;squash?:number;flip?:number;right?:boolean;shadow?:boolean})=><C who="ironking" act={act} x={x} y={y} size={size} right t={t} {...q}/>
function Gang({t,acts,x=HOME,hop=[0,0,0,0],r=[0,0,0,0],right=[false,false,false,false],skip=[],order=[3,2,1,0]}:{t:number;acts:Act[];x?:number[];hop?:number[];r?:number[];right?:boolean[];skip?:number[];order?:number[]}){
  return <>{order.map(i=>!skip.includes(i)&&<C key={i} who={WHO[i]} act={acts[i]} x={x[i]} size={SIZE[i]} t={t} hop={hop[i]} r={r[i]} right={right[i]}/>)}</>
}
/** 四個人前後差一點點做同一件事 */
const all=(t:number,keys:[number,string][],late=.08)=>[0,1,2,3].map(i=>poses(t,keys.map(([at,p]):[number,string]=>[at<=0?0:at+i*late,p])))
const BELLY:Point=[IX+74,262], DOOR:Point=on(IX,G,S,.46,.68,true)

/** 練功場：木頭圍牆、沙地、後面有山。rise 是鏡頭往天上抬多高 */
function Yard({t,scroll=0,rise=0,dusk=0,dummy=true}:{t:number;scroll?:number;rise?:number;dusk?:number;dummy?:boolean}){
  const id=useId()
  return <g transform={`translate(0 ${rise})`}><Backdrop stops={['#79c6ff','#d5f0ff','#ffedcc']}/>
    {rise>0&&<><defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="#1a1545"/><stop offset=".55" stopColor="#35307f"/><stop offset="1" stopColor="#79c6ff"/></linearGradient></defs><rect x="-140" y="-1180" width="1080" height="1070" fill={`url(#${id})`}/>{seq(46).map(i=><circle key={i} cx={i*191%820-10} cy={-1100+i*67%760} r={2+i%3} fill="#fff6cf" opacity={.6+.35*sin(t*2+i)}/>)}</>}
    {seq(4).map(i=><Puffy key={i} x={(i*280+t*7+scroll*.12)%1120-140+((i*280+t*7+scroll*.12)%1120<0?1120:0)} y={62+i%2*48} s={.8+i%3*.2}/>)}
    {repeat(scroll*.3,290,(x,i)=><Peak x={x+80} y={330} w={320+i%3*60} h={150+i%4*34} color={['#b9a6d9','#a795cf','#c7b3e0'][i%3]}/>)}
    {repeat(scroll*.8,62,(x,i)=><path d={`M${x} 352V${250+i%3*7}l27 -20l27 20V352Z`} fill={i%2?'#cf9657':'#c78b4c'} stroke="#7d4d25" strokeWidth="5" strokeLinejoin="round"/>)}
    <path d="M-140 284H940M-140 330H940" stroke="#9a6334" strokeWidth="13"/>
    <rect x="-140" y="348" width="1080" height="260" fill="#f0cf92"/><path d="M-140 348H940" stroke="#b98a4a" strokeWidth="6"/>
    {repeat(scroll,150,(x,i)=><path d={`M${x} ${380+i%3*20}q18 -9 36 0M${x+70} ${404+i%2*22}h22`} stroke="#d3a75f" strokeWidth="6" strokeLinecap="round" fill="none"/>)}
    {dummy&&scroll===0&&<image href="/props/target.png" x="8" y="222" width="150" height="150"/>}
    {dusk>0&&<rect x="-140" y="-120" width="1080" height="700" fill="#241145" opacity={.55*dusk}/>}</g>
}
/** 金屬敲到的聲波：一圈一圈往外 */
const Clang=({x,y,k,power=1}:{x:number;y:number;k:number;power?:number})=>k<=0||k>=1?null:<g fill="none" stroke="#fff3a6" strokeWidth={11*(1-k)}>{[0,.22,.44].map(d=>{const u=k-d;return u>0&&<circle key={d} cx={x} cy={y} r={40+260*u*power} opacity={1-k}/>})}</g>

// ── 什麼聲音這麼大 ──
const Weight=({x,y,size=250,r=0}:{x:number;y:number;size?:number;r?:number})=><g transform={`translate(${x} ${y}) rotate(${r})`}><image href="/props/barbell.png" x={-size/2} y={-.79*size} width={size} height={size}/></g>
function Sound({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),BOOM=[.95,1.75,2.55,3.5],HARD=[8,20,40,64],DROP=3.62,jump=(d:number,m=1)=>BOOM.reduce((s,b,i)=>s+HARD[i]*m*a(b+d,.24+.03*i),0)
  const last=BOOM.reduce((m,b)=>t>=b?b:m,-9),cup:Point=[236,336-jump(0,.9)],spill=e(2.55,.2),crushed=t>=DROP&&t<4.55,cx=HOME[2]
  const shadow=e(3.75,1.3),listen:[number,string][]=[[0,'happy'],[.95,'surprised'],[1.35,'listen'],[2.55,'surprised'],[3.1,'listen'],[3.5,'surprised'],[4.4,'scared']]
  const acts=all(t,listen); if(t<.75)acts[1]=poses(t,[[0,'throw'],[.55,'happy']]); if(t<.95)acts[3]=cycle(t,.42,['lift','idle'])
  acts[2]=crushed?{pose:'crushed',since:t-DROP}:t<DROP?poses(t,[[0,'lift'],[.95,'strain'],[1.75,'lift'],[2.55,'strain']]):poses(t,[[4.55,'surprised'],[4.9,'scared']])
  return <View q={BOOM.map((b,i)=>shake(t,b,.15+.25*i)).find(Boolean)} z={track(t,[[1.2,1],[1.5,2.15],[2.28,2.15],[2.55,1]])} x={track(t,[[1.2,400],[1.5,238],[2.28,238],[2.55,400]])} y={track(t,[[1.2,225],[1.5,330],[2.28,330],[2.55,225]])}><Yard t={t}/>
    {/* 忍者在丟星 */}
    {t<.95&&(t<.42?<Pic name="⭐" x={mix(HOME[1]-60,84,k(.12,.3))} y={mix(230,290,k(.12,.3))} size={50} r={t*1400}/>:null)}{t>=.42&&<Pic name="⭐" x={84} y={286} size={44} r={-14}/>}<Pop x={84} y={286} k={k(.42,.3)}/>
    {/* 茶杯裡的水先開始抖 */}
    <g strokeLinejoin="round"><path d="M176 356H296L286 448H186Z" fill="#b7773b" stroke="#6f4119" strokeWidth="6"/><path d="M160 340H312V362H160Z" fill="#d8954f" stroke="#6f4119" strokeWidth="6"/></g>
    <g transform={`translate(${cup[0]} ${cup[1]}) rotate(${spill*(t>2.55&&t<3.4?10*sin(t*20):0)})`}><path d="M-40 -38Q-38 4 -16 4H16Q38 4 40 -38Z" fill="#fff" stroke={ink} strokeWidth="5"/><path d="M-30 -20Q-26 -8 -20 -4" stroke="#9cc8ff" strokeWidth="5" fill="none" strokeLinecap="round"/><ellipse cy="-38" rx="40" ry="13" fill="#9ed36c" stroke={ink} strokeWidth="5"/>
      {[0,.16,.32].map(d=>{const u=k(last+d,.6);return u>0&&u<1&&<ellipse key={d} cy="-38" rx={36*u} ry={11*u} fill="none" stroke="#f3ffd9" strokeWidth="4" opacity={1-u}/>})}</g>
    {t>1.75&&seq(6).map(i=>{const u=k(1.77+i%3*.03,.5),v=k(2.57+i%2*.04,.6);return [u,v].map((w,j)=>w>0&&w<1&&<circle key={i+'-'+j} cx={236+(i-2.5)*(14+j*10)*w*1.6} cy={296-(40+j*46)*4*w*(1-w)*(1+i%3*.3)+20*w} r={5+i%2*2} fill="#9ed36c" stroke="#5a8f33" strokeWidth="2"/>)})}
    <Gang t={t} acts={acts} hop={[jump(0),jump(.03),crushed?0:jump(.05,.7),jump(.07,.8)]}/>
    {t<DROP+.1?<Weight x={cx} y={G-222-jump(0,1.5)+(t>3.5?230*k(3.52,.14)**2:0)} r={3*sin(t*9)}/>:<Weight x={mix(cx,cx+26,e(4.5,.3))} y={mix(G-42,G+34,e(4.45,.3))-bounce(t-DROP,20)-60*a(4.45,.3)} r={mix(0,-6,e(4.45,.3))}/>}
    <Impact x={cx} y={G-60} k={k(DROP,.35)} power={.5}/><Dizzy x={cx-60} y={G-90} t={t} k={crushed?.8:0}/>
    {/* 一片好大的影子蓋過來 */}
    {shadow>0&&<g opacity={.5*shadow}><Dark k={1} tint={[.02,.01,.08]}><Img href="/hero/ironking/idle.png" x={-820+shadow*660} y={-70} size={660}/></Dark></g>}
  </View>
}
function Come({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),STEP=[.45,1.1,1.75],NAME=2.3,PUNCH=4.05,x=track(t,[[0,-92],[.2,-92],[.45,-26],[.82,-26],[1.1,96],[1.48,96],[1.75,IX]]),land=(m:number,d=.3)=>STEP.reduce((s,b)=>s+m*a(b,d),0)
  const blow=30*e(PUNCH+.12,.2)*(1-e(5.3,.4)),gang=all(t,[[0,'scared'],[1.75,'surprised'],[3.1,'scared'],[PUNCH+.06,'duck'],[5.35,'scared']],.05)
  return <View q={STEP.map(b=>shake(t,b,.8)).find(Boolean)??shake(t,PUNCH+.1,.9)} z={track(t,[[0,1.95],[1.75,1.95],[2.2,1]])} x={track(t,[[0,190],[1.1,230],[1.75,IX+30],[2.2,400]])} y={track(t,[[0,350],[.95,345],[1.7,140],[2.2,225]])}><Yard t={t}/>
    {t>1.7&&<Rays x={IX} y={210} t={t} k={e(1.7,.3)*(1-e(4.6,.5))} color="#ff8a6a" o={.32}/>}
    <King t={t} act={poses(t,[[0,'walk'],[1.75,'angry'],[NAME,'laugh'],[3.1,'smug'],[3.7,'stompBig'],[PUNCH,'punchBig'],[4.75,'smug'],[5.5,'laugh']])} x={x+(t>=PUNCH&&t<4.75?30:0)} hop={STEP.reduce((s,b)=>s+54*a(b-.3,.3),0)} squash={land(.14,.24)+.1*a(PUNCH,.25)}/>
    {STEP.map(b=><Shards key={b} x={track(b,[[.45,-26],[1.1,96],[1.75,IX]])+50} y={G} k={k(b,.6)} n={9} reach={170} color="#c79a55" size={14}/>)}
    <Gang t={t} acts={gang} x={HOME.map(h=>h+blow)} hop={[land(34),land(38),land(24),land(26)]} r={HOME.map(()=>blow*.35)}/>
    {/* 名字砸下來，他一拳打碎 */}
    {t<PUNCH+.1?<NameSlam text="鐵甲魔王" t={t} at={NAME} x={566} y={86} size={94} color="#5b4fa8"/>:[...'鐵甲魔王'].map((c,i)=>{const u=k(PUNCH+.1+i*.05,.95);return u<1&&<Tile key={i} char={c} x={411+i*103+(180+i*60)*u} y={86-210*u+360*u*u} size={94*(1-.2*u)} r={(i%2?1:-1)*(420+i*90)*u} color="#5b4fa8"/>})}
    <Impact x={452} y={150} k={k(PUNCH+.08,.4)} power={1}/><Speed t={t} k={e(PUNCH+.05,.1)*(1-e(4.6,.3))} dir={1}/><Pop x={IX+16} y={132} k={k(1.9,.4)} color="#ff5a4a"/>
  </View>
}
/** 腫起來的大手 */
const BigHand=({x,y,s=1,r=0,t}:{x:number;y:number;s?:number;r?:number;t:number})=><g transform={`translate(${x} ${y}) rotate(${r}) scale(${s*(1+.12*sin(t*11))})`} strokeLinejoin="round" strokeLinecap="round"><path d="M-34 20C-58 6 -62 -22 -44 -28C-50 -56 -20 -60 -16 -40C-12 -66 18 -64 16 -38C28 -58 52 -46 42 -22C62 -20 60 2 44 8C48 40 22 50 0 48C-18 48 -32 40 -34 20Z" fill="#ff6a5a" stroke={ink} strokeWidth="6"/><path d="M-20 -30L-14 -8M10 -30L8 -8M30 -16L24 0" stroke="#c22f33" strokeWidth="5"/><ellipse cx="-16" cy="-2" rx="9" ry="6" fill="#ffb0a0"/>{seq(5).map(i=>{const q=-PI*(.1+i*.2);return <path key={i} d={`M${cos(q)*70} ${sin(q)*66-6}L${cos(q)*(88+6*sin(t*11))} ${sin(q)*(84+6*sin(t*11))-6}`} stroke="#ffde4a" strokeWidth="7"/>})}</g>
function Hurt({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),PUNCH=1.72,OUCH=2.55,BACK=4.75,ring=(t>PUNCH?1:0)*(1-e(PUNCH+.35,.7)),x=track(t,[[0,HOME[2]],[.62,HOME[2]],[1.2,470],[1.55,486],[PUNCH,424],[BACK,424],[5.55,HOME[2]]])
  const act=poses(t,[[0,'flex'],[.62,'dash'],[1.2,'strain'],[PUNCH-.05,'push'],[OUCH-.1,'surprised'],[OUCH+.3,'cry'],[3.55,'blow'],[4.15,'cry'],[BACK,'flee'],[5.6,'tired']]),hand:Point=t<OUCH+.3?on(x,G,292,.2,.62):t>3.55&&t<4.15?on(x,G,292,.28,.36):on(x,G,292,.1,.76)
  return <View q={shake(t,PUNCH,.7)} z={track(t,[[1,1],[1.6,1.1],[2.4,1.1],[2.8,1.16],[4.4,1.16],[4.9,1]])} x={track(t,[[1,400],[1.6,360],[4.4,380],[4.9,400]])} y={track(t,[[1,225],[1.6,240],[4.9,225]])}><Yard t={t}/>
    <King t={t} act={poses(t,[[0,'smug'],[1,'idle'],[PUNCH+.7,'smug'],[2.9,'laugh'],[4.1,'point'],[4.9,'laugh']])} r={1.4*ring*sin(t*70)}/>
    <Gang t={t} skip={[2]} acts={[poses(t,[[0,'happy'],[1.2,'laugh'],[PUNCH,'surprised'],[2.8,'scared'],[BACK+.5,'surprised']]),poses(t,[[0,'happy'],[PUNCH,'surprised'],[2.9,'cry'],[BACK+.4,'surprised']]),still('idle'),poses(t,[[0,'happy'],[PUNCH,'surprised'],[3,'scared'],[BACK+.6,'ponder']])]} x={[HOME[0]+52*e(.5,.4)*(1-e(BACK,.6)),HOME[1]+46*e(.5,.4)*(1-e(BACK,.6)),0,HOME[3]]} hop={[24*a(PUNCH,.3),26*a(PUNCH,.3),0,18*a(PUNCH,.3)]}/>
    <C who="strongman" act={act} x={x+9*ring*sin(t*78)} size={292} t={t} hop={t>.62&&t<1.2||t>BACK&&t<5.55?step(t,16):0} squash={.05*ring*sin(t*60)}/>
    {t>OUCH&&<BigHand x={hand[0]} y={hand[1]} t={t} s={1.02*e(OUCH,.3)*(1-.5*e(BACK,.6))} r={-12}/>}
    <Impact x={BELLY[0]+26} y={BELLY[1]-6} k={k(PUNCH,.4)} power={.7}/><Clang x={BELLY[0]+16} y={BELLY[1]} k={k(PUNCH+.02,1.1)}/><Clang x={IX+26} y={270} k={k(3.05,.6)} power={.5}/><Clang x={IX+26} y={270} k={k(3.55,.6)} power={.5}/>
    {t>3.6&&t<4.15&&<Steam x={hand[0]} y={hand[1]-40} t={t*1.6} n={3} s={.7}/>}
  </View>
}

// ── 選「丟什麼打他」 ──
/** 丟東西那一頁大家等著的樣子 */
const waiting=(t:number,more:((i:number)=>[number,string][]))=>[0,1,2,3].map(i=>poses(t,[[0,['angry','idle','tired','idle'][i]],...more(i)]))
function Throw({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t)
  if(c==='星'){
    // 星彈回來，在忍者身邊釘了一圈；最後一顆最大的回來，他變成星了
    const N=10,PIN=(i:number)=>1.85+i*.055,BIG=4.55,GOT=5,BACK=6.75,aside=e(1.62,.25)*(1-e(6.6,.6)),NX=HOME[1]+6,spot=(i:number):Point=>{const q=PI*(1.17-i*1.34/(N-1));return [NX+cos(q)*88,G-104-sin(q)*122]},off=k(6.2,.5)
    const star=(i:number)=>{const u=k(HIT+.03+i*.02,PIN(i)-HIT-.03+.1),p0=lerp(BELLY,spot(i),u);return <Pic key={i} name="⭐" x={p0[0]} y={p0[1]-120*sin(PI*u)*(i%2?1:.4)+off*off*200} size={56*(1-off)} r={u<1?900*u:i*36+3*sin(t*3+i)}/>}
    const u=k(BIG,GOT-BIG),asStar=t>=GOT&&t<BACK
    const acts=waiting(t,i=>i===1?[[.32,'know'],[.62,'lift'],[1,'throw'],[1.62,'surprised'],[1.9,'frozen'],[3.35,'ponder'],[3.8,'happy'],[BIG+.05,'surprised'],[BACK,'dizzy'],[7.4,'idle']]:[[.4,'happy'],[HIT+.05,'surprised'],[1.75,'duck'],[2.9,'surprised'],[3.6+i*.05,'laugh'],[GOT,'surprised'],[GOT+.5,'laugh'],[7.2+i*.04,['angry','idle','tired','idle'][i]]])
    return <View q={shake(raw,HIT,p*.6)??shake(t,GOT,.4)}><Yard t={t}/>
      <King t={t} act={poses(t,[[0,'smug'],[1.75,'laugh'],[3.3,'point'],[4.3,'smug'],[GOT+.2,'laugh'],[7.2,'smug']])} squash={.04*a(HIT,.3)}/>
      {t>HIT&&seq(N).map(i=>t>=PIN(i)+.1&&star(i))}
      <Gang t={t} skip={asStar?[1]:[]} acts={acts} x={[HOME[0]-46*aside,NX-6*(1-aside),HOME[2]+40*aside,HOME[3]+16*aside]}/>
      {t>HIT&&seq(N).map(i=>t<PIN(i)+.1&&star(i))}{seq(N).map(i=><Pop key={i} x={spot(i)[0]} y={spot(i)[1]} k={k(PIN(i)+.1,.25)}/>)}
      {t>BIG&&t<GOT&&<Pic name="⭐" x={mix(-60,NX,u)} y={mix(-40,G-110,u)-60*sin(PI*u)} size={150+60*p} r={1100*u}/>}
      {asStar&&<g transform={`translate(${NX} ${G-6-34*abs(sin((t-GOT)*7))}) rotate(${10*sin((t-GOT)*7)})`}><image href="/hero/shinobi/star.png" x={-(120+20*p)} y={-(232+38*p)} width={240+40*p} height={240+40*p}/></g>}
      <Impact x={NX} y={G-110} k={k(GOT,.35)} power={.5}/><Puff x={NX} y={G-110} k={k(BACK-.04,.6)} s={1.3} color="#ffe48a" edge="#d99a1e"/>
      <Clang x={BELLY[0]} y={BELLY[1]} k={k(HIT,.8)}/><WordShot c={c} t={raw<HIT?raw:t} hand={[HOME[1]-34,166]} target={BELLY}/>
    </View>
  }
  // 頭：石頭人的頭彈到天上去了。他沒有頭，楊捷睿拿一顆球給他當頭
  const swap=e(.12,.6)*(1-e(7.25,.5)),GX=mix(HOME[3],648,swap),NECK:Point=[GX-2,G-284*.66],TOP:Point=[GX-4,G-284*.92],UP=2.25,BALL=3.15,DOWN=5.2,KICK=5.62,gone=t>=.95&&t<DOWN,bu=k(BALL,.4),ku=k(DOWN,KICK-DOWN),HS=132
  const headAt:Point=t<HIT?lerp(TOP,BELLY,k(1,.5)):t<UP?[mix(BELLY[0],430,k(HIT,UP-HIT)),mix(BELLY[1],-120,k(HIT,UP-HIT)**.8)]:t<4.1?[mix(-90,900,k(2.45,1.6)),70+22*sin(t*7)]:[TOP[0]+4,mix(-150,TOP[1]+30,k(4.95,DOWN-4.95)**1.5)]
  const acts=waiting(t,i=>i===3?[[.32,'know'],[.62,'lift'],[.95,'nohead-lift'],[HIT+.1,'nohead-shock'],[2.35,'grope'],[BALL+.35,'headless'],[4.1,'nohead-shock'],[4.6,'headless'],[DOWN,'dizzy'],[6.3,'laugh'],[7.3,'idle']]:[[.4,'happy'],[HIT+.05,'surprised'],[2.4,'surprised'],...(i===0?[[2.75,'hold'],[BALL,'throw'],[BALL+.45,'laugh']] as [number,string][]:[[BALL+.4+i*.05,'laugh']] as [number,string][]),[DOWN,'surprised'],[6.1,'laugh'],[7.25,['angry','idle','tired','idle'][i]]])
  const ball:Point=t<BALL+.4?[mix(HOME[0]+30,NECK[0],bu),mix(G-150,NECK[1]-26,bu)-120*sin(PI*bu)]:t<DOWN?[NECK[0]+4*sin(t*6),NECK[1]-26]:[mix(NECK[0],IX+30,ku),mix(NECK[1]-26,132,ku)-90*sin(PI*ku)],bs=100
  return <View q={shake(raw,HIT,p*.7)??shake(t,DOWN,.5)??shake(t,KICK,.4)}><Yard t={t}/>
    <King t={t} act={poses(t,[[0,'smug'],[1.75,'laugh'],[2.6,'ponder'],[3.6,'laugh'],[KICK,'dizzy'],[6.5,'angry'],[7.3,'smug']])} squash={.05*a(HIT,.3)+.12*a(KICK,.25)}/>
    <Gang t={t} acts={acts} x={[HOME[0]-10*swap,HOME[1]-26*swap,mix(HOME[2],766,swap),GX]} order={swap>.4?[2,3,1,0]:[3,2,1,0]}/>
    {gone&&t>=1&&(t<UP||t>2.45&&t<4.1||t>4.95)&&<Pic name="prop:golem-head" x={headAt[0]} y={headAt[1]} size={HS+16*p} r={t<UP?-760*k(1,1.25):t<4.1?14*sin(t*6):0}/>}
    {/* 頭上的小芽轉起來，頭就飛走了 */}
    {t>2.45&&t<4.1&&seq(3).map(i=><path key={i} d={`M${headAt[0]-60+i*46} ${headAt[1]-74}q16 ${-9+6*sin(t*40+i)} 34 0`} stroke="#5fcf4a" strokeWidth="8" fill="none" strokeLinecap="round"/>)}
    {t>2.75&&t<KICK+.75&&<g transform={`translate(${t<KICK?ball[0]:mix(IX+30,-40,k(KICK,.7))} ${t<KICK?ball[1]:132+300*k(KICK,.7)**2-90*k(KICK,.7)}) rotate(${t<BALL+.4?bu*360:t<DOWN?8*sin(t*5):-900*k(DOWN,1)})`}><Pic name="⚽" x={0} y={0} size={bs}/>{t>BALL+.45&&t<DOWN&&<g fill={ink}><circle cx="-20" cy="-2" r="12" fill="#fff" stroke={ink} strokeWidth="4"/><circle cx="18" cy="-2" r="12" fill="#fff" stroke={ink} strokeWidth="4"/><circle cx={-20+4*sin(t*5)} cy="-1" r="5"/><circle cx={18+4*sin(t*5)} cy="-1" r="5"/><path d="M-16 20Q0 34 16 20" stroke={ink} strokeWidth="5" fill="none" strokeLinecap="round"/></g>}</g>}
    <Pop x={NECK[0]} y={NECK[1]-20} k={k(BALL+.4,.35)}/><Impact x={TOP[0]} y={TOP[1]+10} k={k(DOWN,.35)} power={.4}/><Dizzy x={GX} y={90} t={t} k={t>DOWN+.1&&t<6.3?1:0}/><Impact x={IX+36} y={128} k={k(KICK,.35)} power={.4}/><Clang x={IX+30} y={130} k={k(KICK,.7)} power={.7}/><Dizzy x={IX+10} y={70} t={t} k={t>KICK+.1&&t<6.5?1:0}/>
    <Clang x={BELLY[0]} y={BELLY[1]} k={k(HIT,.8)}/><WordShot c={c} t={raw<HIT?raw:t} hand={[GX-70,92]} target={BELLY}/>
  </View>
}

// ── 肚子上的門 ──
/** 門縫很窄，只看得到一隻眼睛在裡面轉來轉去 */
const Eyes=({x,y,t,k=1,s=1}:{x:number;y:number;t:number;k?:number;s?:number})=>{const lid=Math.min(1,abs(sin(t*2.6))*5)*k;return k<=0?null:<g transform={`translate(${x} ${y}) scale(${s})`}><ellipse rx="7.5" ry={10*lid} fill="#fff" stroke={ink} strokeWidth="2"/><circle cx={2.6*sin(t*3.4)} cy="1" r={4*lid} fill={ink}/></g>}
function Door({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),OPEN=.95,SHUT=2.75,LEAN=3.25,SHOO=5,near=e(LEAN,.6)*(1-e(SHOO+.05,.5)),open=t>=OPEN&&t<SHUT
  const acts=all(t,[[0,'surprised'],[.5,'ponder'],[OPEN,'surprised'],[2.1,'point'],[SHUT,'surprised'],[LEAN,'sneak'],[LEAN+.65,'listen'],[SHOO,'surprised'],[5.6,'happy']],.05)
  return <View q={shake(t,SHUT,.4)??shake(t,SHOO,.5)} z={track(t,[[.35,1],[.85,2.5],[2.6,2.8],[3.05,1]])} x={track(t,[[.35,400],[.85,DOOR[0]+34],[2.6,DOOR[0]+10],[3.05,400]])} y={track(t,[[.35,225],[.85,268],[2.6,268],[3.05,225]])}><Yard t={t}/>
    <King t={t} act={poses(t,[[0,'laugh'],[.4,'idle'],[OPEN,'doorPeek'],[SHUT,'surprised'],[LEAN,'ponder'],[4.2,'listen'],[SHOO,'stompBig'],[5.6,'smug']])} r={open?.6*sin(t*30)*a(OPEN,.4):0} squash={.05*a(SHUT,.25)}/>
    {open&&<Eyes x={DOOR[0]-7} y={DOOR[1]-15} t={t} k={e(OPEN+.25,.15)*(1-e(SHUT-.2,.12))}/>}
    {t>.45&&t<SHUT+.1&&seq(8).map(i=>{const q=i*PI/4+.2;return <path key={i} d={`M${DOOR[0]+cos(q)*(54+4*sin(t*8))} ${DOOR[1]+sin(q)*(60+4*sin(t*8))}L${DOOR[0]+cos(q)*72} ${DOOR[1]+sin(q)*78}`} stroke="#ffe14d" strokeWidth="6" strokeLinecap="round" opacity={e(.75,.2)*(1-e(SHUT-.2,.2))}/>})}
    <Gang t={t} acts={acts} x={HOME.map((h,i)=>h-[96,84,58,30][i]*near)} hop={HOME.map((_,i)=>40*a(SHOO+i*.03,.3))}/>
    <Pop x={DOOR[0]} y={DOOR[1]} k={k(SHUT,.35)}/>{t>4&&t<SHOO&&HOME.map((h,i)=><text key={i} x={h-[96,84,58,30][i]-20} y={G-SIZE[i]-6+4*sin(t*6+i)} fontSize="34" fontWeight="900" fill="#fff" stroke={ink} strokeWidth="7" paintOrder="stroke" opacity={e(4+i*.1,.15)}>?</text>)}
  </View>
}

// ── 選「在門口放什麼」 ──
/** 紅白條紋的大棒棒糖（跟蟲在裡面舔的是同一根）：x、y 是糖的中心 */
const Lolly=({x,y,size,r=0,w=1}:{x:number;y:number;size:number;r?:number;w?:number})=>size<=0?null:<g transform={`translate(${x} ${y}) rotate(${r}) scale(${size/200*w} ${size/200})`} strokeLinejoin="round"><path d="M-9 60H9V176Q0 186 -9 176Z" fill="#fff" stroke={ink} strokeWidth="7"/><circle r="76" fill="#fff" stroke={ink} strokeWidth="8"/>{seq(6).map(i=>{const q=i*PI/3,b=q+PI/6;return <path key={i} d={`M0 0Q${cos(q-.55)*46} ${sin(q-.55)*46} ${cos(q)*72} ${sin(q)*72}A72 72 0 0 1 ${cos(b)*72} ${sin(b)*72}Q${cos(b-.55)*46} ${sin(b-.55)*46} 0 0Z`} fill="#e8283c"/>})}<path d="M-44 -34Q-30 -56 -8 -60" stroke="#fff" strokeWidth="10" fill="none" strokeLinecap="round" opacity=".85"/></g>
function Bait({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),hand:Point=[HOME[0]-34,162]
  if(c==='蜂'){
    // 蜂飛進門裡，魔王全身發癢，跳來跳去，差點踩到大家
    const N=5+Math.round(3*p),IN=2.35,DANCE=2.7,OUT=5.75,END=6.35,dance=t>=DANCE&&t<OUT,x=track(t,[[DANCE,IX],[3.3,330],[3.9,150],[4.5,350],[5.1,160],[OUT,IX]]),hop=dance?abs(sin((t-DANCE)*6.8))*76:0,flap=(i:number)=>1-.12*abs(sin(t*40+i))
    const from:Point=[DOOR[0]+126,DOOR[1]-104],acts=[0,1,2,3].map(i=>poses(t,[...(i===0?[[0,'happy'],[.32,'know'],[.62,'lift'],[1,'throw'],[1.7,'peek']]:[[0,'happy'],[HIT+.05,'surprised'],[2.2,'listen']]) as [number,string][],[DANCE+i*.04,'surprised'],[3.05+i*.04,'duck'],[3.7+i*.04,'surprised'],[4.25+i*.04,'duck'],[4.95+i*.04,'laugh'],[OUT+.1,'surprised'],[6.6,'laugh'],[7.3,'happy']]))
    return <View q={shake(raw,HIT,p*.3)??[3.16,3.62,4.08,4.55,5.01,5.47].map(b=>shake(t,b,.35)).find(Boolean)}><Yard t={t}/>
      <King t={t} act={dance?cycle(t-DANCE,.46,['dance','jump','dance','surprised']):poses(t,[[0,'smug'],[1.05,'idle'],[1.75,'doorPeek'],[IN+.1,'surprised'],[OUT,'surprised'],[6.05,'dizzy'],[7.1,'angry'],[7.5,'smug']])} x={x} hop={hop} r={dance?12*sin((t-DANCE)*6.8):0} right={dance?sin((t-DANCE)*3.4+.6)>0:true} squash={dance?.12*(1-Math.min(1,hop/30)):0}/>
      <Gang t={t} acts={acts} x={HOME.map((h,i)=>h+[56,40,26,14][i]*e(3,.3)*(1-e(5.6,.5)))} hop={[3.16,3.62,4.08,4.55,5.01,5.47].reduce((m,b)=>m.map((v,i)=>v+(20+i%2*8)*a(b,.24)),[0,0,0,0])}/>
      {seq(N).map(i=>{const at=HIT+.05+i*.05,u=k(1.95+i*.05,.32),q=i*2.4+t*5,h:Point=[from[0]+cos(q)*(34+i%3*16),from[1]+sin(q)*(26+i%3*10)],o=k(OUT+i*.05,.9),pt=t<OUT?lerp(h,DOOR,u):[IX+30+(i-N/2)*90*o+30*sin(t*9+i),110-190*o] as Point
        return t>at&&(t<OUT?u<1:o>0&&o<1)&&<Pic key={i} name="🐝" x={pt[0]} y={pt[1]} size={(84+16*p)*(t<OUT?1-.5*u:1)} w={flap(i)} flip={t<OUT?false:i%2===0} r={10*sin(t*12+i)}/>})}
      {/* 只聽到裡面嗡嗡嗡，鐵甲縫裡一直有蜂露出來 */}
      {dance&&seq(4).map(i=>{const u=(t*1.6+i*.25)%1,s=sin(PI*u);return <Pic key={i} name="🐝" x={x+[-96,92,-40,66][i]} y={G-hop-[250,270,330,200][i]-10*s} size={68*s} r={20*sin(t*14+i)}/>})}
      {dance&&seq(6).map(i=>{const q=i*PI/3+t*2;return <path key={i} d={`M${x+cos(q)*180} ${230-hop+sin(q)*150}q10 -10 0 -20t0 -20`} stroke="#ffe14d" strokeWidth="6" fill="none" strokeLinecap="round"/>})}
      <Dizzy x={IX} y={86} t={t} k={t>END-.3&&t<7.1?1:0}/><Pop x={from[0]} y={from[1]} k={k(HIT,.35)}/><WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={from} rise={70}/>
    </View>
  }
  // 糖：門縫裡伸出一隻小手，抓住比門還大的棒棒糖，拉、拉、拉，啵！
  const size=170+50*p,GRAB=3.25,TUG=[3.85,4.45,5.05],IN=5.6,CX=DOOR[0]+146,reach=t<GRAB?e(2.75,.45):1,pull=TUG.reduce((m,g)=>m+.2*e(g,.16)-.06*e(g+.18,.2),0),u=k(IN,.16),cand:Point=[mix(mix(CX,DOOR[0]+58,Math.min(1,pull*2)),DOOR[0],u),mix(G-size*.66,DOOR[1],Math.max(u,Math.min(1,pull*1.5)*.5))],tip:Point=t<GRAB?lerp(DOOR,[CX-8,G-size*.22],reach):[cand[0]+(CX-8-CX)*(1-Math.min(1,pull*2))+44*Math.min(1,pull*2),cand[1]+size*.44*(1-.5*Math.min(1,pull*2))]
  const acts=[0,1,2,3].map(i=>poses(t,[...(i===0?[[0,'happy'],[.32,'know'],[.62,'lift'],[1,'throw'],[1.7,'peek']]:[[0,'happy'],[1.8,'peek']]) as [number,string][],[2.9+i*.05,'surprised'],[4.2+i*.05,'point'],[IN+i*.04,'surprised'],[6.5+i*.06,i%2?'happy':'laugh']]))
  return <View q={shake(raw,HIT,p*.3)??TUG.map(g=>shake(t,g+.1,.2)).find(Boolean)??shake(t,IN+.1,.4)} z={track(t,[[2.2,1],[2.75,1.5],[5.9,1.5],[6.4,1]])} x={track(t,[[2.2,400],[2.75,300],[5.9,300],[6.4,400]])} y={track(t,[[2.2,225],[2.75,280],[5.9,280],[6.4,225]])}><Yard t={t}/>
    <King t={t} act={poses(t,[[0,'smug'],[1.6,'idle'],[2.3,'doorPeek']])} squash={TUG.reduce((m,g)=>m+.05*a(g,.24),0)+.1*a(IN+.1,.3)} r={TUG.reduce((m,g)=>m-3*a(g,.26),0)}/>
    {t>2.4&&t<2.85&&<Eyes x={DOOR[0]-7} y={DOOR[1]-15} t={t*2}/>}
    {t<IN+.16&&t>HIT&&<Lolly x={cand[0]} y={cand[1]-bounce(t-HIT,30)} size={size*e(HIT,.25)*(1-.72*u)} r={t<GRAB?6*sin(t*4):-24*Math.min(1,pull*2)+5*sin(t*40)*TUG.reduce((m,g)=>m+a(g,.3),0)}/>}
    {reach>0&&t<IN+.16&&<g fill="none" strokeLinecap="round"><path d={`M${DOOR[0]} ${DOOR[1]+8}Q${(DOOR[0]+tip[0])/2} ${(DOOR[1]+tip[1])/2-16+8*sin(t*8)} ${tip[0]} ${tip[1]}`} stroke={ink} strokeWidth="26"/><path d={`M${DOOR[0]} ${DOOR[1]+8}Q${(DOOR[0]+tip[0])/2} ${(DOOR[1]+tip[1])/2-16+8*sin(t*8)} ${tip[0]} ${tip[1]}`} stroke="#ff9a2e" strokeWidth="16"/><g transform={`translate(${tip[0]} ${tip[1]}) scale(${1+.1*sin(t*12)})`}><circle r="20" fill="#ff9a2e" stroke={ink} strokeWidth="5"/>{[-1,0,1].map(i=><circle key={i} cx={16} cy={i*13} r="8" fill="#ffb457" stroke={ink} strokeWidth="4"/>)}</g></g>}
    <Gang t={t} acts={acts}/>
    <Pop x={DOOR[0]} y={DOOR[1]} k={k(IN+.12,.4)}/><Pop x={CX} y={G-size*.5} k={k(HIT,.35)} color="#ff9ac2"/>{t>6.1&&<Hearts x={DOOR[0]} y={DOOR[1]-20} t={t} n={3} w={90}/>}
    <WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={[CX,G-size*.5]} rise={110}/>
  </View>
}

// ── 鐵甲裡面：一隻蟲在按字 ──
const KEYS:[string,number,number][]=[['跳',430,112],['笑',545,112],['飛',430,227],['睡',545,227],['打',430,342],['大',545,342]]
function Cockpit({t,worm,x=236,hop=0,on:lit,glow=[],size=250,flip=false}:{t:number;worm:string;x?:number;hop?:number;on?:string;glow?:string[];size?:number;flip?:boolean}){
  return <><Backdrop stops={['#3a3470','#57499a','#332c63']}/>
    <g stroke="#241d4d" strokeWidth="8" fill="none"><path d="M-120 58H352M-120 396H920M352 -120V396"/></g><rect x="-120" y="398" width="1040" height="180" fill="#2a2452"/>
    {seq(9).map(i=><circle key={i} cx={-20+i*44} cy={76} r="6" fill="#ffd257" stroke="#241d4d" strokeWidth="3"/>)}
    <Pic name="⚙️" x={690} y={70} size={130} r={t*70}/><Pic name="⚙️" x={764} y={158} size={96} r={-t*98}/><Pic name="⚙️" x={706} y={330} size={150} r={t*54}/><Pic name="⚙️" x={34} y={330} size={120} r={-t*62}/>
    {/* 從頭盔的眼睛看出去 */}
    <g stroke="#ff5a4a" strokeWidth="9" strokeLinejoin="round" fill="#aee6ff"><path d="M96 112H190L172 168H106Z"/><path d="M216 112H310L300 168H234Z"/></g>
    <rect x="364" y="46" width="248" height="362" rx="28" fill="#8577d0" stroke="#1b1738" strokeWidth="9"/>
    {KEYS.map(([c,kx,ky],i)=>{const down=lit===c,g=down||glow.includes(c);return <g key={c}><rect x={kx-50} y={ky-46} width="100" height="104" rx="22" fill="#1b1738"/><rect x={kx-50} y={ky-52+(down?9:0)} width="100" height="100" rx="22" fill={g?'#ffe14d':['#bff0c8','#ffd0dc','#c4e4ff','#dccbff','#ffd9b0','#fff2b8'][i]} stroke="#1b1738" strokeWidth="7"/><Tile char={c} x={kx} y={ky-2+(down?9:0)} size={94} bare/></g>})}
    <Stand name={'prop:'+worm} x={x} y={410} size={size} t={t} hop={hop} flip={flip} foot={.4}/></>
}
const MC:Point=[520,178], MR=170, MS=.66
/** 放大鏡：外面的魔王和裡面的蟲同時看得到。full 1＝整個畫面都是裡面 */
function Lens({k,full=0,children}:{k:number;full?:number;children:ReactNode}){
  const id=useId(),r=mix(MR*k,640,full),z=mix(MS,1,full),cx=mix(MC[0],400,full),cy=mix(MC[1],225,full)
  if(r<4)return null
  return <>{full<1&&[[DOOR[0]+34,DOOR[1]-14,9],[DOOR[0]+66,DOOR[1]-36,14],[DOOR[0]+108,DOOR[1]-54,20]].map(([x,y,q],i)=><circle key={i} cx={x} cy={y} r={q*k*(1-full)} fill="#fff" stroke={ink} strokeWidth="5"/>)}
    <defs><clipPath id={id}><circle cx={cx} cy={cy} r={r}/></clipPath></defs><g clipPath={`url(#${id})`}><g transform={`translate(${cx} ${cy}) scale(${z}) translate(-400 -225)`}>{children}</g></g>
    {full<1&&<><circle cx={cx} cy={cy} r={r} fill="none" stroke={ink} strokeWidth="16"/><circle cx={cx} cy={cy} r={r} fill="none" stroke="#ffd257" strokeWidth="7"/></>}</>
}
const LX=742
function Bug({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),IN=1.45,SEE=3.55,inside=t>=IN+.2,yx=track(t,[[0,HOME[0]],[.25,HOME[0]],[.95,352]])
  if(!inside)return <View z={1+3.4*k(IN,.2)**1.5} x={mix(400,DOOR[0],k(IN-.2,.3))} y={mix(225,DOOR[1],k(IN-.2,.3))}><Yard t={t}/><King t={t} act={poses(t,[[0,'doorPeek'],[1,'doorOpen']])} squash={.06*a(1,.25)}/>
    <Gang t={t} acts={[poses(t,[[0,'sneak'],[.95,'reach'],[1.2,'surprised']]),...[1,2,3].map(i=>poses(t,[[0,'peek'],[1+i*.05,'surprised']]))]} x={[yx,...HOME.slice(1)]} hop={[t<.95&&t>.25?step(t,8,16):0,0,0,0]}/><Pop x={DOOR[0]} y={DOOR[1]} k={k(1,.4)}/></View>
  const worm=t<SEE?'kingworm-candy':t<4.15?'kingworm':'kingworm-yell'
  return <View q={shake(t,4.15,.6)??shake(t,5.1,.5)} z={track(t,[[IN+.2,1.3],[2.2,1.16],[SEE,1.16],[4.2,1.42],[5.6,1.36],[6.2,1]])} x={track(t,[[IN+.2,250],[5.6,270],[6.2,400]])} y={track(t,[[IN+.2,270],[4.2,275],[6.2,225]])}>
    <Cockpit t={t} worm={worm} size={270} hop={t<SEE?5*abs(sin(t*9)):t>4.15?22*abs(sin(t*9)):30*a(SEE,.3)}/>
    {t<SEE&&seq(4).map(i=>{const u=(t*.8+i/4)%1;return <text key={i} x={96+i*40+16*sin(u*8+i)} y={250-120*u} fontSize={64*sin(PI*u)} fontWeight="900" fill="#ffe14d" stroke="#1b1738" strokeWidth="8" paintOrder="stroke">{i%2?'♪':'♫'}</text>})}
    {t>SEE&&t<4.15&&<g transform="translate(112 236)"><text fontSize="104" fontWeight="900" fill="#ffe14d" stroke={ink} strokeWidth="12" paintOrder="stroke" transform={`scale(${e(SEE,.15)})`}>!</text></g>}
    {t>4.15&&seq(7).map(i=>{const q=PI*(1.02+i*.16),r0=150+10*sin(t*20);return <path key={i} d={`M${220+cos(q)*r0} ${290+sin(q)*r0}L${220+cos(q)*(r0+44)} ${290+sin(q)*(r0+44)}`} stroke="#fff3a6" strokeWidth="10" strokeLinecap="round"/>})}
  </View>
}
/** 他按一個字，外面的魔王就照著做 */
function Words({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),OPEN=e(0,.5),PRESS:[string,number][]=[['跳',.95],['笑',2.05],['打',3.2]],now=PRESS.find(([,at])=>t>=at&&t<at+.42)?.[0],blink=t>4.5?(Math.floor((t-4.5)/.36)%2?'睡':'飛'):''
  const at=PRESS.reduce((m,[c,b])=>{const key=KEYS.find(q=>q[0]===c)!,u=k(b-.3,.3),v=k(b+.42,.3);return t>=b-.3&&t<b+.72?[mix(236,key[1]-96,u*(1-v)),(410-key[2]-40)*(u<1?sin(PI/2*u):1-v)]:m},[236,0])
  const act=poses(t,[[0,'doorPeek'],[1.05,'jump'],[1.75,'idle'],[2.15,'laugh'],[3.05,'idle'],[3.3,'punchBig'],[4.15,'idle']])
  return <View q={shake(t,1.62,.5)??shake(t,3.36,.5)}><Yard t={t}/>
    <King t={t} act={act} x={IX+(t>3.3&&t<4.15?18:0)} hop={96*a(1.05,.58)} squash={.18*a(1.62,.26)} r={t>2.15&&t<3.05?3*sin(t*26):0}/>
    <C who="yang" act={poses(t,[[0,'surprised'],[1.1,'happy'],[2.2,'laugh'],[3.35,'surprised'],[4.2,'ponder'],[5.4,'point']])} x={LX} size={SIZE[0]} t={t} hop={40*a(1.62,.3)}/>
    <Speed t={t} k={.7*e(3.3,.1)*(1-e(3.8,.2))} dir={1}/>
    <Lens k={1} full={1-OPEN}><Cockpit t={t} worm={t<.5?'kingworm-yell':now?'kingworm-yell':'kingworm'} x={at[0]} hop={at[1]+(t>4.3?8*abs(sin(t*6)):0)} on={now} glow={blink?[blink]:[]} size={250} flip={t>.6}/>{PRESS.map(([c,b])=>{const key=KEYS.find(q=>q[0]===c)!;return <Pop key={c} x={key[1]} y={key[2]} k={k(b,.35)}/>})}</Lens>
    {t>4.6&&<text x={LX-30} y={G-SIZE[0]-8+5*sin(t*6)} fontSize="54" fontWeight="900" fill="#ffe14d" stroke={ink} strokeWidth="9" paintOrder="stroke" opacity={e(4.6,.2)}>?</text>}
  </View>
}
function Button({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),key=KEYS.find(q=>q[0]===c)!,target:Point=[MC[0]+(key[1]-400)*MS,MC[1]+(key[2]-225)*MS],press=t>=HIT&&t<HIT+.5,hand:Point=[LX-34,158]
  const open=t<7?1-e(1.95,.22):e(7.05,.3),lens=c==='睡'?1-e(1.95,.22):open
  const inside=<Lens k={lens}><Cockpit t={t} worm={press||t>7?'kingworm-yell':'kingworm'} hop={press?50*a(HIT,.3):8*abs(sin(t*6))} on={press?c:undefined} glow={t<HIT?[Math.floor(t/.36)%2?'睡':'飛']:[]} size={250} flip/>{t>7&&<Dizzy x={250} y={210} t={t} r={80}/>}</Lens>
  if(c==='飛'){
    // 腳底噴火，一路飛到天上，撞到月亮，再掉回來
    const GO=2.2,BUMP=4.1,FALL=4.75,LAND=5.75,up=k(GO,BUMP-GO)**1.7,down=k(FALL,LAND-FALL)**1.6,alt=t<FALL?up:1-down,rise=960*alt,air=t>=GO&&t<LAND,KX=t<FALL?mix(IX,330,e(GO,1.4)):mix(330,IX,down),KY=G+4-90*sin(PI*Math.min(1,alt)*.5),size=mix(S,330,Math.min(1,alt*2.2)),MX=520,MY=150,push=16*e(BUMP,.1)
    const act=t<GO?poses(t,[[0,'idle'],[1.6,'surprised']]):t<BUMP?still('rocket'):t<LAND?poses(t,[[BUMP,'flat'],[BUMP+.02,'dizzy'],[FALL,'fall']]):poses(t,[[LAND,'flat'],[6.35,'dizzy'],[7,'angry'],[7.45,'idle']])
    return <View q={shake(raw,HIT,p*.3)??(t>1.8&&t<GO+.7?`translate(${3*sin(t*70)} 0)`:undefined)??shake(t,BUMP,.7)??shake(t,LAND,1)}><Yard t={t} rise={rise}/>
      <g transform={`translate(0 ${rise-960})`}>{alt>.25&&<Pic name={t<BUMP?'prop:moon-happy':t<FALL+.2?'prop:moon-shock':'prop:moon-dizzy'} x={MX+push+(t>BUMP?5*sin(t*40)*(1-k(BUMP,.8)):0)} y={MY} size={250} r={t>BUMP?8*sin(t*9)*(1-k(BUMP,1)):4*sin(t*2)}/>}</g>
      {t>BUMP&&alt>.3&&<image href="/props/bump.png" x={MX-126} y={rise-960+MY-62} width="70" height="70"/>}
      <C who="yang" act={poses(t,[[0,'point'],[.32,'know'],[.62,'lift'],[1,'throw'],[1.7,'happy'],[GO,'surprised'],[LAND,'surprised'],[6.4,'laugh'],[7.3,'point']])} x={LX} y={G+rise} size={SIZE[0]} t={t} hop={46*a(LAND,.35)}/>
      {t>1.8&&t<GO+.5&&<><Puff x={KX-60} y={G} k={k(1.8,.8)} s={1.2}/><Puff x={KX+70} y={G} k={k(1.95,.8)} s={1.2}/></>}
      {air&&t<BUMP&&[-.1,.1].map(d=><Flame key={d} x={KX+d*size} y={KY-size*.02} to={[KX+d*size,KY+130+30*p]} width={46} reach={1} t={t}/>)}
      <King t={t} act={act} x={KX+(t>GO&&t<BUMP?4*sin(t*60):0)} y={air?KY:G} size={size} shadow={!air} r={t<BUMP?10*sin(PI*Math.min(1,alt)):0} flip={t>=FALL&&t<LAND?-360*k(FALL,LAND-FALL):undefined} squash={t>=LAND?.3*a(LAND,.3):0}/>
      {alt>.05&&seq(10).map(i=>{const u=(t*2.2*(t<FALL?1:-1)+i*.37)%1,y=((u+1)%1)*560-60;return t<BUMP-.2||t>FALL?<path key={i} d={`M${40+i*83} ${y}v${46+i%3*20}`} stroke="#fff" strokeWidth={4+i%3*2} strokeLinecap="round" opacity=".6"/>:null})}
      <Impact x={MX-104} y={MY+10} k={k(BUMP,.45)} power={.9}/><Clang x={MX-110} y={MY+10} k={k(BUMP,.8)}/>{t>BUMP+.1&&t<FALL&&<Dizzy x={KX} y={KY-size*.86} t={t}/>}
      <Impact x={IX} y={G} k={k(LAND,.45)} power={1}/><Shards x={IX} y={G} k={k(LAND,.8)} n={18} reach={260} color="#c79a55"/><Puff x={IX} y={G} k={k(LAND,.7)} s={1.6}/><Dizzy x={IX} y={150} t={t} k={t>LAND+.2&&t<7?1:0}/>
      {inside}<WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={target} size={118} rise={20} big={1}/>
    </View>
  }
  // 睡：打哈欠、坐下來、睡著了。大家踮腳走過來看，只有肚子裡的蟲一直敲門
  const SIT=3.25,KNOCK=[5.7,5.95,6.2,6.9,7.15,7.4],into=(i:number)=>e(3.8+i*.14,.8),knock=KNOCK.reduce((m,b)=>m+a(b,.18),0)
  return <View q={shake(raw,HIT,p*.3)??shake(t,SIT,.6)}><Yard t={t} dusk={.35*e(2.4,1)}/>
    <King t={t} act={poses(t,[[0,'idle'],[1.65,'surprised'],[2.05,'yawn'],[2.8,'tired'],[SIT,'asleep']])} squash={(t<SIT?-.06*a(2.05,.7):.2*a(SIT,.3)+.03*sin(t*2.6))} r={t>2.05&&t<SIT?4*sin(t*3):0}/>
    {t>SIT+.2&&<><Zzz x={IX+130} y={120} s={1.35*e(SIT+.2,.4)} t={t}/><circle cx={IX+44} cy={186} r={9+13*abs(sin(t*1.3))} fill="#c9f0ff" stroke="#4aa8dc" strokeWidth="4" opacity=".9"/></>}
    {t>5.65&&<g stroke="#ffe14d" strokeWidth="7" strokeLinecap="round" opacity={Math.min(1,knock*1.6)}>{seq(6).map(i=>{const q=-PI*.5+(i-2.5)*.5,o:Point=[DOOR[0]-4,DOOR[1]+48];return <path key={i} d={`M${o[0]+cos(q)*50} ${o[1]+sin(q)*50}L${o[0]+cos(q)*(66+14*knock)} ${o[1]+sin(q)*(66+14*knock)}`}/>})}</g>}
    <C who="yang" act={poses(t,[[0,'point'],[.32,'know'],[.62,'lift'],[1,'throw'],[1.7,'happy'],[3.3,'surprised'],[3.75,'sneak'],[4.7,'peek'],[5.5,'happy'],[6,'surprised'],[6.9,'laugh']])} x={mix(LX,HOME[0],into(0))} size={SIZE[0]} t={t} hop={26*a(SIT,.3)}/>
    {[1,2,3].map(i=><C key={i} who={WHO[i]} act={poses(t,[[0,'sneak'],[4.75+i*.1,'peek'],[5.55+i*.08,'happy'],[6.05,'surprised'],[7+i*.05,'laugh']])} x={mix(980+i*70,HOME[i],into(i))} size={SIZE[i]} t={t} hop={into(i)>0&&into(i)<1?step(t+i*.1,7,11):0}/>)}
    {inside}<WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={target} size={118} rise={20} big={1}/>
  </View>
}

// ── 鐵甲散了 ──
/** 一堆鐵甲。parts 是頭盔、左肩、右肩現在離開多高（0＝還在上面） */
const PART:Point[][]=[[[.38,.2],[.82,.2],[.82,.36],[.74,.42],[.66,.51],[.56,.505],[.42,.445],[.38,.36]],[[.12,.55],[.16,.45],[.28,.42],[.365,.5],[.355,.56],[.27,.6],[.2,.66],[.13,.64]],[[.685,.5],[.76,.475],[.87,.5],[.91,.62],[.89,.71],[.75,.665],[.69,.58]]]
const outline=(ps:Point[])=>ps.map(([a,b],i)=>`${i?'L':'M'}${((a-.5)*S).toFixed(1)} ${((b-.953)*S).toFixed(1)}`).join('')+'Z'
function Wreck({t,up=[0,0,0],spin=[0,0,0],x=IX,squash=0,wiggle=0}:{t:number;up?:number[];spin?:number[];x?:number;squash?:number;wiggle?:number}){
  const id=useId(),off=up.some(v=>v!==0),im=<image href="/hero/ironking/broken.png" x={-S/2} y={-.953*S} width={S} height={S}/>
  return <><ellipse cx={x} cy={G+4} rx={S*.42} ry={S*.05} fill="#1d183844"/><g transform={`translate(${x} ${G}) scale(${-1-squash} ${1-squash}) rotate(${wiggle*2.2*sin(t*46)})`}>
    {off?<><defs><clipPath id={id+'b'}><path clipRule="evenodd" d={`M${-S} ${-S*1.2}H${S}V${S}H${-S}Z${PART.map(outline).join('')}`}/></clipPath>{PART.map((ps,i)=><clipPath key={i} id={id+i}><path d={outline(ps)}/></clipPath>)}</defs><g clipPath={`url(#${id}b)`}>{im}</g>
      {PART.map((ps,i)=>{const cx=(ps.reduce((m,q)=>m+q[0],0)/ps.length-.5)*S,cy=(ps.reduce((m,q)=>m+q[1],0)/ps.length-.953)*S;return <g key={i} transform={`translate(0 ${-up[i]}) rotate(${spin[i]} ${cx} ${cy})`}><g clipPath={`url(#${id}${i})`}>{im}</g></g>})}</>:im}</g></>
}
function Fall({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),TICK=.75,RATTLE=1.15,BANG=1.95,DOWN=[2.95,3.3,3.6],shaky=e(RATTLE,.5)*(1-e(BANG,.05)),fly=(i:number)=>{const u=k(BANG,DOWN[i]-BANG);return u<=0||u>=1?0:4*[330,250,270][i]*u*(1-u)},spin=DOWN.map((d,i)=>360*[1,-2,2][i]*k(BANG,d-BANG))
  return <View q={shake(t,BANG,.9)??DOWN.map((d,i)=>shake(t,d,.6-.1*i)).find(Boolean)}><Yard t={t} dusk={.35*(1-e(1.6,.6))}/>
    {t<BANG?<King t={t} act={still('asleep')} r={shaky*2.4*sin(t*60)} squash={.03*sin(t*2.6)}/>:<Wreck t={t} up={[0,1,2].map(fly)} spin={spin} squash={.14*a(BANG,.3)+DOWN.reduce((m,d)=>m+.08*a(d,.24),0)} wiggle={t>5.35?e(5.35,.1):0}/>}
    {t<RATTLE+.2&&<Zzz x={IX+130} y={120} s={1.35*(1-e(RATTLE,.2))} t={t}/>}
    {/* 一隻蝴蝶停在天線上，全部就散了 */}
    <Pic name="prop:butterfly-side" x={track(t,[[0,520],[TICK,IX+22],[RATTLE+.4,IX+22],[2.6,-80]])} y={track(t,[[0,60],[TICK,86],[RATTLE+.4,86],[2.6,-40]])+4*sin(t*8)} size={64} w={.5+.5*abs(sin(t*12))}/>
    {t>RATTLE&&seq(18).map(i=>{const at=t>=BANG||i<5?(i<5?RATTLE+.05+i*.13:BANG+i%5*.04):99,u=k(at,1.05),q=-PI*(.08+.84*((i*.618)%1)),d=130+i*37%190;return u>0&&u<1&&<Pic key={i} name={i%3?'🔩':'⚙️'} x={IX+30+cos(q)*d*u*1.35} y={230+sin(q)*d*1.5*u+430*u*u} size={34+i%3*12} r={u*700}/>})}
    <Puff x={IX} y={260} k={k(BANG-.03,.75)} s={1.9}/><Impact x={IX} y={230} k={k(BANG,.4)} power={1}/>{DOWN.map((d,i)=><g key={d}><Clang x={IX+[-20,92,-110][i]} y={[150,250,270][i]} k={k(d,.6)} power={.6}/><Shards x={IX+[-20,92,-110][i]} y={G} k={k(d,.5)} n={6} reach={120} color="#c79a55"/></g>)}
    <Gang t={t} acts={all(t,[[0,'happy'],[TICK,'surprised'],[BANG,'duck'],[3.7,'surprised'],[4.1,'happy'],[5.4,'surprised']],.06)} hop={HOME.map((_,i)=>36*a(BANG,.35)+DOWN.reduce((m,d)=>m+16*a(d+i*.02,.24),0)+(t>4.2&&t<5.3?26*abs(sin(t*8+i)):0))}/>
    {t>5.35&&<Pop x={DOOR[0]} y={DOOR[1]-20} k={k(5.4,.4)}/>}<Confetti t={t} k={e(4.1,.3)*(1-e(5.2,.3))*.9}/>
  </View>
}
const WS=112, WX=360
/** 小小的蟲：站在鐵堆上、或地上 */
const Worm=({t,name,x=WX,y=G,size=WS,hop=0,flip=true,r=0,squash=0}:{t:number;name:string;x?:number;y?:number;size?:number;hop?:number;flip?:boolean;r?:number;squash?:number})=><Stand name={'prop:'+name} x={x} y={y} size={size} t={t} flip={flip} hop={hop} r={r} squash={squash} foot={.42} shadow={y>300}/>
function KingBug({t}:Shot){
  // 鏡頭貼很近，好像很大；一拉遠，原來這麼小
  const {k,ease:e,arc:a}=timing(t),TOPY=112,TX=IX-28,OUT=2.75,SLIP=4.95,LAND=5.4,near=e(.45,.3)*(1-e(OUT,.35)),u=k(SLIP,LAND-SLIP),x=t<SLIP?TX+(t>4.55?14*e(4.55,.3):0):mix(TX+14,WX,u),y=t<SLIP?TOPY:mix(TOPY,G,u*u)
  return <View q={shake(t,.8,.5)??shake(t,LAND,.3)??(near>.5?shake(t,1.75,.6):undefined)} z={mix(1,3.9,near)} x={mix(400,TX+4,near)} y={mix(225,TOPY-48,near)}><Yard t={t} dusk={near}/>{near>0&&<Rays x={TX} y={70} t={t} k={near} color="#ff7a5a" o={.55}/>}
    {near>.6&&<><Bolt from={[TX-86,-30]} to={[TX-60,60]} k={k(.85,.5)} w={5}/><Bolt from={[TX+80,-30]} to={[TX+62,64]} k={k(1.75,.5)} w={5} seed={4}/></>}
    <Wreck t={t} wiggle={1-e(.25,.2)}/>
    <Worm t={t} name={t<.45?'kingworm':t<4.55?'kingworm-yell':t<LAND?'kingworm-cry':t<5.75?'kingworm':'kingworm-yell'} x={x} y={y} hop={t<.35?-60*(1-e(.1,.25)):t<OUT?0:t<4.5?20*abs(sin(t*9)):0} r={t>=SLIP&&t<LAND?340*u:t>4.55&&t<SLIP?14*sin(t*22):0} squash={.3*a(LAND,.24)}/>
    <Gang t={t} acts={[0,1,2,3].map(i=>poses(t,[[0,'surprised'],[.6,'scared'],[OUT+.2,'surprised'],[3.35+i*.08,'peek'],[3.95+i*.09,'laugh'],[LAND,'surprised'],[5.75+i*.04,'laugh']]))} x={HOME.map((h,i)=>h-[26,22,14,8][i]*e(3.2,.4)*(1-e(5.3,.4)))}/>
    {t>OUT+.4&&t<4.5&&seq(3).map(i=><text key={i} x={TX+52+i*20} y={74-i*13+3*sin(t*12+i)} fontSize={20+i*3} fontWeight="900" fill="#fff" stroke={ink} strokeWidth="5" paintOrder="stroke">!</text>)}<Pop x={WX} y={G-20} k={k(LAND,.35)}/>
  </View>
}
function Cry({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),SOB=1.35,IDEA=4.55,flood=e(1.9,2)*(1-e(4.8,.9)),level=mix(G+80,G-34,flood),sad=t>=SOB&&t<IDEA+.35,wave=(x:number,p=0)=>level+7*sin(x*.022+t*5+p)
  const surface=(p:number,d=0)=>`M-120 560V${wave(-120,p)+d}${seq(27).map(i=>`L${-120+i*40} ${wave(-120+i*40,p)+d}`).join('')}V560Z`
  return <View z={track(t,[[.15,1],[.6,2.15],[2,2.15],[2.75,1]])} x={track(t,[[.15,400],[.6,WX],[2,WX],[2.75,400]])} y={track(t,[[.15,225],[.6,330],[2,330],[2.75,225]])}><Yard t={t}/><Wreck t={t}/>
    <Pic name="⚽" x={90+30*sin(t*1.4)} y={wave(90)-16} size={flood>.1?62:0} r={t*30}/>
    <Gang t={t} acts={[0,1,2,3].map(i=>poses(t,[[0,'laugh'],[.75+i*.07,'surprised'],[SOB+.35+i*.06,i===2?'cry':'scared'],[2.6+i*.05,i===2?'cry':'surprised'],[3.5+i*.05,i===2?'cry':i===0?'ponder':'cry'],[IDEA,i===0?'know':'surprised'],[5.35+i*.05,i===0?'point':'happy']]))}/>
    <Worm t={t} name={t<.7?'kingworm':'kingworm-cry'} flip={t>.7} hop={flood>.35?(G-level)*.7:0} squash={sad?.05*sin(t*16):0}/>
    {/* 眼淚像水管一樣噴 */}
    {t>SOB&&t<5.1&&seq(14).map(i=>{const u=(t*1.7+i*.31)%1,d=i%2?1:-1;return <ellipse key={i} cx={WX+d*(16+(70+i%4*22)*u)} cy={G-62-(flood>.35?(G-level)*.7:0)-90*u+230*u*u} rx="7" ry="11" fill="#7fd4ff" stroke="#2f86c8" strokeWidth="3" opacity={1-u*.4}/>})}
    {flood>.02&&<><path d={surface(1.6,10)} fill="#8bdcff" opacity=".45"/><path d={surface(0)} fill="#3fa7ea" opacity=".5"/>{seq(4).map(i=><path key={i} d={`M${60+i*200+20*sin(t*2+i)} ${wave(60+i*200)+18}q18 -8 36 0t36 0`} stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".8"/>)}</>}
    {t>IDEA&&<g transform={`translate(${HOME[0]} ${120-6*sin(t*5)}) scale(${e(IDEA,.25)*(1+.05*sin(t*9))})`}><Pic name="💡" x={0} y={0} size={96}/>{seq(8).map(i=>{const q=i*PI/4;return <path key={i} d={`M${cos(q)*56} ${sin(q)*56}L${cos(q)*76} ${sin(q)*76}`} stroke="#ffe14d" strokeWidth="8" strokeLinecap="round"/>})}</g>}
  </View>
}

// ── 用鐵甲做成別的 ──
function Last({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),hand:Point=[HOME[2]-40,106],heap:Point=[IX+6,250],DONE=2.75,make=t>=1.6&&t<DONE,big=1+.14*p
  const base=(i:number,more:[number,string][])=>poses(t,[...(i===2?[[0,'happy'],[.32,'know'],[.62,'lift'],[1,'throw'],[1.7,'happy']]:[[0,i===0?'point':'happy'],[HIT+.1,'surprised'],[2.1,'happy']]) as [number,string][],...more])
  /** 敲敲打打的一團煙：鐵鎚、齒輪繞著飛 */
  const Work=<>{make&&<>{seq(3).map(i=><Puff key={i} x={IX+[-70,70,0][i]} y={[290,280,200][i]} k={((t*1.7+i*.33)%1)*.92+.04} s={1.25} color="#f4ead2" edge="#cdb98c"/>)}{seq(7).map(i=>{const q=i*PI*2/7+t*7;return <Pic key={i} name={['🔨','🔩','⚙️','🔨','⭐','🔩','🔨'][i]} x={IX+cos(q)*176} y={250+sin(q)*120} size={70} r={t*500+i*50}/>})}</>}<Puff x={IX} y={250} k={k(DONE-.05,.7)} s={1.7}/><Spark x={IX} y={230} t={t} k={t>DONE&&t<DONE+1.4?1.7:0} r={200} n={8}/></>
  const shot=<WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={heap}/>
  const crying=<Worm t={t} name={t<1.7?'kingworm-cry':'kingworm'} hop={make?16*abs(sin(t*12)):0}/>
  if(c==='車'){
    // 蟲開車，大家跳上去；過一個大坑，全部飛起來再坐回去
    const HOPIN=3,GO=4.1,JUMP=5.55,LAND=6.3,go=k(GO,.7),scroll=t>GO?-(t-GO-.35*go)*760:0,cs=380*big,carX=mix(IX+18,388,e(GO,.9)),air=k(JUMP,LAND-JUMP),lift=t<LAND?150*sin(PI*air):0,cy=G+22-lift+(t>GO?3*abs(sin(t*21)):0),tilt=t>JUMP&&t<LAND?mix(-13,11,air):t>GO?1.2*sin(t*19):0,extra=t>JUMP&&t<LAND+.1?64*sin(PI*Math.min(1,k(JUMP+.1,LAND-JUMP))):0
    const seat=(nx:number,ny:number):Point=>[(nx-.5)*cs,(ny-.953)*cs],RIDE=[seat(.2,.45),seat(.64,.47),seat(.72,.5)],WORM=seat(.4,.52),from=[HOME[0],HOME[1]],in2=(i:number)=>k(HOPIN+.25+i*.22,.45),wu=k(HOPIN,.4),id='car'+Math.round(cs)
    return <View q={shake(raw,HIT,p*.5)??shake(t,DONE,.4)??shake(t,LAND,.7)}><Yard t={t} scroll={scroll} dummy={t<GO}/>{t<1.7&&<Wreck t={t}/>}
      {t>GO&&<Speed t={t} k={.9*go}/>}{t>=JUMP-.7&&t<LAND+.4&&<path d={`M${carX+30-(t-JUMP)*760-120} ${G+26}l120 -52v52Z`} fill="#c98f55" stroke="#7a4a22" strokeWidth="6" strokeLinejoin="round"/>}
      {/* 坐不下的石頭人和大力士在後面追 */}
      {[3,2].map(i=><C key={i} who={WHO[i]} act={t<GO+.1?base(i,[[DONE,'happy']]):cycle(t+i*.1,.5,['dash','flee'])} x={t<GO?HOME[i]:mix(HOME[i],i===3?66:148,e(GO,1.1))} size={SIZE[i]*.9} t={t} right={t>GO+.1} hop={t>GO?step(t+i*.13,22,15):t>DONE?18*abs(sin(t*8+i)):0}/>)}
      {t>=DONE&&<><ellipse cx={carX} cy={G+26} rx={cs*.42*(1-Math.min(.5,lift/300))} ry="14" fill="#1d183844"/><g transform={`translate(${carX} ${cy}) rotate(${tilt}) scale(${1+.16*a(DONE,.3)} ${1-.12*a(DONE,.3)-.12*a(LAND,.25)})`}>
        {in2(1)>=1&&<image href={`/hero/shinobi/${lift>20?'surprised':'happy'}.png`} x={RIDE[2][0]-95} y={RIDE[2][1]-150-extra*1.2} width="190" height="190" transform={`translate(${2*RIDE[2][0]} 0) scale(-1 1)`}/>}
        {in2(0)>=1&&<image href={`/hero/yang/${lift>20?'surprised':'happy'}.png`} x={RIDE[0][0]-98} y={RIDE[0][1]-158-extra} width="196" height="196" transform={`translate(${2*RIDE[0][0]} 0) scale(-1 1)`}/>}
        <g transform="scale(-1 1)"><image href="/props/iron-car.png" x={-cs/2} y={-.953*cs} width={cs} height={cs}/></g>
        {wu>=1&&<><defs><clipPath id={id}><rect x={-cs} y={-cs*1.6-extra} width={cs*2} height={cs*1.6+(.545-.953)*cs}/></clipPath></defs><g clipPath={`url(#${id})`}><g transform={`translate(${WORM[0]} ${WORM[1]-extra*.8}) scale(-1 1)`}><image href="/props/kingworm-drive.png" x="-78" y="-104" width="156" height="156"/></g></g></>}</g></>}
      {t<DONE+.3||wu<1?t<HOPIN?crying:<Worm t={t} name="kingworm" x={mix(WX,carX+WORM[0],wu)} y={mix(G,cy+WORM[1]+40,wu)} hop={140*sin(PI*wu)} r={-360*wu} size={mix(WS,140,wu)}/>:null}
      {[1,0].map(i=>in2(i)<1&&<C key={i} who={WHO[i]} act={in2(i)>0?still('jump'):base(i,[[DONE,'surprised'],[HOPIN,'happy']])} x={mix(from[i],carX+RIDE[i===0?0:2][0],in2(i))} size={mix(SIZE[i],192,in2(i))} t={t} hop={160*sin(PI*in2(i))+(G-(cy+RIDE[i===0?0:2][1]))*in2(i)} shadow={in2(i)===0}/>)}
      {t>GO&&seq(3).map(i=><Steam key={i} x={carX-cs*.44-i*20} y={G-10} t={t*1.6+i} n={2} s={.7}/>)}<Puff x={carX} y={G+10} k={k(LAND,.5)} s={1.4}/><Confetti t={t} k={e(6.4,.4)}/>
      {Work}{shot}
    </View>
  }
  if(c==='龍'){
    // 鐵龍叫一聲，大家坐上去飛；石頭人太重，尾巴一直往下掉
    const BOARD=3.05,FLY=4.35,up=e(FLY,1.6),ds=(496+26*p)*mix(.92,1,up),dx=mix(IX+60,400,up),dy=mix(G-122,250,up)+12*sin(t*3.2)*up,tilt=mix(0,-5,up)+4*sin(t*2.3)*up,rise=520*up,seat=(nx:number,ny:number):Point=>[(nx-.5)*ds,(ny-.5)*ds],ROW=[seat(.665,.50),seat(.55,.68),seat(.40,.74),seat(.17,.66)],HEAD=seat(.80,.30),SZ=[172,164,190,178],on1=(i:number)=>k(BOARD+.18*i,.5)
    const spot=(q:Point):Point=>{const r=tilt*PI/180;return [dx+q[0]*cos(r)-q[1]*sin(r),dy+q[0]*sin(r)+q[1]*cos(r)]},wu=k(BOARD-.1,.45)
    return <View q={shake(raw,HIT,p*.5)??shake(t,DONE,.5)??shake(t,3.0,.3)}><Yard t={t} rise={rise} dummy={t<FLY}/>{t<1.7&&<Wreck t={t}/>}
      {up>.1&&seq(7).map(i=>{const q=((i*190-(t-FLY)*330)%1330+1330)%1330-230;return <Puffy key={i} x={q} y={mix(-120,[90,390,250,60,340,160,430][i],up)} s={1+i%3*.35}/>})}
      {t>=DONE&&<g transform={`translate(${dx} ${dy}) rotate(${tilt}) scale(${-1-.12*a(DONE,.3)} ${1-.1*a(DONE,.3)+.03*sin(t*9)*up})`}><image href="/props/iron-dragon.png" x={-ds/2} y={-ds/2} width={ds} height={ds}/></g>}
      {t>=DONE&&(()=>{const m=spot(seat(.93,.60)),far=spot(seat(1.36,.70));return <Flame x={m[0]} y={m[1]} to={far} width={62+30*p} reach={Math.max(e(DONE+.15,.25)*(1-e(BOARD+.1,.2)),e(5.4,.3)*(1-e(6.3,.3)),e(7.1,.3))} t={t}/>})()}
      {[3,2,1,0].map(i=>{const u=on1(i),q=spot(ROW[i]),riding=u>=1,sag=i===3?10*sin(t*7)*up:0;return <C key={i} who={WHO[i]} act={u<=0?base(i,[[DONE,'surprised'],[BOARD-.1,'happy']]):u<1?still('jump'):poses(t,[[BOARD+.18*i+.5,'happy'],[FLY,'surprised'],[5.3+i*.07,'laugh'],[6.2+i*.07,'happy'],[7.2+i*.05,'laugh']])} x={u<1?mix(HOME[i],q[0],u):q[0]} y={u<1?G:q[1]+sag} size={mix(SIZE[i],SZ[i],u)} t={t} hop={u<1?(G-q[1])*u+130*sin(PI*u):riding?6*abs(sin(t*6+i)):0} right={u>0} r={riding?tilt*.7:0} shadow={u<=0}/>})}
      {t<DONE+.05||wu<=0?crying:(()=>{const q=spot(HEAD);return <Worm t={t} name={up>.2?'kingworm-yell':'kingworm'} x={mix(WX,q[0],wu)} y={mix(G,q[1],wu)} hop={120*sin(PI*wu)+(wu>=1?6*abs(sin(t*7)):0)} size={mix(WS,120,wu)} flip/>})()}
      <Confetti t={t} k={e(6.4,.4)*.9}/>{Work}{shot}
    </View>
  }
  // 家：好多蟲帶著行李排隊住進來，房子越來越擠，最後每個窗戶、煙囪都是蟲
  const HX=IX+18,HS=(400+30*p),HY=G+14,sq=(nx:number,ny:number):Point=>[HX+(nx-.5)*HS,HY+(ny-.953)*HS],door=sq(.47,.86),CAST=['prop:caterpillar','🐞','🐜','prop:snail','🪲','🦋','🐌','🐝'],IN0=3.35,GAP=.36,full=seq(8).reduce((m,i)=>m+.018*e(IN0+i*GAP+.55,.15),0),pops:[number,number,string,number][]=[[.15,.73,'🐜',88],[.81,.73,'🐞',88],[.47,.46,'prop:caterpillar',104],[.72,.2,'prop:snail',100],[.2,.4,'🪲',92],[.86,.42,'🦋',100]]
  return <View q={shake(raw,HIT,p*.5)??shake(t,DONE,.4)??shake(t,6.3,.35)}><Yard t={t}/>{t<1.7&&<Wreck t={t}/>}
    {t>=DONE&&<g transform={`translate(${HX} ${HY}) scale(${1+full+.12*a(DONE,.3)+.05*a(6.3,.3)} ${1+full*.6-.12*a(DONE,.3)+(t>IN0?.015*sin(t*16):0)}) translate(${-HX} ${-HY})`}><image href="/props/helmet-house.png" x={HX-HS/2} y={HY-.953*HS} width={HS} height={HS}/>
      {pops.map(([nx,ny,n,s],i)=>{const u=e(6.2+i*.09,.2),q=sq(nx,ny);return u>0&&<Pic key={i} name={n} x={q[0]} y={q[1]-6*abs(sin(t*7+i))} size={s*u} r={7*sin(t*5+i)} flip={i%2===0}/>})}</g>}
    <Gang t={t} acts={[0,1,2,3].map(i=>base(i,[[DONE,'surprised'],[3.3+i*.06,'happy'],[4.4+i*.06,'surprised'],[5.5+i*.06,'laugh'],[6.3,'surprised'],[6.8+i*.06,i%2?'wave':'happy']]))} x={HOME.map((h,i)=>h+[60,48,34,22][i]*e(DONE,.3))} hop={HOME.map((_,i)=>t>6.9?20*abs(sin(t*8+i)):0)}/>
    {seq(8).map(i=>{const at=IN0+i*GAP,u=k(at-.95,1.5),x=mix(900,door[0],u),y=mix(G+32,door[1]+20,u*u),s=(i%4===0?136:104)*(u>.86?1-(u-.86)/.14*.75:1);return u>0&&u<1&&<g key={i}><Pic name={CAST[i]} x={x} y={y-s*.3-10*abs(sin(t*13+i))} size={s} r={5*sin(t*12+i)}/><Pic name="🧳" x={x+s*.52} y={y-s*.14-7*abs(sin(t*13+i))} size={s*.52} r={8*sin(t*13+i)}/></g>})}
    {t<DONE?crying:<Worm t={t} name={t<6.2?'kingworm':'kingworm-yell'} x={mix(WX+18,sq(.47,.1)[0],e(6,.4))} y={mix(G+6,sq(.47,.29)[1],e(6,.4))} hop={90*a(6,.4)+(t>3&&t<6?10*abs(sin(t*9)):t>6.4?12*abs(sin(t*9)):0)} size={mix(WS,130,e(6,.4))}/>}
    {t>6.6&&<Hearts x={HX+10} y={130} t={t} k={e(6.6,.3)} n={6} w={430}/>}{Work}{shot}
  </View>
}

export const reels:Reel[]=[kingReel('ironwall','鐵甲魔王',{sound:Sound,come:Come,hurt:Hurt,throw:Throw,door:Door,bait:Bait,bug:Bug,words:Words,button:Button,fall:Fall,king:KingBug,cry:Cry,last:Last},cheer)]
