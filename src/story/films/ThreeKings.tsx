import {useId,type ReactNode} from 'react'
import {PI,Pop,Zzz,abs,cos,ink,seq,sin,timing,type Point,type Reel,type Shot} from './ReelKit'
import {GROUND as G,Impact,Speed,Tile,Water,mix,poses,shake,stop,track} from './CrewKit'
import {Backdrop,C,Confetti,Dark,Dizzy,Flies,Fog,HIT,Hearts,Meadow,NameSlam,Peak,Pic,Puff,Puffy,Rays,Shards,Spark,Stand,Steam,Stink,Valley,View,WordShot,bounce,cycle,kingReel,lerp,repeat,step,still} from './KingKit'
import {cheer} from '../../lib/sfx'

// 《三個魔王》：三個一起回來，把爸爸抓走。打不贏，就問他們「誰最大」，讓他們自己打自己。
// 魔王在左邊、大家在右邊；爸爸在魔王後面的石柱上。

type Act={pose:string;since:number}
const KW=['mawking','ironking','stinkking'], KX=[84,212,338], KS=[280,302,270]
const HW=['yang','ironturtle','strongman','dragonking'], HX=[474,562,660,750], HS=[204,208,262,240]
// 爸爸回來以後，右邊變成五個人
const FW=['yang','eric','ironturtle','strongman','dragonking'], FX=[470,550,628,704,768], FS=[200,250,196,250,230]
type Row={t:number;acts:Act[];x?:number[];y?:number[];hop?:number[];r?:number[];right?:boolean[];size?:number[];squash?:number[];flip?:(number|undefined)[];order?:number[];skip?:number[];shadow?:boolean}
const row=(who:string[],X:number[],S0:number[],R:boolean,O:number[])=>function RowOf({t,acts,x=X,y,hop,r,right,size=S0,squash,flip,order=O,skip=[],shadow=true}:Row){
  return <>{order.map(i=>!skip.includes(i)&&<C key={i} who={who[i]} act={acts[i]} x={x[i]} y={y?.[i]??G} size={size[i]} t={t} hop={hop?.[i]} r={r?.[i]} right={right?.[i]??R} squash={squash?.[i]} flip={flip?.[i]} shadow={shadow}/>)}</>
}
const Kings=row(KW,KX,KS,true,[1,0,2]), Heroes=row(HW,HX,HS,false,[3,2,1,0]), Five=row(FW,FX,FS,false,[4,3,2,1,0])
/** 每個人前後差一點點做同一件事 */
const all=(n:number,t:number,keys:[number,string][],late=.07)=>seq(n).map(i=>poses(t,keys.map(([at,p]):[number,string]=>[at<=0?0:at+i*late,p])))

/** 魔王山：晚霞、黑黑的尖山、火把。z 是鏡頭退多遠（1 以下＝退後，角色也要包在 Far 裡一起縮），night 天黑多少 */
const AX=330, far=(z:number)=>`translate(${AX} ${G}) scale(${z}) translate(${-AX} ${-G})`
function Lair({t,z=1,night=0}:{t:number;z?:number;night?:number}){
  return <>{night<1&&<Hills t={t} z={z}/>}{night>0&&<g opacity={night}><Hills t={t} z={z} night/></g>}</>
}
function Hills({t,z,night=false}:{t:number;z:number;night?:boolean}){
  return <><Backdrop stops={night?['#151238','#2c2a6b','#5a4a9a']:['#7a66d6','#ff9f8f','#ffe0a6']}/>{night&&<g>{seq(40).map(i=><circle key={i} cx={i*191%820-10} cy={i*67%250} r={1.8+i%3} fill="#fff6cf" opacity={.6+.35*sin(t*2+i)}/>)}</g>}
    {seq(3).map(i=><Puffy key={i} x={(i*330+t*8)%1100-140} y={58+i%2*52} s={.8+i%3*.2} color={night?'#4b4690':'#ffe9e0cc'}/>)}
    <g transform={far(z)}>{repeat(0,250,(x,i)=><Peak x={x+60} y={352} w={300+i%3*70} h={170+i%4*44} color={night?['#2a2559','#332c69','#241f4f'][i%3]:['#8c6bb1','#7a5aa3','#9a78bd'][i%3]} snow={night?'#3d3680':'#b392d1'}/>,900)}
      <rect x="-1200" y="348" width="3200" height="900" fill={night?'#51477f':'#caa0b8'}/><path d="M-1200 348H2000" stroke={night?'#2f2858':'#8d6a93'} strokeWidth="7"/>
      {repeat(0,170,(x,i)=><path d={`M${x} ${384+i%3*18}l16 -9l20 5l12 9ZM${x+80} ${410+i%2*20}h26`} fill={night?'#3d3569':'#a57d9d'} stroke={night?'#3d3569':'#a57d9d'} strokeWidth="5" strokeLinejoin="round"/>,900)}</g></>
}
const Far=({z,children}:{z:number;children:ReactNode})=><g transform={far(z)}>{children}</g>
/** 爸爸坐在石柱上，身上綁一條繩子 */
function Tied({t,act,x=306,y=150,r=0,rock=1,rope=true}:{t:number;act:Act;x?:number;y?:number;r?:number;rock?:number;rope?:boolean}){
  return <>{rock>0&&<path d={`M${x-46} ${G+4}L${x-34} ${y+8}Q${x} ${y-14} ${x+36} ${y+6}L${x+50} ${G+4}Z`} fill="#8f6d9b" stroke="#4c3560" strokeWidth="6" strokeLinejoin="round"/>}{rock>0&&<path d={`M${x-20} ${y+40}l22 16M${x+16} ${y+86}l-24 14`} stroke="#6b4c80" strokeWidth="6" strokeLinecap="round"/>}
    <C who="eric" act={act} x={x} y={y} size={158} t={t} r={r} shadow={false}/>{rope&&<g transform={`rotate(${r} ${x} ${y})`} fill="none" strokeLinecap="round">{[0,1,2].map(i=><path key={i} d={`M${x-25} ${y-54+i*11}Q${x} ${y-44+i*11} ${x+25} ${y-54+i*11}`} stroke="#7a4a1e" strokeWidth="9"/>)}{[0,1,2].map(i=><path key={i} d={`M${x-24} ${y-54+i*11}Q${x} ${y-44+i*11} ${x+24} ${y-54+i*11}`} stroke="#e8b36a" strokeWidth="5"/>)}</g>}</>
}
/** 一灘水 */
const Wet=({x,k,w}:{x:number;k:number;w:number})=>k<=0?null:<g transform={`translate(${x} ${G+8}) scale(${k})`}><path d={`M${-w} 0Q${-w*.9} -14 ${-w*.45} -11Q${-w*.2} -20 ${w*.15} -13Q${w*.6} -20 ${w*.8} -7Q${w*1.12} 2 ${w*.7} 10Q0 20 ${-w*.6} 11Q${-w*1.05} 12 ${-w} 0Z`} fill="#7ed0ff" stroke="#2f86c9" strokeWidth="5"/><path d={`M${-w*.5} -3q${w*.3} -7 ${w*.62} -1`} stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none"/></g>
/** 飛龍在旁邊飛 */
const Fly=({t,act,x=690,y=112,size=150,right=false,r=0}:{t:number;act?:Act;x?:number;y?:number;size?:number;right?:boolean;r?:number})=><C who="flydragon" act={act??still('fly')} x={x} y={y+size*.42+7*sin(t*5)} size={size} right={right} r={r} t={t} shadow={false}/>

// ── 三個都回來了 ──
/** 漫畫格：三格同時演「他們怎麼變回魔王」 */
function Panel({i,k,color,children}:{i:number;k:number;color:string;children:ReactNode}){
  const id=useId(),x=14+262*i
  return k>=1?null:<g transform={`translate(0 ${(i%2?1:-1)*520*k})`}><defs><clipPath id={id}><rect x={x} y="14" width="248" height="422" rx="20"/></clipPath></defs><g clipPath={`url(#${id})`}><rect x={x} y="14" width="248" height="422" fill={color}/>{children}</g><rect x={x} y="14" width="248" height="422" rx="20" fill="none" stroke={ink} strokeWidth="13"/><rect x={x} y="14" width="248" height="422" rx="20" fill="none" stroke="#fff" strokeWidth="6"/></g>
}
function Back({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),BIG=[1.45,1.85,2.25],OUT=3.3,LAND=[3.75,3.95,4.15],slide=(i:number)=>t<OUT?(i===0?0:1-e(-.12+i*.1,.26)):k(OUT+i*.05,.3)**1.6,cx=(i:number)=>138+262*i,X=[140,400,656],tileY=mix(-60,300,k(.45,.42)**1.5)
  const wild=(i:number)=><g opacity={e(BIG[i],.1)}>{seq(9).map(j=>{const q=j*PI*2/9+t*.6;return <path key={j} d={`M${cx(i)} 250L${cx(i)+420*cos(q)} ${250+420*sin(q)}L${cx(i)+420*cos(q+.32)} ${250+420*sin(q+.32)}Z`} fill="#fff" opacity=".28"/>})}</g>
  return <View q={BIG.map(b=>shake(t,b,.35)).find(Boolean)??LAND.map(b=>shake(t,b,.8)).find(Boolean)}><Lair t={t}/>
    {t>3.3&&<><Rays x={400} y={250} t={t} k={e(3.9,.4)} color="#fff3c9" o={.35}/><Kings t={t} acts={[poses(t,[[LAND[0],'stomp'],[4.6,'roar'],[5.4,'laugh']]),poses(t,[[LAND[1],'stompBig'],[4.75,'angry'],[5.45,'laugh']]),poses(t,[[LAND[2],'stomp'],[4.9,'armpit'],[5.6,'laugh']])]} x={X} size={[340,362,330]} hop={LAND.map(b=>560*(1-k(b-.32,.32))**1)} squash={LAND.map(b=>.22*a(b,.28))}/>{LAND.map((b,i)=><Shards key={b} x={X[i]} y={G} k={k(b,.7)} n={10} reach={190} color="#a57d9d"/>)}</>}
    {/* 大嘴吃了一個大字；大毛球又去玩泥巴；小蟲關上鐵甲的門 */}
    <Panel i={0} k={slide(0)} color="#ffc46b">{wild(0)}{t<BIG[0]?<C who="mawking" act={t<.87?cycle(t,.24,['tinyBite','tiny']):poses(t,[[.87,'tiny']])} x={cx(0)} y={406} size={190*(1+.16*a(1.05,.3)+.3*k(1.2,.25))} t={t} hop={t<.87?30*abs(sin(t*9)):0} right/>:<C who="mawking" act={poses(t,[[BIG[0],'roar'],[2.6,'laugh']])} x={cx(0)} y={446} size={430} t={t} right squash={-.18*a(BIG[0],.3)}/>}{t<.87&&<Tile char="大" x={cx(0)} y={tileY} size={112} r={20*sin(t*9)} hot={[0,1,2]}/>}<Puff x={cx(0)} y={260} k={k(BIG[0]-.03,.6)} s={1.4}/><Pop x={cx(0)} y={320} k={k(.87,.3)}/></Panel>
    <Panel i={1} k={slide(1)} color="#a9e58c">{wild(1)}<path d="M200 350Q400 326 600 350V460H200Z" fill="#7cc95f"/><Pic name="prop:mud" x={cx(1)} y={406} size={250} h={.55}/>{t<BIG[1]?<C who="stinkking" act={poses(t,[[0,'clean'],[.5,'cleanLove'],[.9,'cleanHappy']])} x={cx(1)} y={410} size={236} t={t} right hop={t<.9?14*abs(sin(t*9)):230*Math.max(0,sin(PI*k(.9,.5)))} squash={.3*a(1.4,.3)}/>:<C who="stinkking" act={poses(t,[[BIG[1],'hug'],[2.7,'armpit']])} x={cx(1)} y={446} size={420} t={t} right squash={-.18*a(BIG[1],.3)}/>}<Shards x={cx(1)} y={400} k={k(1.4,.6)} n={16} reach={190} color="#8a5a2c"/><Puff x={cx(1)} y={270} k={k(BIG[1]-.03,.6)} s={1.4} color="#a8753f" edge="#6b431c"/>{t>BIG[1]&&<Stink x={cx(1)} y={190} t={t} k={1} n={4} w={170} h={120}/>}</Panel>
    <Panel i={2} k={slide(2)} color="#bfa6f0">{wild(2)}<rect x="530" y="356" width="280" height="100" fill="#9a80d0"/>{t<BIG[2]?<><g transform={`translate(${cx(2)} 410) scale(-1 1) rotate(${t>1.75?3*sin(t*60):0})`}><image href="/hero/ironking/broken.png" x="-130" y="-248" width="260" height="260"/></g>{t<1.72&&<Stand name={t<.8?'prop:kingworm':'prop:kingworm-yell'} x={mix(716,cx(2)+10,k(1.15,.5))} y={mix(412,366,k(1.15,.5))} size={mix(104,58,k(1.15,.5))} t={t} hop={t<1.15?16*abs(sin(t*9)):90*sin(PI*k(1.15,.5))} flip={false} shadow={false}/>}</>:<C who="ironking" act={poses(t,[[BIG[2],'stompBig'],[2.95,'laugh']])} x={cx(2)} y={446} size={430} t={t} right squash={-.18*a(BIG[2],.3)}/>}<Pop x={cx(2)+8} y={340} k={k(1.7,.35)}/><Puff x={cx(2)} y={260} k={k(BIG[2]-.03,.6)} s={1.4}/></Panel>
    <NameSlam text="三個魔王" t={t} at={4.45} x={400} y={76} size={92} color="#c2263f"/>
  </View>
}

// ── 爸爸被抓走 ──
function Dad({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),GRAB=.62,RUN=1.25,TRIP=3.15,SOCK=4.35,run=k(RUN,2.1),shift=-1000*run**1.5,in0=e(0,.5),kx=[110,258,404].map((x,i)=>mix(x-560,x,in0)+shift*(1+.03*i)),up=k(GRAB,.45),dx=mix(566,250,e(GRAB,.45))+shift*1.02,dy=mix(G,176,up)-70*sin(PI*up)
  const yx=track(t,[[0,706],[RUN+.1,706],[TRIP,420],[TRIP+.3,350]]),moving=t<.5||t>RUN,sx=350,down=k(3.75,SOCK-3.75)
  return <View q={shake(t,GRAB+.45,.4)??shake(t,TRIP+.28,.5)} z={track(t,[[3.5,1],[4.1,1.35]])} x={track(t,[[3.5,400],[4.1,350]])} y={track(t,[[3.5,225],[4.1,262]])}><Meadow t={t}/>
    {t>GRAB&&<Pic name="🍔" x={track(t,[[GRAB,540],[1.1,484]])} y={mix(G-150,G-14,k(GRAB,.4)**2)-bounce(t-GRAB-.4,30)} size={78} r={360*k(GRAB,.62)}/>}
    <C who="yang" act={poses(t,[[0,'happy'],[.55,'surprised'],[RUN+.05,'dash'],[TRIP,'fall'],[TRIP+.28,'flat'],[4.05,'cry'],[SOCK,'surprised'],[4.85,'stinky'],[5.6,'angry']])} x={yx} size={228} t={t} hop={t>RUN+.1&&t<TRIP?step(t,16,15):t>=TRIP&&t<TRIP+.28?40*sin(PI*k(TRIP,.28)):18*a(SOCK,.25)}/>
    <Kings t={t} acts={[0,1,2].map(i=>t<.5?still('sneak'):t<RUN?poses(t,[[.5,'laugh'],[GRAB,'lift']]):cycle(t+i*.09,.42,['walk','lift']))} x={kx} hop={[0,1,2].map(i=>moving?step(t+i*.1,18,13):0)} right={[0,1,2].map(()=>t<RUN)}/>
    {/* 三個人把爸爸舉在頭上跑 */}
    <g transform={`translate(${dx} ${dy-(moving&&t>RUN?step(t+.05,16,13):0)}) rotate(${-90*e(GRAB,.4)+(t>RUN?7*sin(t*12):0)})`}><image href={`/hero/eric/${t<.42?'eat':t<RUN?'surprised':Math.floor(t/.4)%2?'cry':'surprised'}.png`} x={-(290-40*up)/2} y={-(.953-.36*up)*(290-40*up)} width={290-40*up} height={290-40*up}/></g>
    {t>RUN&&t<3&&seq(4).map(i=><Puff key={i} x={300+shift+i*150} y={G+4} k={(t*1.8+i*.27)%1} s={.55}/>)}<Pop x={560} y={G-150} k={k(GRAB,.35)}/><Puff x={yx} y={G} k={k(TRIP+.28,.5)} s={.8}/><Speed t={t} k={.7*e(RUN+.2,.3)*(1-e(2.9,.3))}/>
    {/* 只剩一隻襪子掉下來 */}
    {t>3.75&&<Pic name="prop:sock" x={sx+(t>4.85?-46:0)*e(4.85,.2)} y={t<SOCK?mix(-60,G-206,down*down):t<4.85?G-206+4*sin(t*8):mix(G-206,G-112,e(4.85,.2))} size={92} r={t<SOCK?300*down:8*sin(t*5)}/>}{t>4.85&&t<5.6&&<Stink x={sx-46} y={G-130} t={t*1.5} k={1} n={3} w={80} h={70} s={.6}/>}<Pop x={sx} y={G-206} k={k(SOCK,.3)}/>
    {t>5.6&&<g stroke="#ff5a4a" strokeWidth="8" strokeLinecap="round" transform={`translate(${sx+58} ${G-206}) scale(${1+.12*sin(t*16)})`} fill="none"><path d="M-12 -12q10 6 4 16M12 -14q-10 8 -4 18M-14 14q10 -8 16 2M14 14q-6 -8 0 -10"/></g>}
  </View>
}
function Save({t}:Shot){
  // 一個一個跳出來，一起往左邊衝；聞著臭味找；第一個煞車，後面全撞在一起
  const {k,ease:e,arc:a}=timing(t),JOIN=[.0,.35,.6,.85],RUN=1.35,STOP=4.55,WHO=['yang','ironturtle','strongman','dragonking'],BX=[196,330,474,628],SZ=[224,226,290,272],go=t>RUN&&t<STOP,scroll=t<RUN?0:t<STOP?(t-RUN)*620:(STOP-RUN)*620,PILE=[186,262,342,424],crash=(i:number)=>e(STOP+.02+i*.13,.16)
  return <View q={[0,1,2].map(i=>shake(t,STOP+.28+i*.13,.4)).find(Boolean)}><Valley t={t} scroll={scroll}/>{t>2.5&&<g opacity={e(2.5,1.6)}><Valley t={t} scroll={scroll} dusk={1}/></g>}
    {t>2.2&&<Fog from={[820,250]} to={[-60,276]} k={e(2.2,.6)} t={t*1.3} w={66} o={.95*(1-e(5,.5))} colors={['#c9d64a','#a9b92f','#e3eb86']}/>}
    <Fly t={t} act={t<.9?still('surprised'):t<STOP?still('fly'):poses(t,[[STOP,'surprised']])} x={mix(900,392,e(.7,.7))-20*crash(3)} y={92+16*sin(t*6)} size={190}/>
    {[3,2,1,0].map(i=>{const here=k(JOIN[i],.4),x=mix(BX[i],PILE[i],crash(i));return (i===0||here>0)&&<C key={i} who={WHO[i]} act={t<RUN?(i===0?poses(t,[[0,'angry'],[.25,'wave'],[1,'point']]):still(here<1?'jump':'happy')):t<STOP+i*.13?(t>2.6&&t<3.7?cycle(t+i*.12,.42,['dash','stinky']):cycle(t+i*.12,.42,['dash','flee'])):poses(t,[[STOP,i===0?'surprised':'dizzy'],[5.4,'surprised']])} x={i===0?x:mix(BX[i]+340,x,here)} size={SZ[i]} t={t} hop={here<1&&i>0?140*sin(PI*here):go?step(t+i*.12,20,15):0} r={t>=STOP?(i===0?0:-9*crash(i)*(1-e(5.4,.3))):0} squash={.12*a(STOP+.28+i*.13,.24)} right={go&&t>2.6&&t<3.7?false:false}/>})}
    {go&&<Speed t={t} k={.8} dir={1}/>}{go&&seq(4).map(i=><Puff key={i} x={260+i*150+60*((t*1.6+i*.3)%1)} y={G+4} k={(t*1.6+i*.3)%1} s={.5}/>)}
    {t>=STOP&&seq(3).map(i=><Puff key={i} x={PILE[i+1]-30} y={G-60} k={k(STOP+.26+i*.13,.5)} s={.9}/>)}<path d={`M150 ${G+12}h120`} stroke="#8a6b3a" strokeWidth="9" strokeLinecap="round" opacity={e(STOP,.1)*(1-e(5.6,.4))}/>
    {t>5.35&&<text x={PILE[0]-24} y={G-230} fontSize="82" fontWeight="900" fill="#ffe14d" stroke={ink} strokeWidth="12" paintOrder="stroke" transform={`rotate(${6*sin(t*14)} ${PILE[0]} ${G-230})`}>!</text>}
  </View>
}

// ── 選「叫誰去打」 ──
const REST=['angry','idle','flex','idle'], rest=(i:number):[number,string]=>[0,REST[i]]
function Send({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t)
  if(c==='龜'){
    // 鐵甲龜縮進殼裡飛過去，被三個魔王當球丟來丟去
    const SPOT:Point[]=[[92,184],[214,160],[338,184]],HOME:Point=[HX[1],G-84],seqs:[number,number][]=[[1.95,2],[2.45,1],[2.9,0],[3.3,1],[3.65,2],[4.15,0],[4.6,2],[4.95,1],[5.25,0]],BACK=5.85
    const pathAt=():Point=>{if(t<1)return HOME;if(t<seqs[0][0]){const u=k(1,seqs[0][0]-1),q=lerp(HOME,SPOT[2],u);return [q[0],q[1]-60*sin(PI*u)]}
      for(let i=0;i<seqs.length;i++){const [at,w]=seqs[i],nx=seqs[i+1],to=nx?SPOT[nx[1]]:HOME,end=nx?nx[0]:BACK;if(t<end){const u=k(at,end-at),q=lerp(SPOT[w],to,u);return [q[0],q[1]-(abs(to[0]-SPOT[w][0])*.2+24)*sin(PI*u)]}}return HOME}
    const s=pathAt(),ball=t>=1&&t<BACK,SS=200+24*p
    return <View q={shake(raw,HIT,p*.4)??shake(t,BACK,.5)}><Lair t={t}/><Tied t={t} act={poses(t,[[0,'cry'],[1.6,'surprised'],[3.2,'scared'],[5.9,'cry']])}/>
      <Kings t={t} acts={[0,1,2].map(i=>{const near=seqs.find(([at,w])=>w===i&&t>at-.3&&t<at+.18);return near?{pose:'lift',since:t-near[0]+.3}:t<HIT?poses(t,[[0,['laugh','smug','laugh'][i]]]):t<6?cycle(t+i*.1,.7,['happy','laugh']):poses(t,[[6,'laugh'],[7.3,['laugh','smug','laugh'][i]]])})} hop={[0,1,2].map(i=>seqs.reduce((m,[at,w])=>m+(w===i?34*a(at-.12,.3):0),0))} squash={[0,1,2].map(i=>seqs.reduce((m,[at,w])=>m+(w===i?.1*a(at,.22):0),0))}/>
      <Heroes t={t} acts={[0,2,3].reduce((m,i)=>{m[i]=poses(t,[rest(i),[.4,'happy'],[2,'surprised'],[3.4+i*.06,'surprised'],[4.2+i*.05,'scared'],[BACK,'surprised'],[7.2+i*.04,REST[i]]]);return m},[still('idle'),poses(t,[rest(1),[.32,'know'],[.62,'ready'],[BACK,'dizzy'],[7.25,'idle']]),still('idle'),still('idle')])} skip={ball?[1]:[]} squash={[0,.24*a(BACK,.3),0,0]}/><Fly t={t} x={700+16*sin(t*2)} act={t>2&&t<BACK?still('surprised'):undefined}/>
      {ball&&<g transform={`translate(${s[0]} ${s[1]}) rotate(${t*900})`}><image href="/hero/ironturtle/shell.png" x={-SS/2} y={-.7*SS} width={SS} height={SS}/></g>}{seqs.map(([at,w])=><Pop key={at} x={SPOT[w][0]} y={SPOT[w][1]} k={k(at,.24)}/>)}
      <Impact x={HOME[0]} y={HOME[1]+30} k={k(BACK,.35)} power={.4}/><Dizzy x={HX[1]} y={G-190} t={t} k={t>BACK+.1&&t<7.2?1:0}/><WordShot c={c} t={raw<HIT?raw:t} hand={[HX[1]-20,150]} target={[SPOT[2][0]+20,SPOT[2][1]+20]}/>
    </View>
  }
  // 龍噴一大口水，大嘴跳到最前面全部喝光，肚子越來越大，再全部吐回來
  const FRONT=1.95,DRINK=2.05,FULL=3.65,SPIT=4.7,DONE=5.75,drink=e(DRINK,1.5)*(1-e(SPIT+.1,.9)),front=e(1.55,.4)*(1-e(6.2,.7)),mx=mix(KX[0],322,front),ms=280*(1+.42*drink),rise=104*e(.95,.4)*(1-e(FULL,.4)),back=e(1.5,.4)*(1-e(6.3,.6)),wash=e(SPIT+.2,.45),ret=e(6.35,.8),slide=(i:number)=>[150,130,96,70][i]*wash*(1-ret),jet:Point=[HX[3]-92,G-240*.52-rise],mouth:Point=[mx+ms*.02,G-ms*.5]
  return <View q={shake(raw,HIT,p*.4)??shake(t,SPIT+.15,1)}><Lair t={t}/><Tied t={t} act={poses(t,[[0,'cry'],[1.7,'happy'],[3.7,'surprised'],[SPIT,'scared'],[6.6,'cry']])}/>
    <Kings t={t} order={[2,1,0]} acts={[poses(t,[[0,'laugh'],[1.1,'surprised'],[1.55,'jump'],[FRONT,'gape'],[FULL,'full'],[SPIT-.35,'eat'],[SPIT,'blow'],[DONE,'burp'],[6.3,'laugh']]),poses(t,[[0,'smug'],[1.1,'surprised'],[1.5,'block'],[FULL,'laugh'],[7.2,'smug']]),poses(t,[[0,'laugh'],[1.05,'scared'],[3.8,'surprised'],[5,'laugh']])]} x={[mx,KX[1]-60*back,KX[2]-230*back]} size={[ms,KS[1],KS[2]]} hop={[100*sin(PI*k(1.55,.4))+(t>6.2&&t<6.9?step(t,20):0),0,0]} r={[t>FULL&&t<SPIT?3*sin(t*14):0,0,t>1.05&&t<3.6?2*sin(t*40):0]} squash={[t>FULL-.1&&t<SPIT-.35?.05*sin(t*11):t>SPIT-.35&&t<SPIT?-.12:0,0,0]}/>
    {rise>0&&<g transform={`translate(${-rise*.26} 0)`}><path d={`M${HX[3]-46} ${G+10}Q${HX[3]-30} ${G-rise*.5} ${HX[3]-52} ${G-rise+6}H${HX[3]+52}Q${HX[3]+30} ${G-rise*.5} ${HX[3]+46} ${G+10}Z`} fill="#5cc4ff" stroke="#2f86c9" strokeWidth="6"/>{seq(3).map(i=><path key={i} d={`M${HX[3]-22+i*22} ${G}V${G-rise+14}`} stroke="#c9f0ff" strokeWidth="6" strokeDasharray="22 16" strokeDashoffset={t*190+i*12}/>)}</g>}
    <Water from={jet} to={t<FRONT?[400,G-170]:mouth} k={k(HIT,.35)*(1-k(FULL-.2,.25))} t={t} power={.35+.5*p}/>
    <Heroes t={t} acts={[0,1,2,3].map(i=>i===3?poses(t,[rest(3),[.32,'know'],[.62,'windup'],[1,'blow'],[HIT-.05,'gape'],[FULL,'tired'],[SPIT+.2,'tumble'],[DONE,'cold'],[7.3,'idle']]):poses(t,[rest(i),[.4,'happy'],[HIT,'duck'],[FULL-.2,'surprised'],[SPIT+.2,'fall'],[DONE-.1,'cold'],[7.2+i*.04,REST[i]]]))} x={HX.map((x,i)=>x+slide(i)-(i===3?rise*.26:0))} r={HX.map((_,i)=>[26,22,16,0][i]*wash*(1-e(DONE-.2,.3)))} hop={HX.map((_,i)=>(i===3?rise:0)+50*a(SPIT+.25+i*.05,.5))}/><Fly t={t} x={mix(mix(690,574,e(.95,.4)*(1-e(FULL,.5))),820,wash*(1-ret))} y={mix(112,58,e(.95,.4)*(1-e(FULL,.5)))} act={t>SPIT&&t<DONE?still('surprised'):undefined}/>
    {/* 吐回來：一道大浪把大家沖走 */}
    <Water from={[mouth[0]+30,mouth[1]]} to={[900,G-90]} k={k(SPIT,.35)*(1-k(DONE-.35,.3))} t={t} power={1}/>
    {t>SPIT+.2&&t<6.4&&<g opacity={1-e(6,.4)}>{seq(16).map(i=>{const u=(t*1.5+i*.618)%1;return <circle key={i} cx={500+i*37%300} cy={G+10-150*u+190*u*u} r={8+i%4*5} fill="#a9e4ff" stroke="#3a93d0" strokeWidth="3" opacity={1-u}/>})}</g>}<Wet x={640} k={e(5.2,.5)*(1-e(6.9,.5))} w={150}/>
    {t>DRINK&&t<FULL&&seq(6).map(i=>{const u=(t*2+i/6)%1;return <circle key={i} cx={mouth[0]+70*cos(i*1.9)*u+30} cy={mouth[1]+60*sin(i*2.3)*u} r={7} fill="#bfeaff" stroke="#3a93d0" strokeWidth="3" opacity={1-u}/>})}
    <WordShot c={c} t={raw<HIT?raw:t} hand={[HX[3]-60,118]} target={[440,190]}/>
  </View>
}

// ── 你們誰最大？ ──
/** 「我！」的對話泡泡 */
const Me=({x,y,k,t,tail=0}:{x:number;y:number;k:number;t:number;tail?:number})=>k<=0?null:<g transform={`translate(${x} ${y}) scale(${k*(1+.05*sin(t*13))}) rotate(${5*sin(t*9)})`}><path d={`M-52 -36Q-60 -50 -40 -52H40Q60 -50 54 -30V22Q56 42 36 42H${tail+14}L${tail} 68L${tail-14} 42H-36Q-56 42 -52 22Z`} fill="#fff" stroke={ink} strokeWidth="6" strokeLinejoin="round"/><Tile char="我" x={-12} y={-5} size={78} bare/><path d="M34 -30L30 6M29 20v2" stroke="#e0263c" strokeWidth="10" strokeLinecap="round"/></g>
const GLARE=['angry','angry','angry']
function Ask({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),ME=[1.35,2.15,2.95],ALL=3.75,mine=(i:number)=>e(ME[i],.22)*(1-e(ME[i]+.68,.2)),bigs=[0,1,2].map(i=>mine(i)*.24+(t>ALL&&t<4.9?.14*abs(sin((t-ALL)*5+i*1.1)):0)),yx=mix(HX[0],446,e(.1,.4)*(1-e(5.2,.5))),mad=e(4.9,.2)
  return <View q={ME.map(b=>shake(t,b+.08,.45)).find(Boolean)??(t>ALL&&t<4.9?`translate(${2*sin(t*50)} 0)`:undefined)}><Lair t={t}/><Tied t={t} act={poses(t,[[0,'cry'],[.6,'listen'],[1.5,'surprised'],[4,'peek'],[5.2,'giggle']])}/>
    <Kings t={t} order={mine(0)>.5?[1,2,0]:mine(1)>.5?[0,2,1]:[1,0,2]} acts={[0,1,2].map(i=>poses(t,[[0,['laugh','smug','laugh'][i]],[.55+i*.05,'ponder'],...ME.map((b,j):[number,string]=>[b+(j===i?0:.05),j===i?['roar','stompBig','armpit'][i]:j%2?'surprised':'angry']),[ALL+i*.05,['roar','stompBig','hug'][i]],[4.9,GLARE[i]]]))} size={KS.map((s,i)=>s*(1+bigs[i]))} hop={ME.map(b=>40*a(b-.05,.28))} x={KX.map((x,i)=>x+(t>4.9?[16,0,-16][i]*mad+3*sin(t*44+i)*(1-e(5.8,.4)):0))} right={[true,sin(t*2.6)>0||t<4.9,t<4.9]}/>
    {ME.map((b,i)=><Me key={i} x={[178,316,430][i]} y={[112,92,128][i]} k={mine(i)} t={t} tail={-28}/>)}{t>ALL&&t<4.9&&[0,1,2].map(i=><Me key={i} x={[104,262,408][i]} y={[72,62,84][i]} k={.86*e(ALL+i*.1,.15)*(1-e(4.75,.12))} t={t+i} tail={-18}/>)}
    {/* 三個互相瞪 */}
    {t>4.95&&[148,276].map((x,i)=><g key={i} opacity=".95"><path d={`M${x-50} 196l22 -20l12 34l26 -34l12 32l26 -18`} transform={`translate(0 ${5*sin(t*40+i)})`} stroke="#ffe14d" strokeWidth="14" strokeLinejoin="round" strokeLinecap="round" fill="none"/><path d={`M${x-50} 196l22 -20l12 34l26 -34l12 32l26 -18`} transform={`translate(0 ${5*sin(t*40+i)})`} stroke="#fff" strokeWidth="6" strokeLinejoin="round" fill="none"/></g>)}
    <Heroes t={t} acts={[0,1,2,3].map(i=>i===0?poses(t,[rest(0),[.12,'point'],[1.4,'ponder'],[2.8,'peek'],[4,'smug'],[5.3,'giggle']]):poses(t,[rest(i),[.7+i*.05,'listen'],[1.5,'surprised'],[4+i*.06,'giggle']]))} x={[yx,...HX.slice(1)]}/><Fly t={t}/>
    {t>.3&&t<1.35&&<text x={yx-62} y={G-190} fontSize="92" fontWeight="900" fill="#ffe14d" stroke={ink} strokeWidth="13" paintOrder="stroke" transform={`rotate(${8*sin(t*9)} ${yx-40} ${G-210})`}>?</text>}
  </View>
}

// ── 選「看看誰最＿」 ──
/** 疊起來的三個人：鐵甲在最下面，臭臭在中間，大嘴在最上面。lean 是歪多少（越上面歪越多） */
const TOWER:[number,number][]=[[212,-14],[212,G],[212,178]], ZT=.6
const leanAt=(i:number,lean:number)=>[i===0?1:i===1?0:.45][0]*lean
function Most({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),hand:Point=[HX[0]-34,156],yang:[number,string][]=[[0,'giggle'],[.32,'know'],[.62,'lift'],[1,'throw']]
  if(c==='呆'){
    // 三個比呆：舌頭、水桶、聞腳，越跳越呆，大家笑到倒在地上，爸爸笑到差點掉下來
    const GO=1.85,END=6.7,on=t>=GO&&t<END,b=t-GO,beat=.52
    return <View q={shake(raw,HIT,p*.4)}><Lair t={t}/><Tied t={t} act={poses(t,[[0,'giggle'],[HIT,'surprised'],[2.4,'laugh'],[4.4,'happy'],[5,'laugh'],[7.2,'giggle']])} r={on?13*sin(b*5.2):0}/>
      <Kings t={t} acts={on?[cycle(b,beat,['lick','frog','lick','burp']),cycle(b,beat,['dance','jump','dizzy','dance']),cycle(b,beat,['sniff','hug','armpit','hug'])]:[0,1,2].map(i=>poses(t,[[0,'angry'],[1.1,'surprised'],[END,'surprised'],[7.2,'angry']]))} hop={KX.map((_,i)=>on?64*abs(sin((b/beat)*PI+i*.5)):0)} r={KX.map((_,i)=>on?(i-1||1)*15*sin(b*6+i):0)} x={KX.map((x,i)=>on?x+18*sin(b*3+i*2):x)} right={[t<GO||sin(b*3)>-.4,true,t<GO?false:sin(b*3+1)>-.4]}/>
      {on&&<g transform={`translate(${KX[1]+18*sin(b*3+2)} ${G-226-64*abs(sin((b/beat)*PI+.5))}) rotate(${170+14*sin(b*6+1)})`}><image href="/props/trash-can.png" x="-58" y="-62" width="116" height="116"/></g>}
      {on&&KX.map((x,i)=><Dizzy key={i} x={x} y={70+i%2*16} t={t*1.2+i} r={52} k={.8}/>)}{on&&seq(5).map(i=>{const u=(t*1.3+i*.2)%1;return <ellipse key={i} cx={150+i*9} cy={250+130*u} rx="6" ry="10" fill="#8bd3ff" stroke="#3a93d0" strokeWidth="3" opacity={1-u}/>})}
      <Heroes t={t} acts={[0,1,2,3].map(i=>i===0?poses(t,[...yang,[1.75,'surprised'],[2.3,'laugh'],[4,'giggle'],[4.9,'laugh'],[7.2,'giggle']]):poses(t,[[0,'giggle'],[HIT,'surprised'],[2.4+i*.08,'laugh'],[4.1+i*.05,'happy'],[4.8+i*.05,'laugh'],[7.2,'giggle']]))} r={HX.map((_,i)=>on?(i%2?1:-1)*10*abs(sin(t*4+i)):0)} hop={HX.map((_,i)=>on?16*abs(sin(t*8+i)):0)}/><Fly t={t} act={on?still('laugh'):undefined} r={on?14*sin(t*6):0}/>
      <Pop x={KX[1]} y={150} k={k(HIT,.35)}/><WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={[KX[1]+10,160]}/>
    </View>
  }
  // 高：你坐我頭上、我坐你頭上，疊到雲裡去
  const A=1.95,B=2.75,z=track(t,[[1.7,1],[3.4,ZT]]),ua=k(A,.55),ub=k(B,.65),lean=t>3.5?5*sin((t-3.5)*3.1)*e(3.5,.6):0,at=(i:number):[number,number]=>{const [x,y]=TOWER[i];return [x+leanAt(i,lean)*(i===0?9:i===2?7:0),y]}
  const s=at(2),m=at(0),wob=t>3.4?1.6*sin(t*17):0
  return <View q={shake(raw,HIT,p*.4)??shake(t,A+.55,.5)??shake(t,B+.65,.5)}><Lair t={t} z={z}/><Far z={z}><Tied t={t} act={poses(t,[[0,'giggle'],[HIT,'surprised'],[3.4,'peek'],[5.2,'surprised']])}/>
    <Kings t={t} order={[1,2,0]} acts={[poses(t,[[0,'angry'],[HIT+.1,'ponder'],[B-.05,'jump'],[B+.65,'laugh'],[4.6,'roar'],[5.6,'laugh'],[6.8,'roar']]),poses(t,[[0,'angry'],[HIT+.1,'dance'],[A-.1,'block'],[4,'scared'],[5.4,'block'],[6.4,'scared']]),poses(t,[[0,'angry'],[HIT+.1,'point'],[A-.05,'jump'],[A+.55,'laugh'],[B+.65,'surprised'],[4.6,'laugh'],[6,'surprised']])]}
      x={[ub<=0?KX[0]:mix(KX[0],m[0],ub),KX[1],ua<=0?KX[2]:mix(KX[2],s[0],ua)]} y={[ub<=0?G:mix(G,m[1],ub),G,ua<=0?G:mix(G,s[1],ua)]} hop={[150*sin(PI*ub),0,120*sin(PI*ua)]} right={[true,true,t>A]} r={[leanAt(0,lean)*1.4,wob*.4,leanAt(2,lean)*1.3+wob]} squash={[.16*a(B+.65,.3),.16*a(A+.55,.3)+.2*a(B+.65,.3)+(t>3.5?.03+.03*sin(t*21):0),.16*a(B+.65,.3)]} skip={[]}/>
    <Pop x={212} y={170} k={k(A+.55,.35)}/><Pop x={212} y={-20} k={k(B+.65,.35)}/>{t>3.6&&seq(4).map(i=>{const u=(t*1.4+i/4)%1;return <ellipse key={i} cx={212+(i%2?1:-1)*(92+50*u)} cy={190+60*u*u-30*u} rx="8" ry="13" fill="#8bd3ff" stroke="#3a93d0" strokeWidth="4" opacity={1-u}/>})}
    <Heroes t={t} acts={[0,1,2,3].map(i=>i===0?poses(t,[...yang,[1.75,'happy'],[3.4,'surprised'],[5.2,'point']]):poses(t,[[0,'giggle'],[A+.5,'surprised'],[3.6+i*.07,'peek'],[4.8+i*.06,'surprised']]))}/><Fly t={t} x={690+30*sin(t*1.7)} y={mix(112,-130,e(3,1.4))} act={t>3.4?still('surprised'):undefined}/></Far>
    {/* 最上面那個，頭都到雲裡了 */}
    {z<.8&&<g opacity={k(3.1,.6)}><Puffy x={128+14*sin(t)} y={84} s={.9}/><Puffy x={420+18*sin(t*.8+1)} y={64} s={1.1}/><Pic name="prop:bird" x={(t*130)%980-90} y={112+10*sin(t*7)} size={56} flip/></g>}
    <WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={[KX[1]+10,120]}/>
  </View>
}

// ── 都掉下來 ──
function Crash({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),SNEEZE=1.35,TIP=1.55,LAND=[2.85,2.4,2.6],z=track(t,[[1.5,ZT],[2.3,1]]),sway=t<TIP?(5+6*k(.3,1.2))*sin((t)*(3.1+1.6*k(.3,1.2))):0,fall=[0,1,2].map(i=>k(i===1?2.1:TIP+(i===0?.12:.05),LAND[i]-(i===1?2.1:TIP+(i===0?.12:.05)))),to=[KX[0],KX[1],KX[2]],dadFall=k(2.75,.55)
  const pos=(i:number):[number,number]=>{const [x,y]=TOWER[i],b=x+leanAt(i,sway)*(i===0?9:7);return [mix(b,to[i],fall[i]),mix(y,G,fall[i]*fall[i])]}
  return <View q={LAND.map(b=>shake(t,b,1)).find(Boolean)??shake(t,3.3,.4)}><Lair t={t} z={z}/><Far z={z}>
    {t<2.75?<Tied t={t} act={poses(t,[[0,'surprised'],[.7,'sour'],[SNEEZE,'sneeze'],[1.7,'surprised']])} r={t>2.3?6*sin(t*40):0}/>:<Shards x={306} y={G-60} k={k(2.75,.8)} n={14} reach={190} color="#8f6d9b" size={20}/>}
    <Kings t={t} order={[1,2,0]} acts={[0,1,2].map(i=>t<TIP?poses(t,[[0,['roar','scared','surprised'][i]],[.6,'surprised'],[1.2,'scared']]):t<LAND[i]?still(i===1?'surprised':'fall'):poses(t,[[LAND[i],'flat'],[3.55+i*.12,'dizzy'],[4.45+i*.1,'angry'],[4.75+i*.14,'point'],[5.6,'angry']]))} x={[0,1,2].map(i=>pos(i)[0])} y={[0,1,2].map(i=>pos(i)[1])} flip={[fall[0]>0&&fall[0]<1?-540*fall[0]:undefined,undefined,fall[2]>0&&fall[2]<1?360*fall[2]:undefined]} r={[t<TIP?leanAt(0,sway)*1.4:0,0,t<TIP?leanAt(2,sway)*1.3:0]} squash={LAND.map(b=>.34*a(b,.3))} right={[true,t<4.7||sin(t*3)>0,t<4.4]}/>
    {t>=2.75&&<C who="eric" act={t<3.3?still('fall'):poses(t,[[3.3,'dizzy'],[4.4,'surprised'],[4.9,'scared'],[5.6,'surprised'],[6,'scared']])} x={306} y={mix(150,G+22,dadFall*dadFall)} size={mix(158,DAD,dadFall)} t={t} flip={dadFall<1?-360*dadFall:undefined} squash={.24*a(3.3,.3)}/>}
    {LAND.map((b,i)=><g key={i}><Impact x={KX[i]} y={G-20} k={k(b,.4)} power={.8}/><Shards x={KX[i]} y={G} k={k(b,.7)} n={10} reach={200} color="#a57d9d"/><Puff x={KX[i]} y={G} k={k(b,.6)} s={1.1}/></g>)}{[0,1,2].map(i=><Dizzy key={i} x={KX[i]} y={G-190} t={t+i} k={t>LAND[i]+.3&&t<4.45+i*.1?.9:0}/>)}
    {t>.9&&t<SNEEZE+.5&&<><Pic name="🪰" x={326-30+20*sin(t*9)} y={56+10*sin(t*13)} size={36}/><Puff x={290} y={92} k={k(SNEEZE+.03,.5)} s={.8}/></>}
    <Heroes t={t} acts={[0,1,2,3].map(i=>poses(t,[[0,i===0?'point':'surprised'],[TIP,'surprised'],[2.2,'duck'],[3.2+i*.05,'surprised'],[4.8+i*.07,'giggle']]))} hop={HX.map((_,i)=>LAND.reduce((m,b)=>m+44*a(b+i*.02,.3),0))}/><Fly t={t} y={mix(-130,112,e(2,.8))} act={still('surprised')}/></Far>
  </View>
}
/** 打架的一團煙：手、腳、角一直冒出來，三個魔王的臉輪流露出來。k 是打得多兇 */
function Brawl({t,x=236,y=262,k=1}:{t:number;x?:number;y?:number;k?:number}){
  if(k<=0)return null
  const n=Math.floor(t/.17),speed=.4+.6*k,H:[string,string,number,number][]=[['mawking','roar',-128,-54],['ironking','angry',116,-84],['stinkking','surprised',6,-128],['ironking','surprised',-118,-70],['stinkking','angry',124,-40],['mawking','surprised',14,-122]],j=Math.floor(t/.46)
  return <g transform={`translate(${x+5*k*sin(t*41)} ${y+4*k*cos(t*37)})`}><ellipse cy={G-y+4} rx="200" ry="17" fill="#1d183844"/>
    {[0,1].map(d=>{const [who,pose,dx,dy]=H[(j+d*3)%6],u=(t/.46)%1,o=Math.min(1,sin(PI*u)*2);return <g key={d} transform={`translate(${dx*(1+.16*o)} ${dy*(1+.16*o)}) rotate(${dx*.14}) scale(${o})`}><image href={`/hero/${who}/${pose}.png`} x="-125" y="-80" width="250" height="250"/></g>})}
    <g transform={`rotate(${(n*47)%40-20}) scale(${(1+.05*sin(t*23))*(.7+.3*k)})`}><image href={`/props/fight-cloud${['','-2'][n%2]}.png`} x="-225" y="-225" width="450" height="450"/></g>
    {seq(Math.round(6*k)).map(i=>{const u=(t*speed*1.4+i*.37)%1,q=-PI*(.1+.8*((i*.618+Math.floor(t*speed*1.4+i*.37)*.29)%1));return <Pic key={i} name={['🔩','🦴','⭐','prop:sock','⚙️','🌟'][i]==='🦴'?'prop:fish-bone':['🔩','🦴','⭐','prop:sock','⚙️','🌟'][i]} x={cos(q)*(110+200*u)} y={sin(q)*(100+190*u)+170*u*u} size={48} r={u*600}/>})}</g>
}
const DAD=212, AIR:Point=[544,132]
/** 爸爸在半空中手腳亂揮 */
const Airborne=({t,x=AIR[0],y=AIR[1],size=184,r,pose}:{t:number;x?:number;y?:number;size?:number;r?:number;pose?:string})=><g transform={`translate(${x} ${y}) rotate(${r??14*sin(t*6)})`}><image href={`/hero/eric/${pose??(Math.floor(t/.3)%2?'surprised':'scared')}.png`} x={-size/2} y={-.55*size} width={size} height={size}/></g>
function Fight({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),IN=.55,OUT=2.35,PULL=3.05,BLAST=4.85,j=k(.12,IN-.12),peek=t>=OUT&&t<PULL+.35,px=t<PULL?mix(320,408,e(OUT,.35)):mix(408,290,k(PULL,.35)),u=k(BLAST,.95)
  return <View q={shake(t,IN,.6)??(t>IN?`translate(${2.4*sin(t*43)} ${1.8*cos(t*39)})`:undefined)}><Lair t={t}/>
    {t<IN&&<><Kings t={t} acts={GLARE.map(g=>poses(t,[[0,g],[.12,'jump']]))} x={KX.map(x=>mix(x,236,j))} hop={KX.map(()=>90*sin(PI*j))} right={[true,true,false]}/><C who="eric" act={still('scared')} x={306} y={G+22} size={DAD} t={t}/></>}
    {t>=IN&&<Brawl t={t}/>}<Puff x={236} y={262} k={k(IN-.03,.6)} s={1.9} color="#e6e8ef" edge="#8d92a5"/>
    {t>=BLAST&&<Airborne t={t} x={mix(250,AIR[0],u)} y={mix(240,AIR[1],u)-210*sin(PI*u)*.72} r={u<1?-720*u:undefined}/>}<Impact x={250} y={220} k={k(BLAST,.4)} power={.8}/>
    {/* 大家坐下來，一邊吃一邊看 */}
    <Heroes t={t} acts={[0,1,2,3].map(i=>poses(t,[[0,'giggle'],[IN,'surprised'],[1.5+i*.1,'eat'],[2.45,'surprised'],[3.5+i*.08,'eat'],[4.3+i*.05,'laugh'],[BLAST+.05,'surprised']]))} hop={HX.map((_,i)=>26*a(IN,.3)+20*a(BLAST,.3)+i*0)}/><Fly t={t} act={t<IN?undefined:t<BLAST?still('eat'):still('surprised')}/>
    {/* 爸爸爬出來，又被拉回去 */}
    {peek&&<><C who="eric" act={t<PULL-.3?poses(t,[[OUT,'dizzy'],[2.75,'sneak']]):still('surprised')} x={px} y={G+24} size={DAD} t={t} hop={40*a(OUT,.3)}/>{t>PULL-.12&&<g strokeLinecap="round" fill="none"><path d={`M330 330Q380 356 ${px-26} 372`} stroke={ink} strokeWidth="34"/><path d={`M330 330Q380 356 ${px-26} 372`} stroke="#d92d3c" strokeWidth="24"/><circle cx={px-22} cy="372" r="22" fill="#e8414e" stroke={ink} strokeWidth="6"/></g>}<Puff x={336} y={G} k={k(OUT,.4)} s={.5}/></>}
    {t>1.5&&t<BLAST&&HX.map((x,i)=><Pic key={i} name={['🍿','🍉','🍔','🍿'][i]} x={x-38} y={G-[92,96,118,108][i]-6*abs(sin(t*6+i))} size={56*e(1.5+i*.1,.2)}/>)}
  </View>
}
function Catch({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),hand:Point=[HX[2]-46,96],start:[number,string][]=[[0,'surprised'],[.32,'know'],[.62,'lift'],[1,'throw']]
  if(c==='丟'){
    // 沒聽清楚：大力士接住，又把他丟上去。穿過雲、碰到飛龍，再掉回打架的煙裡，又被踢出來
    const HOLD=2.05,TOSS=2.35,TOP=4.1,CLOUD=5.95,KICK=6.55,up=k(TOSS,TOP-TOSS),dn=k(TOP+.35,CLOUD-TOP-.35),rise=620*(t<TOP?up**.7:1-dn**1.6),sky=t>=TOSS&&t<CLOUD,v=k(KICK,.85),to:Point=[HX[2]-8,G-268]
    const d:Point=t<HIT?AIR:t<HOLD?[mix(AIR[0],to[0],k(HIT,.4)),mix(AIR[1],to[1],k(HIT,.4))-50*sin(PI*k(HIT,.4))]:t<TOSS?[to[0],to[1]+14*sin(PI*k(HOLD,.3))]:t<TOP+.35?[mix(to[0],400,e(TOSS,1.2)),mix(to[1],190,e(TOSS,.5))+10*sin(t*5)]:[mix(400,250,dn),mix(190,250,dn*dn)]
    return <View q={shake(raw,HIT,p*.3)??shake(t,TOSS,.5)??shake(t,CLOUD,.6)}><g transform={`translate(0 ${rise})`}><Lair t={t}/>{rise>0&&<rect x="-140" y="-780" width="1080" height="670" fill="#7a66d6"/>}{seq(6).map(i=><Puffy key={i} x={90+i*140} y={-150-i*83%420} s={1+i%3*.3} color="#ffe9f2"/>)}
        <Brawl t={t}/><Heroes t={t} acts={[0,1,2,3].map(i=>i===2?poses(t,[...start,[HIT+.1,'reach'],[HOLD-.1,'lift'],[TOSS,'throw'],[2.8,'surprised'],[KICK+.4,'facepalm'],[7.3,'surprised']]):poses(t,[[0,'surprised'],[HOLD,'happy'],[TOSS+.1,'surprised'],[KICK+.3,'laugh'],[7.3,'surprised']]))} squash={[0,0,.14*a(HOLD,.3)-.1*a(TOSS,.25),0]}/></g>
      {rise>200&&<><Pic name="prop:bird" x={(t*210)%980-90} y={96} size={78} flip/><Pic name="✈️" x={880-(t-2.6)*330} y={352} size={110}/><Fly t={t} x={620} y={210+20*sin(t*3)} size={190} act={cycle(t,.6,['surprised','happy'])}/></>}
      {sky&&(t<TOP||t>TOP+.35)&&seq(10).map(i=>{const w=(t*2.4*(t<TOP?1:-1)+i*.37)%1,y=((w+1)%1)*560-60;return <path key={i} d={`M${40+i*83} ${y}v${50+i%3*20}`} stroke="#fff" strokeWidth={4+i%3*2} strokeLinecap="round" opacity=".6"/>})}
      {t<CLOUD?<Airborne t={t} x={d[0]} y={d[1]} size={184+18*(sky?1:0)} r={t<HIT?undefined:t<TOSS?0:t<TOP?720*up:t<TOP+.35?10*sin(t*14):undefined} pose={t>=TOP&&t<TOP+.35?'cry':undefined}/>:t>=KICK&&<Airborne t={t} x={mix(250,AIR[0],v)} y={mix(240,AIR[1],v)-150*sin(PI*v)} r={v<1?-720*v:undefined}/>}
      <Impact x={250} y={230} k={k(CLOUD,.35)} power={.5}/><Impact x={260} y={220} k={k(KICK,.35)} power={.6}/><Fly t={t} y={112+(rise>1?900:0)} act={still('surprised')}/>
      <WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={AIR}/>
    </View>
  }
  // 接：大家手伸好，左邊、右邊、左邊……接到了！爸爸抱住楊捷睿
  const LAND=2.75,DOWN=3.6,HUG=4.05,fx=t<HIT?AIR[0]:track(t,[[HIT,AIR[0]],[1.9,470],[2.3,590],[LAND,HX[2]-6]]),fy=t<HIT?AIR[1]:t<LAND?mix(AIR[1],G-244,k(HIT,LAND-HIT))-34*sin(PI*k(HIT,LAND-HIT)):mix(G-244,G-110,k(DOWN,.3)),shiftTo=e(DOWN+.1,.5),sx=(i:number)=>mix(HX[i],FX[i===0?0:i+1],shiftTo)
  const run=(i:number)=>t>1.6&&t<LAND?26*sin(t*9+i*.6):0
  return <View q={shake(raw,HIT,p*.3)??shake(t,LAND,.6)} z={track(t,[[3.6,1],[4.3,1.14]])} x={track(t,[[3.6,400],[4.3,500]])} y={track(t,[[3.6,225],[4.3,250]])}><Lair t={t}/>{t>HUG&&<Rays x={520} y={260} t={t} k={e(HUG,.4)} color="#fff" o={.4}/>}<Brawl t={t} k={mix(1,.8,e(4,1))}/>
    <Heroes t={t} acts={[0,1,2,3].map(i=>i===2?poses(t,[...start,[1.65,'reach'],[LAND-.25,'lift'],[DOWN+.35,'happy'],[5.4,'flex'],[6.6,'laugh']]):poses(t,[[0,'surprised'],[1.65+i*.04,'reach'],[LAND,'happy'],...(i===0?[[DOWN+.25,'happy'],[HUG,'hug'],[6.4,'happy'],[7,'hug']] as [number,string][]:[[4.2+i*.06,'laugh'],[5.5+i*.06,'happy']] as [number,string][])]))} x={HX.map((_,i)=>i===0?mix(HX[0]+run(0),FX[0]+20,shiftTo):sx(i)+run(i))} size={HS.map((s,i)=>mix(s,FS[i===0?0:i+1],shiftTo))} hop={HX.map((_,i)=>t>1.6&&t<LAND?step(t+i*.1,12,14):i===0?40*a(HUG-.15,.35):t>4.4?18*abs(sin(t*7+i)):0)} squash={[0,0,.2*a(LAND,.3),0]} skip={t>=DOWN+.3?[0]:[]}/>
    {t<DOWN+.3?<Airborne t={t} x={t<DOWN?fx:mix(fx,FX[1],k(DOWN,.3))} y={fy+(t>LAND&&t<DOWN?12*a(LAND,.3)-10*abs(sin(t*9)):0)} r={t<LAND?undefined:-6} pose={t>=LAND?'happy':undefined} size={mix(184,236,k(HIT,1))}/>:<C who="eric" act={poses(t,[[DOWN+.3,'happy'],[HUG,'hug'],[6.4,'laugh'],[7,'hug']])} x={mix(FX[1],FX[1]-10,e(HUG,.2))} size={FS[1]} t={t} squash={.16*a(DOWN+.3,.25)+.1*a(HUG+.1,.25)}/>}
    {t>=DOWN+.3&&<C who="yang" act={poses(t,[[DOWN+.3,'happy'],[HUG-.2,'jump'],[HUG+.05,'hug'],[6.4,'happy'],[7,'hug']])} x={mix(FX[0]+20,FX[1]-74,e(HUG-.2,.3))} size={FS[0]} t={t} right hop={60*a(HUG-.2,.3)}/>}
    <Pop x={HX[2]} y={G-250} k={k(LAND,.4)}/><Hearts x={516} y={140} t={t} k={e(HUG+.1,.3)*1.1} n={6} w={230}/><Confetti t={t} k={e(LAND+.1,.3)*(1-e(6.4,.6))}/><Fly t={t} act={t<LAND?still('surprised'):cycle(t,.8,['happy','laugh'])}/>
    <WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={AIR}/>
  </View>
}

// ── 打累了、睡了 ──
const SX=[106,214,322], SY=[G,G-46,G]
/** 三個抱在一起睡：鐵甲坐中間，大嘴靠左邊、臭臭靠右邊。s 是縮多小，(x,y) 是中間那個的腳底 */
function Sleepers({t,x=SX[1],y=G,s=1,quilt=0,zzz=1,awake,r=0}:{t:number;x?:number;y?:number;s?:number;quilt?:number;zzz?:number;awake?:Act[];r?:number}){
  const b=.028*sin(t*2.6)
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s}) translate(${-SX[1]} ${-G})`}><Kings t={t} acts={awake??[still('full'),still('asleep'),still('sniff')]} x={SX} y={SY} r={awake?[0,0,0]:[9,0,-9]} squash={awake?[0,0,0]:[b,-b,b*1.1]} shadow={y===G}/>
    {!awake&&<><circle cx={SX[0]+30} cy={G-132} r={8+13*abs(sin(t*1.3))} fill="#c9f0ff" stroke="#4aa8dc" strokeWidth="4" opacity=".9"/><circle cx={SX[1]+30} cy={G-200} r={6+9*abs(sin(t*1.3+1))} fill="#c9f0ff" stroke="#4aa8dc" strokeWidth="4" opacity=".9"/></>}
    {quilt>0&&<g transform={`translate(0 ${-240*(1-quilt)})`} opacity={Math.min(1,quilt*3)} strokeLinejoin="round"><path d={`M2 ${G-66}Q110 ${G-104} 214 ${G-88}T416 ${G-68}L430 ${G+22}Q214 ${G+44} -14 ${G+22}Z`} fill="#ff9ac2" stroke={ink} strokeWidth="7"/>{seq(5).map(i=><path key={i} d={`M${24+i*80} ${G-62-i%2*14}h50l6 34h-54Z`} fill={['#ffe48a','#a9e0ff','#c8f0a0','#ffd0a0','#d6c0ff'][i]}/>)}{seq(5).map(i=><path key={i} d={`M${46+i*76} ${G-18}h46l4 30h-50Z`} fill={['#d6c0ff','#ffd0a0','#a9e0ff','#ffe48a','#c8f0a0'][i]}/>)}</g>}
    {zzz>0&&<><Zzz x={SX[1]+92} y={92} s={1.3*zzz} t={t}/><Zzz x={SX[0]-24} y={132} s={.9*zzz} t={t+1.4}/></>}{!awake&&<Flies x={SX[2]+20} y={160} t={t} n={3} r={80} s={30}/>}</g>
}
function Tired({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),STOP=1.45,SLAP=[2.1,2.8,3.5],DROP=[4.1,4.4,4.75],night=e(2.4,3.4)*.75,slow=1-e(.2,1.2),kx=[104,216,330]
  return <View q={DROP.map(b=>shake(t,b,.5)).find(Boolean)}><Lair t={t} night={night}/>
    {t<STOP?<Brawl t={t*(.55+.45*slow)} k={mix(.35,.8,slow)}/>:<><Kings t={t} acts={[0,1,2].map(i=>t<DROP[i]?poses(t,[[STOP,'tired'],...(SLAP[i]?[[SLAP[i]-.2,'reach'],[SLAP[i]+.3,'tired']] as [number,string][]:[])]):poses(t,[[DROP[i],'flat']]))} x={kx.map((x,i)=>x+(i<2?14*a(SLAP[i]-.05,.3):-14*a(SLAP[2]-.05,.3)))} squash={DROP.map(b=>.22*a(b,.3)).map((v,i)=>v+(t<DROP[i]?.035*sin(t*7+i):.03*sin(t*4+i)))} r={[4*a(SLAP[1],.3),6*a(SLAP[0],.4)-6*a(SLAP[2],.4),5*a(SLAP[1],.4)]} right={[true,t<SLAP[1]+.4,false]}/>
      {SLAP.map((b,i)=><Pop key={b} x={[166,276,268][i]} y={[232,214,236][i]} k={k(b,.3)} color="#ffd0a0"/>)}{kx.map((x,i)=><Steam key={i} x={x+(i-1)*30} y={G-200+(t>DROP[i]?90:0)} t={t*1.2+i} n={3} s={1.1}/>)}{kx.map((x,i)=>seq(2).map(j=>{const u=(t*1.1+j*.5+i*.3)%1;return <ellipse key={i+'-'+j} cx={x+(j?1:-1)*(40+34*u)} cy={(t>DROP[i]?G-80:G-190)+70*u*u} rx="6" ry="10" fill="#8bd3ff" stroke="#3a93d0" strokeWidth="3" opacity={1-u}/>}))}</>}
    <Puff x={236} y={262} k={k(STOP-.04,.8)} s={1.8} color="#e6e8ef" edge="#8d92a5"/>{DROP.map((b,i)=><Puff key={b} x={kx[i]} y={G+6} k={k(b,.5)} s={.6}/>)}
    <Five t={t} acts={[0,1,2,3,4].map(i=>poses(t,[[0,i<2?'hug':'happy'],[.7+i*.05,'surprised'],[2+i*.06,'peek'],[3.6+i*.05,'giggle'],[4.8+i*.06,i%2?'happy':'surprised'],[5.5+i*.07,'yawn']]))} right={[t<.7,false,false,false,false]} x={FX.map((x,i)=>i===0?mix(FX[1]-74,x,e(.6,.4)):x)} hop={FX.map((_,i)=>DROP.reduce((m,b)=>m+20*a(b+i*.02,.26),0))}/><Fly t={t}/>
  </View>
}
function Sleep({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),HUG=.75,COVER=3.35,snore=t>1.6?sin((t-1.6)*2.6):0,blow=Math.max(0,snore)*10*e(1.6,.5),suck=Math.min(0,snore)*9*e(1.6,.5),close=e(.1,.6),cx=(i:number)=>mix([104,216,330][i],SX[i],close),walk=e(2.5,.75)*(1-e(4.1,.7))
  return <View q={shake(t,HUG+.05,.3)}><Lair t={t} night={mix(.75,1,e(0,1))}/><Pic name="prop:moon-sleep" x={560} y={mix(-90,82,e(.2,1.4))} size={112} r={4*sin(t*1.6)}/>
    {t<HUG?<Kings t={t} acts={all(3,t,[[0,'flat'],[.2,'yawn'],[.45,'hug']],.03)} x={[0,1,2].map(cx)} y={[G,mix(G,SY[1],close),G]} right={[true,true,false]}/>:<Sleepers t={t} quilt={e(COVER,.4)} zzz={e(1.1,.4)}/>}
    {/* 打呼：一吸一吐，大家的頭髮都跟著跑 */}
    {snore>.2&&seq(4).map(i=>{const u=((t-1.6)*2.6/(2*PI)*2+i*.18)%1;return <path key={i} d={`M${392+80*u} ${200+i*34}q22 -12 44 0t44 0`} stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" opacity={.7*(1-u)}/>})}
    <Five t={t} acts={[0,1,2,3,4].map(i=>i<2?poses(t,[[0,'yawn'],[.8,'peek'],[1.9,'giggle'],[2.45,'hold'],[COVER+.05,'reach'],[4.1,'sneak'],[4.9,i?'yawn':'happy'],[5.6,i?'tired':'giggle']]):poses(t,[[0,'yawn'],[.9+i*.06,'peek'],[2+i*.05,'giggle'],[3.4+i*.05,'happy'],[4.7+i*.08,'yawn'],[5.5+i*.06,'giggle']]))} x={FX.map((x,i)=>x+blow+suck-(i<2?[62,54][i]*walk:0))} r={FX.map(()=>(blow+suck)*.5)} hop={FX.map((_,i)=>i<2&&walk>0&&walk<1?step(t+i*.1,7,12):0)}/>
    {t>2.45&&t<COVER&&<g transform={`translate(${mix(500,400,walk)} ${G-112}) rotate(${4*sin(t*8)})`}><rect x="-52" y="-26" width="104" height="56" rx="14" fill="#ff9ac2" stroke={ink} strokeWidth="6"/><path d="M-30 -20h26v22h-26ZM6 -8h28v24H6Z" fill="#ffe48a"/></g>}
    <Fly t={t} act={t>4.6?cycle(t,1,['yawn','fly']):undefined}/>
  </View>
}
/** 飛龍用被子把三個吊起來：(x,y) 是飛龍的位置 */
function Haul({t,x,y,s=1,act,tilt=0,awake,size=250,load=true,rope=401}:{t:number;x:number;y:number;s?:number;act?:Act;tilt?:number;awake?:Act[];size?:number;load?:boolean;rope?:number}){
  const by=y+rope*s,w=214*s
  return <>{load&&<><g stroke={ink} strokeWidth={11*s} fill="none" strokeLinecap="round"><path d={`M${x-14*s} ${y+30*s}L${x-w} ${by-70*s}M${x+14*s} ${y+30*s}L${x+w} ${by-70*s}`}/></g><g stroke="#e8b36a" strokeWidth={6*s} fill="none" strokeLinecap="round"><path d={`M${x-14*s} ${y+30*s}L${x-w} ${by-70*s}M${x+14*s} ${y+30*s}L${x+w} ${by-70*s}`}/></g>
      <Sleepers t={t} x={x} y={by} s={s} zzz={.8} awake={awake} r={tilt}/>
      <g transform={`rotate(${tilt} ${x} ${by})`} strokeLinejoin="round"><path d={`M${x-w} ${by-74*s}Q${x-w*.7} ${by+66*s} ${x} ${by+70*s}T${x+w} ${by-74*s}Q${x+w*.6} ${by-4*s} ${x} ${by-4*s}T${x-w} ${by-74*s}Z`} fill="#ff9ac2" stroke={ink} strokeWidth={8*s}/>{seq(5).map(i=><path key={i} d={`M${x+(i-2)*78*s-24*s} ${by+(24-abs(i-2)*9)*s}h${48*s}l${-6*s} ${26*s}h${-38*s}Z`} fill={['#ffe48a','#a9e0ff','#c8f0a0','#ffd0a0','#d6c0ff'][i]}/>)}</g></>}
    <C who="flydragon" act={act??cycle(t,.34,['climb','lift'])} x={x} y={y+size*.42*s+8*s*sin(t*12)} size={size*s} t={t} right shadow={false} r={4*sin(t*12)}/></>
}
function Away({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),TIE=1.15,LIFT=1.7,GO=3.1,s=.8,ROPE=342,up=t<LIFT?0:t<GO?26*abs(sin((t-LIFT)*4.4))*e(LIFT,.3):26*abs(sin((GO-LIFT)*4.4))+560*k(GO,2.7)**1.7,fly=t>=TIE,x=mix(200,300,k(GO,2.6)),AF=5.25,af=k(AF,1.1),by=G-up,y=by-ROPE*s,push=t>LIFT&&t<GO
  return <View q={shake(t,LIFT+.72,.3)}><Lair t={t} night={1}/><Pic name="prop:moon-sleep" x={560} y={82} size={112} r={4*sin(t*1.6)}/>
    {fly?<Haul t={t} x={x} y={y} s={s} rope={ROPE} tilt={t>GO?4*sin(t*2.2):2*sin(t*9)*(push?1:0)}/>:<><Sleepers t={t} quilt={1}/><Fly t={t} x={mix(690,200,e(0,.8))} y={mix(112,60,e(0,.8))} size={mix(150,230,e(0,.8))} act={still('fly')} right/></>}<Puff x={SX[1]} y={G-40} k={k(TIE-.04,.5)} s={1.8}/>{t>AF&&<Haul t={t} x={mix(400,700,af)} y={mix(104,26,af)} s={.21} rope={ROPE} tilt={6*sin(t*3)}/>}
    {t>LIFT&&t<GO+.6&&seq(5).map(i=>{const u=(t*1.8+i/5)%1;return <ellipse key={i} cx={x+(i-2)*34*(1+u)} cy={Math.max(10,y+30)+60*u*u} rx="7" ry="11" fill="#8bd3ff" stroke="#3a93d0" strokeWidth="3" opacity={1-u}/>})}
    {/* 大家在下面推，再輕輕揮手 */}
    <Five t={t} acts={[0,1,2,3,4].map(i=>poses(t,[[0,i===1?'tired':'giggle'],[.3+i*.06,'sneak'],[LIFT,i===3?'lift':'push'],[GO+.05,'surprised'],[3.7+i*.08,i%2?'happy':'wave'],[4.9+i*.05,i%2?'wave':'happy']]))} x={FX.map((v,i)=>v-[64,58,50,40,30][i]*e(.4,.7)*(1-e(GO+.3,.7)))} hop={FX.map((_,i)=>push?step(t+i*.07,8,15):t>4?16*abs(sin(t*6+i)):0)}/>
    {push&&seq(4).map(i=><Puff key={i} x={430+i*50} y={G+6} k={(t*1.6+i*.27)%1} s={.4}/>)}
  </View>
}

// ── 送到天上去 ──
function Night({t,ground=0}:{t:number;ground?:number}){
  return <><Backdrop stops={['#120f36','#2a2768','#5b4b9e']}/>{seq(64).map(i=><circle key={i} cx={i*191%900-50} cy={i*67%470-10} r={1.6+i%4*.9} fill="#fff6cf" opacity={.55+.4*sin(t*2+i)}/>)}
    {seq(4).map(i=><Puffy key={i} x={(i*270-t*16+1200)%1200-180} y={[70,392,214,430][i]} s={.8+i%3*.25} color="#4a449066"/>)}{ground>0&&<g transform={`translate(0 ${230*(1-ground)})`}><path d="M-120 402Q80 352 250 392T600 384Q760 356 920 398V620H-120Z" fill="#3b3470" stroke="#1f1a47" strokeWidth="7"/><path d="M-120 432Q200 398 460 428T920 424V620H-120Z" fill="#4b4289"/></g>}</>
}
function Last({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),hand:Point=[322,104],MAKE:Point=[572,250],OVER=2.15,DROP=2.95,LAND=3.4,x0=214,y0=70,ho=.62,hx=t<DROP+.2?mix(x0,574,e(OVER,.75)):mix(574,-260,k(DROP+.2,1.6)**1.5),hy=y0-(t<DROP+.2?58*e(OVER,.75):58)+8*sin(t*3),load=t<DROP,u=k(DROP,LAND-DROP),big=1+.12*p
  const carry=<Haul t={t} x={hx} y={hy} s={ho} load={load} act={t<1.6?poses(t,[[0,'climb'],[.32,'know'],[.62,'lift'],[1,'throw']]):t<DROP?undefined:cycle(t,.5,['fly','happy'])} tilt={3*sin(t*2.4)}/>,shot=<WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={MAKE}/>,fromY=hy+(150+75+176)*ho
  const pop=<><Puff x={MAKE[0]} y={MAKE[1]+30} k={k(HIT,.7)} s={1.7} color="#fff" edge="#c9c4f0"/><Spark x={MAKE[0]} y={MAKE[1]+30} t={t} k={t>HIT&&t<2.7?1.4:0} r={170} n={8}/></>
  if(c==='月'){
    // 月公公笑咪咪的，聞到臭臭魔王的味道，臉越來越綠
    const MY=292,MS=318*big,SMELL=4,SICK=4.7,g=e(4.2,1.1),ky=MY-MS*.3,face=t<3.6?'moon-happy':t<SMELL?'moon-sleep':t<SICK?'moon-shock':t<6.4?'moon-dizzy':'moon-cry'
    return <View q={shake(raw,HIT,p*.4)??shake(t,LAND,.4)}><Night t={t}/>
      {t>=HIT&&<Dark k={.6*g} tint={[.14,.4,.02]}><Pic name={'prop:'+face} x={MAKE[0]+(t>SICK?6*sin(t*22)*(1-e(6.2,1)):0)} y={MY} size={MS*e(HIT,.3)} r={5*sin(t*2)+(t>SICK?7*sin(t*3.4):0)} h={1-.1*a(LAND,.3)-(t>SMELL&&t<SICK?.05*sin(t*10):0)}/></Dark>}{t>LAND+.3&&<Stink x={MAKE[0]} y={ky+24} t={t*1.3} k={e(LAND+.3,.5)} n={6} w={330} h={150}/>}
      {!load&&<Sleepers t={t} x={MAKE[0]} y={mix(fromY,ky,u*u)} s={mix(ho,.56,u)} zzz={.9*u}/>}{t>SMELL&&<Fog from={[MAKE[0]+30,ky-20]} to={[MAKE[0]-100,MY+10]} k={e(SMELL,.5)} t={t} w={46} o={.7*(1-e(5.6,.8))} colors={['#c9d64a','#a9b92f','#e3eb86']}/>}
      <Flies x={MAKE[0]+90} y={ky-50} t={t} n={3} r={80} s={26}/>{t>SICK&&<Bubbly t={t} x={MAKE[0]} y={MY} r={MS*.4}/>}{carry}{pop}{shot}
    </View>
  }
  if(c==='雲'){
    // 雲被坐得越來越低，最後只好伸出兩隻腳，用走的
    const WALK=5.15,sink=track(t,[[LAND,0],[LAND+.3,34],[LAND+.7,10],[4.3,50],[4.6,30],[WALK-.1,70],[WALK+.2,-4]]),cy=MAKE[1]+14+sink,CS=290*big,cry=t>LAND+.32,walk=e(WALK-.1,.3),stepY=walk>0?9*abs(sin(t*8)):0,legs=[0,1].map(i=>sin(t*8+i*PI))
    return <View q={shake(raw,HIT,p*.4)??shake(t,LAND,.6)??shake(t,WALK,.4)}><Night t={t} ground={e(4.3,.8)}/>
      {walk>0&&legs.map((l,i)=><g key={i} strokeLinecap="round" strokeLinejoin="round"><path d={`M${MAKE[0]+(i?46:-46)} ${cy+CS*.2-stepY}L${MAKE[0]+(i?46:-46)-22*l} ${mix(cy+50,430-18*Math.max(0,l),walk)}`} stroke={ink} strokeWidth="21"/><path d={`M${MAKE[0]+(i?46:-46)} ${cy+CS*.2-stepY}L${MAKE[0]+(i?46:-46)-22*l} ${mix(cy+50,430-18*Math.max(0,l),walk)}`} stroke="#fff" strokeWidth="11"/><ellipse cx={MAKE[0]+(i?46:-46)-22*l-9} cy={mix(cy+50,434-18*Math.max(0,l),walk)} rx={24*walk} ry={12*walk} fill="#ff6a5a" stroke={ink} strokeWidth="6"/></g>)}
      {!load&&<Sleepers t={t} x={MAKE[0]} y={mix(fromY,cy-CS*.21-stepY,t<LAND?u*u:1)} s={mix(ho,.56,u)} zzz={.9*u}/>}
      {t>=HIT&&<Pic name={cry?'prop:cloud-cry':'prop:cloud-happy'} x={MAKE[0]+(t>LAND?3*sin(t*37)*(1-walk):0)} y={cy-stepY+(cry?.08:-.13)*CS} size={CS*e(HIT,.3)} w={1+.12*a(LAND,.35)} h={1-.22*a(LAND,.35)}/>}
      {t>LAND+.2&&seq(6).map(i=>{const v=(t*1.5+i/6)%1,d=i%2?1:-1;return <ellipse key={i} cx={MAKE[0]+d*(CS*.4+40*v)} cy={cy-30+80*v*v-50*v} rx="8" ry="13" fill="#8bd3ff" stroke="#3a93d0" strokeWidth="3" opacity={1-v}/>})}{t>WALK&&<Steam x={MAKE[0]-CS*.42} y={cy+10} t={t*1.7} n={3} s={1}/>}{carry}{pop}{shot}
    </View>
  }
  // 星：醒來一看，好高！三個嚇得抱在一起，誰也不敢下來
  const WAKE=4.15,STAR=346,SS=250*big,top=STAR-SS*.3,rock=t>LAND?6*sin((t-LAND)*3.4)*mix(1,.6,e(5,1)):0
  return <View q={shake(raw,HIT,p*.4)??shake(t,LAND,.4)??shake(t,WALK2,.3)}><Night t={t}/>
    <Pic name={t<WAKE+.4?'prop:moon-sleep':'prop:moon-happy'} x={118} y={mix(520,338,e(3.3,1))} size={176} r={5*sin(t*3)}/>
    <g transform={`rotate(${rock} ${MAKE[0]} ${STAR})`}>{t>=HIT&&<><Pic name="⭐" x={MAKE[0]} y={STAR} size={SS*e(HIT,.3)*(1+.03*sin(t*5))} h={1-.1*a(LAND,.3)}/>{t>HIT+.3&&<g transform={`translate(${MAKE[0]} ${STAR+22}) scale(${SS/236})`}><circle cx="-24" cy="-6" r="8" fill={ink}/><circle cx="24" cy="-6" r="8" fill={ink}/><path d={t<LAND||t>5?'M-20 14Q0 38 20 14':'M-14 22Q0 10 14 22'} stroke={ink} strokeWidth="7" fill={t>5?'#ff7a6a':'none'} strokeLinecap="round" strokeLinejoin="round"/></g>}</>}
      {!load&&<Sleepers t={t} x={MAKE[0]} y={mix(fromY,top,u*u)} s={mix(ho,.7,u)} zzz={t<WAKE?.9*u:0} awake={t>=WAKE?[0,1,2].map(i=>poses(t,[[WAKE+i*.12,'surprised'],[4.95+i*.05,'scared'],[6.3+i*.06,'cry'],[7.2,'scared']])):undefined}/>}</g>
    {t>4.95&&seq(8).map(i=>{const v=(t*1.4+i/8)%1;return <ellipse key={i} cx={MAKE[0]+(i-3.5)*52} cy={130-20*sin(i*2)+90*v*v-40*v} rx="7" ry="11" fill="#8bd3ff" stroke="#3a93d0" strokeWidth="3" opacity={1-v}/>})}{t>WAKE&&t<4.95&&<text x={MAKE[0]-150} y={104} fontSize="84" fontWeight="900" fill="#ffe14d" stroke={ink} strokeWidth="12" paintOrder="stroke">!</text>}
    {/* 腳底下是小小的山 */}<g transform={`translate(0 ${90*(1-e(4.3,.7))})`}><path d="M-120 442L60 418L150 436L300 414L470 440L640 420L800 438L920 424V520H-120Z" fill="#3b3470" stroke="#1f1a47" strokeWidth="6"/></g>{carry}{pop}{shot}
  </View>
}
const WALK2=4.95
/** 臉上冒出來的小泡泡：想吐 */
const Bubbly=({t,x,y,r}:{t:number;x:number;y:number;r:number})=><>{seq(5).map(i=>{const u=(t*.9+i/5)%1,q=-PI*(.15+i*.17);return <circle key={i} cx={x+cos(q)*r*(.9+.4*u)} cy={y+sin(q)*r*(.9+.4*u)} r={5+9*u} fill="#dff0a0" stroke="#7f9a2a" strokeWidth="3" opacity={1-u}/>})}</>

export const reels:Reel[]=[kingReel('threekings','三個魔王',{back:Back,dad:Dad,save:Save,send:Send,ask:Ask,most:Most,crash:Crash,fight:Fight,catch:Catch,tired:Tired,sleep:Sleep,away:Away,last:Last},cheer)]
