import {useId,type ReactNode} from 'react'
import {PI,Pop,Zzz,abs,cos,ink,seq,sides,sin,timing,type Point,type Reel,type Shot} from './ReelKit'
import {GROUND as G,Impact,Speed,Tile,clamp,mix,poses,shake,stop,track} from './CrewKit'
import {Bitten} from './PullDoor'
import {Backdrop,Belly,Bulge,C,Car,Dizzy,Fog,HIT,Hearts,Iris,Lump,MawHill,NameSlam,Peak,Pic,Puff,Puffy,Shards,Spark,Stand,Steam,Suck,Valley,View,WordShot,bounce,cycle,kingReel,lerp,on,repeat,step,still,toss} from './KingKit'
import {swipe} from '../../anim/shape'
import {cheer} from '../../lib/sfx'

// 《大嘴魔王》：他吃什麼字就變成什麼。舞台左邊是魔王（面向右），右邊是楊捷睿（面向左）；
// 選字的頁都同一套：推好的字飛到楊捷睿手上，1 秒丟出去，1.5 秒進嘴巴，煙一散就變了。
// 爸爸在肚子裡的那幾段，用魔王肚子上的一扇圓窗看進去。

/** 等他選字的時候大家站的位子：魔王、楊捷睿、爸爸 */
const S=400, BX=245, YX=655, YS=262, DX=742
const mouthAt=(x=BX,s=S,y=G):Point=>on(x,y,s,.47,.55,true)
const gutAt=(x=BX,s=S,y=G):Point=>on(x,y,s,.47,.74,true)
const GREEN=['#d4f5a6','#7fb54a'] as const, GOLD=['#ffe79a','#d9a63c'] as const, GREY=['#d5dcec','#8792b0'] as const
const Tire=({x,y,r,rot=0}:{x:number;y:number;r:number;rot?:number})=><g transform={`translate(${x} ${y}) rotate(${rot})`}><circle r={r} fill="#2f2a44" stroke={ink} strokeWidth={r*.16}/><circle r={r*.46} fill="#dfe6f2" stroke={ink} strokeWidth={r*.1}/>{seq(4).map(i=><path key={i} d={`M0 ${-r*.4}V${r*.4}`} stroke="#7a819c" strokeWidth={r*.14} transform={`rotate(${45*i})`}/>)}</g>

// ── 第一段：山洞是一張嘴 ──
const HILL=214, HS=1.12
function Cave({t}:Shot){
  const {k,ease:e,span}=timing(t),scroll=track(t,[[0,-330],[2.3,0]])
  const inhale=span(2.7,3.55,.3),exhale=span(3.9,4.9,.25)
  const cx=track(t,[[0,900],[.75,668],[2.3,610],[2.75,602],[3.5,566],[3.95,572],[4.5,636],[5.1,628],[6.2,486]])
  const dad=poses(t,[[0,'happy'],[.55,'point'],[1.7,'laugh'],[2.7,'surprised'],[3.95,'stinky'],[5,'point'],[5.6,'happy']]).pose
  const boy=poses(t,[[0,'laugh'],[.7,'surprised'],[1.6,'point'],[2.7,'surprised'],[3.95,'stinky'],[5,'scared'],[5.7,'peek']]).pose
  const M:Point=[HILL+scroll,300]
  return <View z={track(t,[[0,1],[2.4,1.02],[4,1.07],[6.2,1.13]])} x={track(t,[[0,400],[6.2,330]])} y={240}>
    <Valley t={t} scroll={scroll}/>
    <MawHill x={HILL+scroll} s={HS} t={t} open={.86+.05*sin(t*2)+.14*inhale-.2*exhale} glint={t<3?k(1.5,.6):k(5.1,.6)}/>
    <Suck x={M[0]} y={M[1]} t={t} k={inhale}/>
    {/* 山洞會呼吸：葉子被吸進去，又被熱熱臭臭的一口氣吹出來 */}
    {seq(7).map(i=>{const u=k(2.72+i*.05,.75),v=k(3.95+i*.05,.95),P:Point=[500+i*48,392-(i%3)*46],q=v>0?lerp([M[0],M[1]],[560+i*44,120+i%4*70],v):lerp(P,M,u*u)
      return (v<1)&&(u<1||v>0)&&t>.8&&<Pic key={i} name="prop:leaf" x={q[0]} y={q[1]-(v>0?60*sin(PI*v):0)} size={u>0||v>0?46:40} r={i*70+(u+v)*540}/>})}
    <Fog from={[M[0]+60,M[1]+20]} to={[700,250]} k={k(3.92,.5)} t={t} w={110} o={exhale*.9} colors={['#fff3d9','#ffe0b0','#e6d58a']}/>
    <Car x={cx} t={t} s={.98} spin={t<2.5||t>5.1?1:-.4} front={['eric',dad]} rear={['yang',boy]} hop={t<2.4?7*abs(sin(t*11)):0} r={-3*inhale+4*exhale+(t<2.4?1.6*sin(t*13):0)} lights={.8*e(5,.3)}/>
  </View>
}

function Mouth({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),UP=1.62,art=t>=UP+.12
  const cx=track(t,[[0,486],[.5,470],[.95,466],[1.25,600],[1.6,668],[4.5,662],[6.2,566]]),pull=e(4.6,.4)
  const dad=t<.5?'happy':cycle(t,.42,t<2.6?['scared','surprised','flee']:t<4.5?['scared','duck','surprised']:['flee','surprised','scared']).pose
  const boy=t<.4?'peek':cycle(t+.2,.42,t<2.6?['surprised','flee','scared']:t<4.5?['surprised','scared','point']:['scared','flee','surprised']).pose
  const act=poses(t,[[UP,'happy'],[2.05,'roar'],[2.95,'laugh'],[3.6,'lick'],[4.4,'smug'],[4.65,'gape']])
  const size=mix(330,430,e(UP,.3)),x=mix(HILL,232,e(UP,.4)),hop=t<2.05?150*sin(PI*k(UP,.42)):t>2.95&&t<3.6?13*abs(sin(t*11)):0
  return <View z={track(t,[[0,1.13],[.5,1.16],[1.6,1.04],[2.2,1],[6.2,1.03]])} x={track(t,[[0,330],[1.6,390],[2.2,400]])} y={track(t,[[0,240],[2.2,225]])} q={shake(t,.98,.35)??shake(t,2.05,.95)}>
    <Valley t={t}/>
    {!art&&<MawHill x={HILL+(t>.98?7*sin(t*60):0)} s={HS*(1+.05*a(1.3,.34))} y={G+6-46*e(1.3,.3)} t={t} open={t<.5?.86:track(t,[[.5,.86],[.8,.35],[1,.5],[1.35,1]])} eyes={track(t,[[.42,0],[.62,1]])*(1-.95*a(.8,.12))} look={track(t,[[.62,-1],[.78,-1],[.95,1]])} horn={e(1,.4)}/>}
    {art&&<><Shards x={232} y={G-20} k={k(2.05,.8)} n={16} reach={300} color="#b98a52"/><C who="mawking" act={act} x={x+(t>3&&t<3.6?4*sin(t*40):0)} size={size*(1+.1*pull*(t>4.65?1:0))} right t={t} hop={hop} squash={.22*a(2.03,.28)}/></>}
    <Puff x={HILL+16} y={G-130} k={k(UP,.75)} s={2.2} color="#ffe9d2" edge="#d9a98a"/>
    <Impact x={240} y={G} k={k(2.05,.45)} power={.8} color="#ffb02e"/>
    {t>4.65&&<Suck x={mouthAt(232,470)[0]} y={mouthAt(232,470)[1]} t={t} k={pull}/>}
    {t>1.05&&t<1.7&&seq(3).map(i=><Puff key={i} x={cx-80+i*90} y={G-14} k={k(1.08+i*.12,.4)} s={.42}/>)}
    <Car x={cx} t={t} s={.98} spin={t<.6?.8:t<1.7?-2.4:t<4.6?0:-2} front={['eric',dad]} rear={['yang',boy]} hop={t>.55&&t<1?20*abs(sin((t-.55)*7)):14*a(2.05,.3)} r={t>1.7&&t<4.6?1.3*sin(t*46):t>4.6?-4+1.5*sin(t*40):0} lights={.8*(1-e(1,.3))}/>
    {/* 他連自己的名字都吃 */}
    {t>4.7&&seq(7).map(i=>{const u=((t-4.7)*.9+i*.37)%1,m=mouthAt(232,470);return <Pic key={i} name="prop:leaf" x={mix(860,m[0],u*u)} y={mix(120+i*48,m[1],u*u)} size={44*(1-u*.5)} r={i*60+u*600} o={k(4.7,.3)}/>})}
    <NameSlam text="大嘴魔王" t={t} at={2.3} gone={4.85} x={548} y={86} size={96} eat={mouthAt(232,470)}/>
  </View>
}

function Eaten({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),LICK=.98,IN=1.5,GULP=2.42,BURP=4.05
  const size=t<IN?mix(473,440,k(IN-.1,.1)):t<GULP?430:mix(430,S,e(GULP,.4)),bx=mix(232,BX,e(GULP,.4))
  const m=mouthAt(232,460),reel=k(1.16,IN-1.16)**1.5,car0=track(t,[[0,566],[LICK,520]]),pull=t<LICK
  const cp:Point=lerp([car0,G],[m[0]+16,m[1]+36],reel)
  const act=poses(t,[[0,'gape'],[IN,'chomp'],[GULP,'happy'],[2.78,'full'],[3.62,'belly'],[BURP,'burp'],[4.75,'surprised'],[5.2,'smug'],[5.8,'laugh']])
  const boy=poses(t,[[0,'scared'],[.34,'jump'],[.95,'fall'],[1.35,'surprised'],[2.3,'cry'],[3.1,'angry'],[3.7,'point'],[4.3,'duck'],[5,'surprised'],[5.55,'stomp']])
  const throwOut=k(.34,.6),boyX=mix(car0+66,YX,throwOut),jaw=t>IN&&t<GULP?.07*abs(sin((t-IN)*10)):0
  const gulp=k(2.1,.42),belly=gutAt(bx,size),tireX=track(t,[[BURP,m[0]+30],[4.72,600],[5.1,610],[6.2,770]]),tireY=t<4.72?mix(m[1],G-196,k(BURP,.67))-120*sin(PI*k(BURP,.67)):t<4.95?G-196-90*sin(PI*k(4.72,.4))+200*k(4.72,.4)**2:G-34-bounce(t-5,60)
  const tip:Point=t<1.1?lerp(m,[car0-120,G-70],k(LICK,.12)):[cp[0]-90*(1-reel),cp[1]-60*(1-reel)]
  return <View z={track(t,[[0,1.03],[1.4,1.12],[1.8,1.1],[2.6,1]])} x={track(t,[[0,400],[1.4,350],[2.6,400]])} y={track(t,[[0,225],[1.4,250],[2.6,225]])} q={shake(t,IN,.8)??shake(t,GULP,.35)}>
    <Valley t={t}/>
    {pull&&<Suck x={m[0]} y={m[1]} t={t} k={1-e(.8,.2)}/>}
    {t>=2.1&&t<GULP+.3&&<Bulge x={mix(m[0]+34,belly[0]+120,gulp)} y={mix(m[1],belly[1],gulp)} r={62*sin(PI*Math.min(1,gulp*.85))}/>}
    <C who="mawking" act={act} x={bx+(t>3.62&&t<BURP?5*sin(t*40):0)} size={size} right t={t} hop={t>=GULP&&t<2.78?60*sin(PI*k(GULP,.36)):0} squash={jaw+.2*a(IN,.2)-(t>3.62&&t<BURP?.05*sin(t*30):0)+.16*a(2.78,.26)}/>
    {/* 車燈在肚子裡亮著，照來照去 */}
    {t>2.78&&t<BURP&&<Lump x={belly[0]+44*sin(t*5)} y={belly[1]-6+16*cos(t*7)} r={52*e(2.78,.25)} turn={16*sin(t*7)}/>}
    {t>=LICK&&t<IN&&<g fill="none" strokeLinecap="round"><path d={`M${m[0]-20} ${m[1]+20}Q${mix(m[0],tip[0],.5)} ${m[1]+30+70*(1-reel)} ${tip[0]+30} ${tip[1]+14}`} stroke="#173a9c" strokeWidth="50"/><path d={`M${m[0]-20} ${m[1]+20}Q${mix(m[0],tip[0],.5)} ${m[1]+30+70*(1-reel)} ${tip[0]+30} ${tip[1]+14}`} stroke="#2f6df0" strokeWidth="38"/></g>}
    {t<IN&&<Car x={cp[0]} y={cp[1]} t={t} s={mix(.98,.3,reel)} spin={-2} r={t>1.1?-22*reel+10*sin(t*40):-4+1.5*sin(t*40)} front={['eric',t<.3?'flee':t<.8?'push':'surprised']} rear={t<.34?['yang','scared']:undefined} shadow={t<1.16}/>}
    {t>=1.1&&t<IN&&<g transform={`translate(${cp[0]} ${cp[1]-60*(1-reel*.6)}) scale(${1-reel*.6})`} fill="none" strokeLinecap="round">{[-66,6].map(q=><g key={q}><path d={`M${q} -66q34 66 -4 128`} stroke="#173a9c" strokeWidth="38"/><path d={`M${q} -66q34 66 -4 128`} stroke="#2f6df0" strokeWidth="26"/></g>)}</g>}
    <Impact x={m[0]} y={m[1]} k={k(IN,.42)} power={.8}/>
    {t>=.34&&<C who="yang" act={boy} x={boyX} size={YS} t={t} right={t<.95} hop={t<.94?46*(1-throwOut)+190*sin(PI*throwOut):t>5.55?10*abs(sin(t*12)):0} squash={.2*a(.94,.24)+.14*a(4.72,.2)}/>}
    {t>=BURP&&<Tire x={tireX} y={tireY} r={34} rot={t*520}/>}
    <Fog from={[m[0]+20,m[1]-30]} to={[560,170]} k={k(BURP,.35)} t={t} w={70} o={1-e(4.6,.5)} colors={['#fff','#e8e2f2','#cfc6e0']}/>
    <Pop x={612} y={G-200} k={k(4.72,.36)}/>
  </View>
}

/** 選「給他吃」時的開頭：字飛進嘴裡、嚼兩下。回傳魔王這時候的樣子 */
const eating=(t:number):[number,string][]=>[[0,'smug'],[.3,'surprised'],[.62,'lick'],[1,'gape'],[HIT,'chomp']]
const thrower=(t:number,more:[number,string][])=>poses(t,[[0,'ponder'],[.3,'know'],[.6,'lift'],[1,'throw'],...more])

function Feed({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),NEW=2.16,hand:Point=[YX-54,150]
  const chew=t>HIT&&t<NEW?.08*abs(sin((t-HIT)*11)):0,swell=1+.1*p*k(1.8,.3)
  if(c==='蛙'){
    // 一下比一下高，第四下跳到看不見；掉下來變回原來的樣子
    const J=[[2.66,.52,90],[3.24,.62,190],[3.92,.78,330],[4.76,1.36,920]],now=J.find(j=>t>=j[0]&&t<j[0]+j[1]),LAND=6.12,BACK=6.5
    const hop=now?toss((t-now[0])/now[1],now[2]*(.8+.4*p)):0,lands=[3.18,3.86,4.7,LAND]
    const act=t<NEW?poses(t,eating(t)):t<LAND?{pose:now?'frogJump':'frog',since:now?9:Math.min(...lands.map(l=>t>=l?t-l:9),t-NEW)}:poses(t,[[LAND,'flat'],[BACK,'dizzy'],[7.45,'angry']])
    const high=now&&now[2]>800?hop:0,boom=lands.reduce((m,l)=>m+bounce(t-l,l===LAND?70:34,9,4),0)
    const q=shake(raw,HIT,p*.4)??lands.map((l,i)=>shake(t,l,.25+.22*i)).find(Boolean)
    return <View q={q}>
      <Valley t={t} drop={Math.min(120,high*.16)}/>
      {t>=LAND&&<Pic name="prop:ground-crack" x={BX} y={G-6} size={330*(.6+.4*k(LAND,.1))} h={.8} o={1-e(7.4,.5)}/>}
      {t>5.05&&t<LAND&&<Spark x={BX} y={58} t={t*1.6} k={sin(PI*k(5.05,.9))} r={26} n={4}/>}
      {t>4.76&&t<LAND&&<ellipse cx={BX} cy={G+4} rx={120*(.35+.65*k(5.7,.4))} ry="14" fill="#1d183866"/>}
      <C who="mawking" act={act} x={BX} size={t<NEW?S*swell:S*1.04} right t={t} hop={hop+Math.min(120,high*.16)*0} squash={chew+(now?-.1:0)+lands.reduce((m,l)=>m+.26*a(l,.22),0)+(!now&&t>NEW&&t<LAND?.12*sin((t-NEW)*26):0)}/>
      <Puff x={BX} y={G-150} k={k(NEW-.06,.7)} s={1.9} color={GREEN[0]} edge={GREEN[1]}/><Puff x={BX} y={G-60} k={k(BACK-.06,.6)} s={1.6}/>
      {lands.map((l,i)=><Shards key={l} x={BX} y={G-6} k={k(l,.6)} n={8+i*2} reach={150+60*i} color="#b98a52" size={13}/>)}
      <Dizzy x={BX+6} y={G-300} t={t} k={e(6.6,.2)*(1-e(7.4,.2))}/>
      <C who="yang" act={thrower(t,[[1.65,'know'],[NEW,'surprised'],[2.7,'laugh'],[3.9,'giggle'],[4.8,'surprised'],[5.6,'duck'],[LAND+.1,'surprised'],[6.7,'laugh'],[7.5,'point']])} x={YX} size={YS} t={t} hop={boom}/>
      <WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={mouthAt()} eaten/>
    </View>
  }
  // 豹：快到看不見，繞了兩圈，鏡頭追上去，砰，整座山
  const CUT=4.02,CRASH=5.02,BACKH=6.02,HOME=6.62,chase=t>=CUT&&t<HOME
  const run=(at:number,d:number,from=1050)=>t>=at&&t<at+d?mix(from,-280,k(at,d)):null
  const px=t<2.62?BX:run(2.62,.34,BX)??run(3.06,.42)??run(3.6,.36)??-400
  const roadway=t<CUT?0:t<CRASH?(t-CUT)*3000+1200*(t-CUT)**2:mix(4200,0,k(BACKH,.6)**.8)
  const cat=t<CRASH?430-150*k(CRASH-.16,.16):t<BACKH?track(t,[[CRASH,268],[CRASH+.14,250],[BACKH,262]]):mix(262,BX,k(BACKH,.6))
  const act=t<NEW?poses(t,eating(t)):t<CRASH?{pose:'leopard',since:t-NEW}:poses(t,[[CRASH,'leopardDizzy'],[HOME,'dizzy'],[7.4,'angry']])
  const mx=t<CRASH?mix(-900,-20,k(CRASH-.5,.5)):-20+roadway-4200
  return <View q={shake(raw,HIT,p*.4)??shake(t,CRASH,1)} z={track(t,[[CUT,1],[CUT+.1,1.06],[CRASH,1.12],[BACKH,1.06],[HOME,1]])} x={chase?track(t,[[CUT,400],[CRASH,300],[HOME,400]]):400}>
    <Valley t={t} scroll={roadway}/>
    {chase&&<g transform={`translate(${mx} 0) rotate(${t>CRASH&&t<BACKH?1.5*sin(t*50)*(1-k(CRASH,.5)):0} 100 ${G})`}><Peak x={30} y={G+14} w={560} h={392} color="#8b7bb8" shade="#6f5fa0" line={8}/>
      {t>CRASH&&<g fill="none" stroke={ink} strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">{seq(7).map(i=><path key={i} d={`M190 230l${cos(i*.9+1.9)*46} ${sin(i*.9+1.9)*46}l${cos(i*.9+2.3)*40} ${sin(i*.9+2.3)*40}`}/>)}</g>}</g>}
    {px>-300&&!chase&&t<CUT&&<C who="mawking" act={act} x={px} size={t<NEW?S*swell:S*1.05} right={t<NEW} t={t} hop={t>2.62?step(t,24,19):0} squash={chew+(t>NEW&&t<2.62?.1+.05*sin(t*40):0)}/>}
    {t>2.6&&t<CUT&&<Speed t={t} k={.7}/>}{chase&&t<CRASH&&<Speed t={t*1.6} k={1}/>}{t>=BACKH&&t<HOME&&<Speed t={t} k={.9} dir={1}/>}
    <C who="yang" act={t<NEW?thrower(t,[[1.65,'know']]):t<HOME?poses(t,[[NEW,'surprised'],[3.2,'dizzy'],[3.5,'surprised'],[3.75,'dizzy']]):poses(t,[[6,'duck'],[HOME+.1,'laugh'],[7.4,'point']])} x={chase?YX+roadway:YX} size={YS} t={t} flip={t>3.14&&t<3.5?360*k(3.14,.34):t>3.68&&t<4?360*k(3.68,.3):undefined} hop={0}/>
    {(chase||t>=HOME)&&<C who="mawking" act={act} x={cat} size={S*1.05} right={t>=HOME} t={t} hop={t<CRASH?step(t,20,20):t<BACKH?mix(120,0,k(CRASH+.25,.3)**2):150*sin(PI*k(BACKH,.6))} flip={t>=BACKH&&t<HOME?720*k(BACKH,.6):undefined} squash={(t>=CRASH&&t<CRASH+.25?.3:0)+.2*a(HOME,.24)}/>}
    <Puff x={BX} y={G-150} k={k(NEW-.06,.7)} s={1.9} color={GOLD[0]} edge={GOLD[1]}/><Puff x={BX} y={G-90} k={k(HOME-.05,.6)} s={1.7}/>
    <Impact x={196} y={236} k={k(CRASH,.5)} power={1}/><Shards x={190} y={230} k={k(CRASH,1)} n={18} reach={330} color="#8b7bb8" size={22}/>
    {t>CRASH+.2&&t<BACKH+.2&&seq(9).map(i=>{const u=k(CRASH+.22+i*.05,.6);return u>0&&<circle key={i} cx={70+i*48} cy={mix(20,G-10,u*u)} r={13+i%3*7} fill="#fff" stroke="#c3d3ea" strokeWidth="4"/>})}
    <Dizzy x={t<BACKH?266:BX+6} y={t<BACKH?G-300:G-300} t={t} k={(t>CRASH+.4&&t<BACKH?1:0)+(t>HOME+.1?1-e(7.3,.2):0)}/>
    <WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={mouthAt()} eaten/>
  </View>
}

// ── 第二段：爸爸在肚子裡 ──
function Drive({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),OUT=3.5
  if(t<OUT){
    // 從喉嚨掉下來，彈一下，然後沿著胃壁繞圈圈開，開到天花板上面去
    const phi=90+track(t,[[.95,0],[1.5,60],[OUT,860]]),q=phi*PI/180,looping=t>.95
    const p:Point=looping?[400+306*cos(q),226+170*sin(q)]:[400,mix(96,396,k(0,.42)**2)-bounce(t-.42,90,6,3)]
    const flying=(i:number)=>42*Math.max(0,sin(t*5+i*2))*e(1.4,.5)
    return <View z={1.04+.05*sin(t*2)} q={shake(t,.42,.5)}><Belly t={t} squeeze={.5*a(.42,.3)} junk={false}/>
      {[['prop:fish-bone',206,112,-14,.3],['prop:chair',300,92,-24,.46],['prop:umbrella',520,116,18,.46],['prop:sock',612,84,20,.46]].map(([n,x,s,r,f],i)=><Stand key={i} name={n as string} x={x as number} y={418-flying(i)} size={s as number} t={t} r={(r as number)+flying(i)} shadow={false} foot={f as number}/>)}
      <Car x={p[0]} y={p[1]} t={t} s={.74} r={looping?phi-90:t<.42?-8:0} front={['eric',poses(t,[[0,'surprised'],[.5,'dizzy'],[.95,'happy'],[1.5,'laugh'],[2.3,'happy'],[2.9,'laugh']]).pose]} lights={.9} shadow={false}/>
      {looping&&seq(3).map(i=>{const w=(phi-26-i*13)*PI/180;return <circle key={i} cx={400+300*cos(w)} cy={226+164*sin(w)} r={16-i*4} fill="#fff" opacity={.6-i*.15}/>})}
      <Iris k={t<.2?1:1-k(OUT-.18,.18)} color="#6a0f28"/></View>
  }
  // 從外面看：肚子有一包在到處跑
  const w=(t-OUT)*9.4,c0=gutAt(),BURP=5.25,calm=1-e(BURP,.2)
  return <View z={track(t,[[OUT,1.16],[4.4,1.1],[5.4,1]])} x={track(t,[[OUT,310],[5.4,400]])} y={track(t,[[OUT,250],[5.4,225]])}>
    <Valley t={t}/>
    <C who="mawking" act={poses(t,[[OUT,'belly'],[4.2,'surprised'],[4.65,'belly'],[BURP,'burp'],[5.85,'dizzy']])} x={BX+9*cos(w)*calm} size={S} right t={t} hop={calm*16*abs(sin(t*9))} r={8*cos(w)*calm} squash={.07*sin(w)*calm}/>
    <Lump x={c0[0]+78*cos(w)} y={c0[1]+2+42*sin(w)} r={54*calm} turn={w*180/PI-90}/>
    <Fog from={[mouthAt()[0]+16,mouthAt()[1]-34]} to={[600,120]} k={k(BURP,.4)} t={t} w={80} o={1-e(5.8,.4)} colors={['#b9b4c9','#8f88a6','#dcd8e8']}/>
    <C who="yang" act={poses(t,[[OUT,'surprised'],[3.95,'point'],[4.5,'laugh'],[5.3,'stinky'],[5.85,'scared']])} x={YX} size={YS} t={t} hop={t>4.5&&t<5.3?14*abs(sin(t*10)):0}/>
    <Iris x={320} y={300} k={k(OUT,.22)} color="#6a0f28"/>
  </View>
}

/** 魔王肚子上的圓窗：看得到裡面的爸爸 */
function Window({x,y,r,t,children}:{x:number;y:number;r:number;t:number;children:ReactNode}){
  const id=useId()
  if(r<4)return null
  return <g transform={`translate(${x} ${y}) scale(${r/118})`}>
    <circle r="131" fill="#2b0a18"/><circle r="125" fill="#ffd84a"/><clipPath id={id}><circle r="112"/></clipPath>
    <g clipPath={`url(#${id})`}><rect x="-130" y="-130" width="260" height="260" fill="#ef6274"/><circle r="92" cy="-10" fill="#ff9d9b" opacity=".75"/>
      <g fill="#a81c3a" stroke="#6a0f28" strokeWidth="5"><path d={`M-140 -140H140V${-78+5*sin(t*3)}Q90 ${-50+5*sin(t*3)} 46 ${-80}T-46 ${-78}Q-92 ${-52-5*sin(t*3)} -140 ${-82}Z`}/><path d={`M-140 ${66+3*sin(t*3)}Q-60 ${48} 0 ${62}T140 ${60}V140H-140Z`} fill="#d8405a"/></g>
      {children}</g>
    <circle r="112" fill="none" stroke="#2b0a18" strokeWidth="7"/><path d="M-78 -62Q-50 -96 -8 -100" stroke="#fff" strokeWidth="9" strokeLinecap="round" fill="none" opacity=".75"/></g>
}
function Inside({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),near=e(0,.5),K:Point=[mix(BX,300,near),mix(G,486,near)],Z=mix(S,592,near)
  if(c==='睡'){
    // 爸爸打呼，魔王的肚子跟著一大一小；魔王也想睡，楊捷睿也想睡；爸爸翻身踢一腳，全醒了
    const KICK=6.5,out=e(6.95,.5),kx=mix(K[0],BX,out),ky=mix(K[1],G,out),z=mix(Z,S,out),snore=t>2.2&&t<KICK?.5+.5*sin((t-2.2)*4.2):0
    const act=poses(t,[[0,'dizzy'],[.35,'idle'],[HIT,'surprised'],[2.3,'listen'],[3.05,'burp'],[3.9,'smug'],[KICK,'surprised'],[7.1,'angry']]),nap=t>4&&t<KICK
    return <View q={shake(t,KICK,.5)}><Valley t={t}/>
      <C who="mawking" act={act} x={kx} y={ky} size={z} right t={t} squash={.035*sin((t-2.2)*4.2)*(t>2.2&&t<KICK?1:0)} r={nap?5*sin(t*2.1):0} hop={26*a(KICK,.4)}/>
      <Window x={kx+18} y={ky-158*z/592} r={(118+10*snore*(.6+p))*e(.12,.35)*(1-e(7,.35))} t={t}>
        <image href={`/hero/eric/${t<HIT?'idle':t<2.15?'yawn':t<KICK?'sleep':'fall'}.png`} x={-82} y={t<2.15?-88:t<KICK?-80:-84-34*a(KICK,.4)} width="164" height="164"/>
        {t>2.3&&t<KICK&&<Zzz x={52} y={-22} s={.62+.5*snore*(.5+p)} t={t}/>}</Window>
      {t>2.5&&t<KICK&&seq(3).map(i=>{const u=((t-2.5)*.7+i/3)%1;return <path key={i} d={`M${kx+150+u*90} ${ky-230-40*u}q${22+20*u} ${50+30*u} 0 ${100+60*u}`} stroke="#fff" strokeWidth="8" strokeLinecap="round" fill="none" opacity={.7*sin(PI*u)}/>})}
      {nap&&<><Zzz x={kx+70} y={74} s={1.15} t={t}/><circle cx={kx+66} cy={ky-.42*z} r={10+20*snore} fill="#cfeeff" fillOpacity=".7" stroke="#7fb8dc" strokeWidth="4"/></>}
      <Impact x={kx+10} y={ky-170} k={k(KICK,.4)} power={.3}/><Pop x={kx+70} y={ky-.42*z} k={k(KICK,.35)} color="#cfeeff"/>
      <C who="yang" act={poses(t,[[0,'scared'],[.4,'point'],[HIT,'listen'],[2.3,'surprised'],[3,'duck'],[3.9,'yawn'],[4.7,'doze'],[KICK,'surprised'],[7.1,'tired']])} x={track(t,[[.2,YX],[.6,YX+24],[7,YX+24],[7.5,YX]])} size={YS} t={t} r={t>4.7&&t<KICK?6*sin(t*2.2):0} hop={24*a(KICK+.05,.35)}/>
      <WordShot c={c} t={raw<HIT?raw:t} hand={[540,190]} target={[kx+18,ky-158]} rise={0}/>
    </View>
  }
  // 跳：一下比一下高，肚子一鼓一鼓，最後從嘴巴彈出來，連車子一起
  const J=[[1.72,.42,40],[2.2,.5,74],[2.76,.6,150]],now=J.find(j=>t>=j[0]&&t<j[0]+j[1]),OUT=3.32,SPIT=3.74,LAND=4.56,CAR=5.02
  const small=e(SPIT+.1,.7),kx=mix(K[0],BX,small),ky=mix(K[1],G,small),z=mix(Z,S,small),up=now?toss((t-now[0])/now[1],now[2]*(.7+.6*p)):t>=OUT-.14?200*k(OUT-.14,.14):0
  const act=poses(t,[[0,'dizzy'],[.35,'ponder'],[HIT,'surprised'],[2.2,'belly'],[2.76,'surprised'],[OUT,'chomp'],[SPIT,'burp'],[4.5,'surprised'],[CAR,'dizzy'],[6.9,'angry']])
  const m=on(kx,ky,z,.4,.47,true),fly=k(SPIT,LAND-SPIT),dad:Point=[mix(m[0]+20,520,fly),mix(m[1]+60,G,fly)-(150+90*p)*sin(PI*fly)],cf=k(SPIT+.16,CAR-SPIT-.16),off=k(6.95,.6)
  const hug=e(5.5,.3),dx=t<LAND?dad[0]:track(t,[[LAND,520],[5.3,520],[5.75,560],[7.4,DX-160]])
  return <View q={shake(t,SPIT,.8)??shake(t,CAR,.45)} z={track(t,[[5,1],[5.7,1.08],[6.9,1.02]])} x={track(t,[[5,400],[5.7,500],[6.9,400]])}><Valley t={t}/>
    {t>=OUT-.05&&t<SPIT&&<Bulge x={kx+mix(20,110,k(OUT,.4))} y={mix(ky-250,m[1]+20,k(OUT,.4))} r={74}/>}
    <C who="mawking" act={act} x={kx} y={ky} size={z*(t>=OUT&&t<SPIT?1.05:1)} right t={t} hop={J.reduce((s,j)=>s+30*a(j[0]+j[1]*.35,.26),0)} squash={-J.reduce((s,j)=>s+.1*a(j[0]+j[1]*.3,.3),0)+(t>=OUT&&t<SPIT?.05*sin(t*60):0)-.12*a(SPIT,.3)+.26*a(CAR,.26)}/>
    <Window x={kx+18} y={ky-158*z/592} r={(118+J.reduce((s,j)=>s+20*a(j[0]+j[1]*.3,.3),0))*e(.12,.35)*(1-k(SPIT,.2))} t={t}>
      <ellipse cx="0" cy="66" rx={60+16*a(HIT+.2,.3)} ry="12" fill="#ff9aa4" stroke="#6a0f28" strokeWidth="4"/>
      <image href={`/hero/eric/${t<.4?'dizzy':t<HIT?'ponder':now?'jump':t<1.72?'happy':'lift'}.png`} x="-76" y={-84-up} width="152" height="152"/></Window>
    <Fog from={[m[0]+10,m[1]]} to={[640,110]} k={k(SPIT,.4)} t={t} w={90} o={1-e(4.3,.5)} colors={['#c9f0a0','#fff','#9fdb7a']}/>
    <C who="yang" act={poses(t,[[0,'scared'],[.4,'point'],[HIT,'surprised'],[2.2,'happy'],[2.8,'laugh'],[SPIT,'surprised'],[4.7,'happy'],[5.3,'dash'],[5.62,'hug'],[6.7,'laugh'],[7.4,'point']])} x={track(t,[[0,YX],[SPIT,YX],[4.4,YX+20],[5.3,YX+20],[5.68,640],[6.6,640],[7.4,YX+30]])} size={YS} t={t} hop={(t>2.2&&t<3.6?22*abs(sin(t*8)):0)+30*a(CAR,.4)}/>
    {t>=SPIT&&<><C who="eric" act={t<LAND?still('jump'):poses(t,[[LAND,'fall'],[5.05,'dizzy'],[5.5,'hug'],[6.7,'happy'],[7.4,'surprised']])} x={dx} y={t<LAND?dad[1]:G} size={t<LAND?mix(170,300,fly):300} right t={t} flip={t<LAND?-540*fly:undefined} squash={.24*a(LAND,.26)} shadow={t>=LAND} hop={t>5.7&&t<6.7?12*abs(sin(t*8)):0}/>
      {t>LAND&&seq(4).map(i=><ellipse key={i} cx={dx-46+i*30} cy={G-190+i%2*60+((t*60+i*30)%70)} rx="7" ry="12" fill="#a9e07a" stroke="#5a9a3c" strokeWidth="3" opacity={1-e(6.4,.5)}/>)}</>}
    {/* 車子也飛出來，剛好掉在他頭上，像一頂帽子；他一氣就甩掉 */}
    {cf>0&&off<1&&<Car x={cf<1?mix(m[0]+20,BX+4,cf):mix(BX+4,-240,off)} y={cf<1?mix(m[1]+60,136,cf)-230*sin(PI*cf):136-10*a(CAR,.3)*-1-120*sin(PI*off)} t={t} s={mix(.4,.62,cf)} r={cf<1?360*cf-360:off>0?-300*off:5*sin(t*5)} spin={off>0?2:.6} hop={cf<1?0:bounce(t-CAR,34)} shadow={false}/>}
    <Hearts x={600} y={170} t={t} k={hug*(1-e(6.7,.3))}/><Impact x={m[0]+20} y={m[1]} k={k(SPIT,.4)} power={.7}/><Impact x={BX+4} y={120} k={k(CAR,.36)} power={.4}/><Dizzy x={BX+4} y={150} t={t} r={110} k={t>CAR+.3?1-e(6.8,.15):0}/><Puff x={520} y={G-16} k={k(LAND,.5)} s={.8}/>
    <WordShot c={c} t={raw<HIT?raw:t} hand={[540,190]} target={[kx+18,ky-158]} rise={0}/>
  </View>
}

// ── 第三段：吃了大山 ──
const BITES=[[61,-175,43],[27,-212,40],[87,-127,41],[-9,-167,48],[40,-113,49],[-64,-127,52],[100,-61,49],[-13,-73,57],[-93,-60,53],[47,-27,53],[-40,-13,56],[113,-7,47],[-113,-7,47]]
const MTN=600, MX=214, MY=G+34
/** 山變高：下面一層一層都是同一張圖的山腳，頂上才是他的臉。rise 是臉往上抬多少，drop 是鏡頭往上看了多少（只畫看得到的那幾層） */
function Tower({x,rise,size,t,drop=0,y=MY,r=0}:{x:number;rise:number;size:number;t:number;drop?:number;y?:number;r?:number}){
  const id=useId(),gap=size*.1,rows=rise<4?0:Math.ceil(rise/gap)
  return <g transform={r?`rotate(${r} ${x} ${y-rise})`:undefined}><defs><clipPath id={id}><rect x={-size/2} y={-.16*size} width={size} height={.22*size}/></clipPath></defs>
    {seq(rows).map(i=>{const yy=y-Math.min(rise,i*gap);return yy+drop>-90&&yy+drop<640&&<g key={i} transform={`translate(${x+(i%2?9:-9)} ${yy}) scale(${(i%2?1:-1)*Math.min(1.4,1+.025*(rows-i))} 1)`}><image href="/hero/mawking/mountain.png" x={-size/2} y={-.953*size} width={size} height={size} clipPath={`url(#${id})`}/></g>})}
    <g transform={`translate(${x} ${y-rise}) scale(-1 ${1+.012*sin(t*3)})`}><image href="/hero/mawking/mountain.png" x={-size/2} y={-.953*size} width={size} height={size}/></g></g>
}
function Angry({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),B=[1.42,1.92,2.42],BOOM=4.02
  const n=t<B[0]?0:t<B[1]?4:t<B[2]?9:13,kx=track(t,[[0,BX],[.75,BX],[1.1,372],[1.36,372],[1.46,270],[1.7,330],[1.92,226],[2.2,300],[2.42,190],[2.9,250],[BOOM,MX]]),left=t>.8&&t<2.66
  const size=track(t,[[0,S],[1.1,470],[2.7,470],[3,430]]),chew=t>1.5&&t<2.9?.06*abs(sin(t*17)):0
  const act=t<2.66?poses(t,[[0,'angry'],[.42,'roar'],[.85,'angry'],[1.12,'gape'],[1.5,'chomp'],[1.76,'gape'],[1.98,'chomp'],[2.26,'gape'],[2.48,'chomp']]):poses(t,[[2.66,'chomp'],[2.95,'full'],[3.5,'surprised'],[3.78,'belly']])
  const grow=track(t,[[BOOM,360],[4.3,470],[4.9,480],[5.2,560],[5.6,560],[5.9,MTN]]),stone=t>3.3&&t<BOOM
  return <View q={shake(t,.42,.5)??B.map(b=>shake(t,b,.6)).find(Boolean)??shake(t,BOOM,.9)??shake(t,5.2,.6)}>
    <Valley t={t}/>
    {t<B[2]+.3&&<g transform={`translate(${96+(n?5*sin(t*50)*(1-k(B[2],.3)):0)} ${G+8}) scale(1.6)`} opacity={1-k(B[2],.28)}><Bitten spots={BITES} n={n}><Peak x={0} y={0} w={236} h={222} color="#6f93cc" shade="#5577b0" line={6}/></Bitten></g>}
    {t<BOOM+.1&&<C who="mawking" act={act} x={kx+(stone?6*sin(t*60):0)} size={size} right={!left} t={t} hop={t<.42?0:t<.85?22*a(.42,.4):t>.85&&t<1.1?50*sin(PI*k(.85,.25)):0} squash={chew+(stone?.05*sin(t*44):0)+.12*a(2.95,.26)}/>}
    {stone&&seq(9).map(i=>{const g=e(3.32+i*.06,.2),b=gutAt(kx,size);return <path key={i} transform={`translate(${b[0]+(i%3-1)*66+5*sin(t*60)} ${b[1]-50+(i/3|0)*46}) scale(${g*1.25}) rotate(${i*47})`} d="M-26 -8L-8 -26L18 -20L28 6L8 24L-20 18Z" fill={i%2?'#5e82ba':'#7c9fd6'} stroke="#14233f" strokeWidth="6" strokeLinejoin="round"/>})}
    {t>=BOOM&&<Tower x={MX+(t<4.9?4*sin(t*60):0)} rise={0} size={grow} t={t}/>}
    {B.map((b,i)=><g key={b}><Impact x={150-i*30} y={190+i*60} k={k(b,.34)} power={.45}/><Shards x={150-i*30} y={200+i*50} k={k(b,.8)} n={10} reach={230} color="#8fb0de" size={18}/></g>)}
    <Puff x={MX} y={G-150} k={k(BOOM-.06,.8)} s={2.4} color={GREY[0]} edge={GREY[1]}/><Shards x={MX} y={G-90} k={k(BOOM,1)} n={20} reach={360} color="#7c9fd6" size={22}/>
    <C who="eric" act={poses(t,[[0,'surprised'],[.5,'scared'],[1.45,'surprised'],[2.9,'point'],[3.5,'surprised'],[BOOM,'flee'],[4.7,'scared']])} x={track(t,[[0,DX-160],[.4,DX-120],[BOOM,DX-120],[4.7,DX]])} size={track(t,[[BOOM,300],[5.9,214]])} t={t} hop={t>BOOM&&t<4.7?step(t,14):0}/>
    <C who="yang" act={poses(t,[[0,'laugh'],[.45,'surprised'],[1.45,'scared'],[2.45,'surprised'],[3.3,'giggle'],[BOOM,'surprised'],[4.8,'scared']])} x={track(t,[[0,YX+30],[.5,YX+80],[BOOM,YX+80],[4.7,YX-6]])} size={track(t,[[BOOM,YS],[5.9,188]])} t={t} hop={12*a(BOOM,.3)}/>
  </View>
}

/** 雲上面：天空、雲海、太陽。k 是雲海蓋上來多少 */
function Heaven({t,k,night=0}:{t:number;k:number;night?:number}){
  if(k<=0)return null
  return <g opacity={Math.min(1,k*1.4)}><Backdrop stops={night>.5?['#120d3d','#3a2a7a','#8a5fb0']:['#1f8fe0','#8fd8fb','#ffe9c9']}/>
    {night>.5?seq(40).map(i=><circle key={i} cx={i*191%800} cy={i*73%330} r={1.8+i%3} fill="#fff6cf" opacity={.65+.3*sin(t*2+i)}/>):<><circle cx="660" cy="92" r="52" fill="#fff3a8"/><circle cx="660" cy="92" r="74" fill="#fff3a8" opacity=".3"/></>}</g>
}
const CloudSea=({t,k,y=372,color='#fff',edge='#cfe3f4'}:{t:number;k:number;y?:number;color?:string;edge?:string})=>k<=0?null:<g>{[0,1].map(row=><g key={row} transform={`translate(0 ${(1-k)*260})`}>{repeat(t*(row?14:-9),128,(x,i)=><g fill={row?color:edge}><circle cx={x} cy={y+row*42+i%3*9} r={62+i%4*10}/><circle cx={x+60} cy={y+26+row*42} r="56"/></g>)}<rect x="-120" y={y+30+row*42} width="1040" height="260" fill={row?color:edge}/></g>)}</g>
function Huge({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),UP=.35,TOP=1.75,FALL=4.72,DOWN=5.05
  const rise=t<DOWN?track(t,[[UP,0],[TOP,1300],[2.05,1240],[2.3,1262]]):1262,size=t<FALL?track(t,[[UP,MTN],[TOP,500]]):500,tx=t<FALL?track(t,[[UP,MX],[TOP,390]]):MX
  // 鏡頭跟著他的頭往上，停在雲上面；最後跟著雪球一起掉下來
  const drop=t<FALL?track(t,[[UP,0],[TOP,1290],[2.3,1262]]):track(t,[[FALL,1262],[DOWN,0]]),sky=clamp((drop-500)/500),laugh=t>2.95&&t<4.4
  const ball=t>4.05,by=t<FALL?mix(110,480,k(4.3,.42)**2):mix(-240,G-30,k(FALL+.12,.36)),snow=t>=DOWN+.06
  return <View q={shake(t,DOWN+.06,.9)??(laugh?`translate(${3*sin(t*50)} 0)`:undefined)}>
    <Valley t={t} drop={Math.min(620,drop)}/><Heaven t={t} k={sky}/>
    {seq(5).map(i=><Puffy key={i} x={(i*211)%800} y={-1300+i*230+drop} s={1.2+i%2*.4} color="#ffffffcc"/>)}
    <g transform={`translate(0 ${drop})`}><Tower x={tx} rise={rise} size={size} t={t} drop={drop} r={laugh?1.2*sin(t*22):0}/>
      <C who="yang" act={poses(t,[[0,'surprised'],[DOWN-.1,'flee']])} x={YX-6} size={188} t={t} hop={t<UP+.4?20*a(UP,.3):0} o={snow?0:1}/><C who="eric" act={poses(t,[[0,'surprised'],[DOWN-.1,'scared']])} x={DX} size={214} t={t} o={snow?0:1}/></g>
    <CloudSea t={t} k={sky*(t<FALL?1:0)} y={412}/>
    {/* 小鳥停在他的皇冠上，飛機從鼻子前面過去 */}
    {t>1.8&&t<FALL&&<><Pic name="prop:swallow" x={track(t,[[1.8,860],[2.6,392],[4.05,392],[4.7,-80]])} y={track(t,[[1.8,10],[2.6,46],[4.05,46],[4.7,-20]])+(laugh?6*abs(sin(t*20)):4*sin(t*12))} size={66} r={laugh?14*sin(t*18):0}/>
      <Pic name="✈️" x={track(t,[[2.2,-90],[4.6,900]])} y={262-24*sin(t)} size={84} r={10}/></>}
    {ball&&t<DOWN+.06&&<Pic name="prop:snowball" x={t<FALL?mix(440,560,k(4.05,.6)):640} y={t<4.3?110-26*a(4.05,.25):by} size={t<FALL?mix(40,120,k(4.05,.6)):mix(140,300,k(FALL+.12,.36))} r={t*300}/>}
    {snow&&<><g fill="#fff" stroke="#b9cfe8" strokeWidth="5">{seq(8).map(i=><circle key={i} cx={560+i*36} cy={G-10-abs(sin(i*1.4))*36*k(DOWN+.06,.2)} r={42+i%3*12}/>)}<rect x="520" y={G-6} width="330" height="80" stroke="none"/></g>
      {t>5.4&&<><C who="yang" act={still('cold')} x={YX-6} y={G+74-70*e(5.42,.22)} size={188} t={t} shadow={false}/><C who="eric" act={still('cold')} x={DX} y={G+84-74*e(5.55,.22)} size={214} t={t} shadow={false}/>
        <g fill="#fff" stroke="#b9cfe8" strokeWidth="5">{[[YX-10,G-116+140*(1-e(5.42,.22)),34],[DX-4,G-134+150*(1-e(5.55,.22)),38]].map(([x,y,r],i)=><path key={i} d={`M${x-r} ${y}Q${x-r*.8} ${y-r} ${x} ${y-r*.9}T${x+r} ${y}Z`}/>)}{seq(8).map(i=><circle key={i} cx={560+i*36} cy={G+26} r={40+i%3*8}/>)}</g></>}</>}
    <Puff x={650} y={G-60} k={k(DOWN+.06,.6)} s={1.8} color="#fff" edge="#c3d8ee"/>
    {laugh&&sides.map(d=>seq(3).map(i=>{const u=((t-2.95)*1.3+i/3)%1;return <path key={d+'-'+i} d={`M${390+d*(170+80*u)} ${190-30*u}q${d*(26+20*u)} ${56+20*u} 0 ${112+40*u}`} stroke="#fff" strokeWidth="9" strokeLinecap="round" fill="none" opacity={.8*sin(PI*u)}/>}))}
  </View>
}

function Trick({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),hand:Point=[596,214],m:Point=[MX+36,MY-.27*MTN]
  const boy=(more:[number,string][])=>poses(t,[[0,'cold'],[.25,'know'],[.6,'lift'],[1,'throw'],[1.7,'happy'],...more])
  if(c==='大'){
    // 越長越高，長到天都黑了，頭撞到月亮。月亮也長了一個包
    const UP=2.05,BONK=3.62,DOWN=5.35,back=(high:number,low:number)=>track(t,[[UP,low],[BONK,high],[DOWN,high],[6.35,low]])
    const rise=track(t,[[UP,0],[BONK,1500],[BONK+.12,1448],[DOWN,1452],[6.35,0]]),size=back(440,MTN),lift=back(60,0),drop=track(t,[[UP+.1,0],[BONK,1490],[BONK+.12,1452],[DOWN,1452],[6.35,0]])+lift
    const sky=clamp((drop-420)/500),face=t<3.1?'moon-happy':t<BONK?'moon-shock':t<4.35?'moon-dizzy':'moon-cry',bonk=t>=BONK?Math.exp(-(t-BONK)*3.4)*sin((t-BONK)*14):0
    return <View q={shake(raw,HIT,p*.4)??shake(t,BONK,1)??(t>UP&&t<BONK-.3?`translate(${4*sin(t*50)} 0)`:undefined)}><Valley t={t} drop={Math.min(620,drop)}/><Heaven t={t} k={sky} night={1}/>
      {sky>0&&t<DOWN+.6&&<g transform={`translate(0 ${t>DOWN?-(1-sky)*160:0})`} opacity={sky}><Pic name={'prop:'+face} x={410+30*bonk} y={mix(-90,t<3?100:100-46*Math.max(0,bonk),sky)} size={212} r={t>BONK?-12+8*sin(t*6):6*sin(t*3)} h={1-.2*a(BONK,.2)}/>
        {t>4.2&&<Pic name="prop:bump" x={356+30*bonk} y={48} size={72*e(4.2,.2)} r={-38}/>}</g>}
      <g transform={`translate(0 ${drop})`}><Tower x={back(400,MX)} rise={rise} size={size} t={t} drop={drop} r={t>BONK&&t<DOWN?3*sin((t-BONK)*9)*Math.exp(-(t-BONK)*1.2):0}/>
        <C who="yang" act={boy([[UP,'surprised'],[6.2,'duck'],[6.8,'tired']])} x={YX-6} size={188} t={t}/><C who="eric" act={poses(t,[[0,'cold'],[.4,'point'],[1.6,'happy'],[UP,'scared'],[6.3,'surprised'],[6.8,'angry']])} x={DX} size={214} t={t}/></g>
      <Impact x={404} y={196} k={k(BONK,.5)} power={1}/><Dizzy x={398} y={262} t={t} r={150} k={t>BONK+.2&&t<DOWN?1:0}/>
      {t>4.4&&t<DOWN&&seq(8).map(i=>{const u=((t-4.4)*1.4+i*.31)%1;return <ellipse key={i} cx={410+(i%2?1:-1)*(52+30*u)} cy={120+260*u*u} rx="7" ry="11" fill="#8fdcff" stroke="#4aa8dc" strokeWidth="3"/>})}
      <CloudSea t={t} k={sky*(1-e(DOWN,.3))} color="#b9a8e6" edge="#8f7cc9" y={424}/>
      <Shards x={404} y={210} k={k(BONK,.9)} n={14} reach={260} color="#fff"/>
      <WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={m} eaten size={140}/>
    </View>
  }
  // 小：像氣球漏氣，一下一下縮，最後只剩一點點。皇冠比頭還大
  const Q=[2.05,2.5,2.95,3.4,3.82],size=t<Q[0]?MTN:t<Q[1]?mix(MTN,440,e(Q[0],.2)):t<Q[2]?mix(S,320,e(Q[1],.2)):t<Q[3]?mix(320,220,e(Q[2],.2)):t<Q[4]?mix(220,140,e(Q[3],.2)):mix(140,92,e(Q[4],.2))
  const zoom=e(4.3,.7),x=MX+track(t,[[2,0],[4.2,130]]),act=poses(t,[[Q[1],'surprised'],[2.75,'scared'],[Q[2],'surprised'],[Q[3],'tiny'],[4.6,'tinyBite'],[5.2,'tiny'],[6,'tinyBite'],[6.6,'tiny']])
  return <View q={shake(raw,HIT,p*.4)??Q.map(q=>shake(t,q,.2)).find(Boolean)} z={1+1.5*zoom} x={mix(400,x+70,zoom)} y={mix(225,G-60,zoom)}><Valley t={t}/>
    <C who="eric" act={poses(t,[[0,'cold'],[.4,'point'],[1.6,'surprised'],[2.6,'laugh'],[3.5,'happy'],[4.4,'laugh'],[5.6,'giggle'],[6.6,'point']])} x={DX} size={track(t,[[2,214],[3.6,300]])} t={t} hop={t>4.4&&t<5.6?12*abs(sin(t*9)):0}/>
    <C who="yang" act={boy([[2.1,'surprised'],[2.9,'happy'],[3.6,'jump'],[4.4,'laugh'],[5.4,'peek'],[6.7,'giggle']])} x={YX-6-60*e(3.6,.6)} size={track(t,[[2,188],[3.6,YS]])} t={t} hop={t>3.6&&t<4.4?40*abs(sin((t-3.6)*7.8)):0}/>
    {t<Q[1]?<Tower x={MX+(t>1.7?5*sin(t*60):0)} rise={0} size={size} t={t}/>:<C who="mawking" act={act} x={x} size={size} right t={t} hop={t>4.6&&t<5.2?14*abs(sin(t*12)):Q.reduce((s,q)=>s+(t>q?20*a(q,.24):0),0)} squash={-Q.reduce((s,q)=>s+.22*a(q,.22),0)}/>}
    {Q.map((q,i)=><Puff key={q} x={i<1?MX:x} y={G-size*.36+20} k={k(q,.45)} s={[2.2,1.9,1.3,.9,.6][i]} color={i<2?GREY[0]:'#ffe3d8'} edge={i<2?GREY[1]:'#e0a898'}/>)}
    {t>Q[0]&&t<4.2&&seq(5).map(i=>{const u=((t-Q[0])*1.7+i/5)%1;return <path key={i} d={`M${x+40+u*120} ${G-size*.75-60*u}q20 -16 36 -4`} stroke="#fff" strokeWidth={8*(1-u)} strokeLinecap="round" fill="none"/>})}
    <Spark x={x} y={G-60} t={t} k={zoom*.45} r={60} n={5}/>
    <WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={m} eaten size={140}/>
  </View>
}

// ── 第四段：小不點 ──
/** 貼著地面看出去：草像樹一樣高 */
function Grass({t,front=true}:{t:number;front?:boolean}){
  return <><Backdrop stops={['#5cc9ee','#c9f2e0','#fff3c4']}/>
    {[[90,180],[330,140],[610,190],[770,130]].map(([x,r],i)=><circle key={i} cx={x} cy={330} r={r} fill={i%2?'#9fdc8a':'#86cf86'} opacity=".7"/>)}
    {seq(15).map(i=>{const x=i*60-20,h=190+i*73%150,b=20*sin(t*1.3+i);return <path key={i} d={`M${x-17} 420Q${x-8+b*.4} ${420-h*.6} ${x+b} ${420-h}Q${x+20+b*.4} ${420-h*.5} ${x+19} 420Z`} fill={['#4fb65c','#3f9f58','#6ccb62'][i%3]}/>})}
    <path d="M-120 402Q200 384 420 400T920 396V620H-120Z" fill="#c89458"/><path d="M-120 402Q200 384 420 400T920 396" stroke="#8a5a2c" strokeWidth="8" fill="none"/>
    {seq(12).map(i=><ellipse key={i} cx={i*71+20} cy={426+i%2*12} rx={12+i%3*6} ry="6" fill={i%2?'#a8743f':'#e0b47c'}/>)}
    {front&&seq(5).map(i=>{const x=[-10,60,740,800,690][i],h=[250,130,150,280,90][i],b=16*sin(t*1.5+i*2);return <path key={i} d={`M${x-22} 470Q${x-10} ${470-h*.6} ${x+b} ${470-h}Q${x+26} ${470-h*.5} ${x+24} 470Z`} fill="#2f8a4f" stroke="#1f6a3c" strokeWidth="5"/>})}</>
}
function TinyPage({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),S1=222,lookUp=e(4.5,.35)
  const cx=track(t,[[0,900],[1,600],[1.5,566],[2.2,566],[2.6,474],[4.2,474],[4.7,520]]),x=track(t,[[0,300],[2,300],[2.5,356],[4.2,356],[5,300]])
  const act=poses(t,[[0,'tiny'],[1.2,'tinyBite'],[1.75,'tiny'],[2.5,'tiny'],[3.35,'tinyBite'],[4.5,'tiny'],[5.1,'tinyCry'],[5.6,'tinyRun']])
  return <View z={track(t,[[0,1.08],[1.6,1],[2.6,1.14],[4.1,1.14],[4.7,1]])} x={track(t,[[2,400],[2.6,420],[4.7,400]])} y={track(t,[[2,225],[2.6,260],[4.7,225]])}>
    <Grass t={t} front={false}/>
    {/* 後來才看到：草後面有一張好大的臉 */}
    {lookUp>0&&<g transform={`translate(0 ${200*(1-lookUp)})`}><image href={`/hero/yang/${t<5.3?'peek':'giggle'}.png`} x="380" y={-20+5*sin(t*3)} width="560" height="560"/></g>}
    {lookUp>0&&seq(6).map(i=>{const px=470+i*62,h=150+i*37%60,b=14*sin(t*1.6+i);return <path key={i} d={`M${px-17} 420Q${px-8} ${420-h*.6} ${px+b} ${420-h}Q${px+20} ${420-h*.5} ${px+19} 420Z`} fill={i%2?'#4fb65c':'#3f9f58'}/>})}
    <Stand name={t<1.6||t>3.4&&t<4.2?'prop:caterpillar':'prop:caterpillar-wave'} x={cx} y={410} size={t<1.6||t>3.4&&t<4.2?290:252} t={t} hop={t<1.4?10*abs(sin(t*9)):0} flip={false} squash={t<1.4?.08*sin(t*18):0}/>
    {/* 背對背量身高：蟲比他高 */}
    {t>2.55&&t<3.4&&<g stroke="#fff" strokeWidth="7" strokeDasharray="16 12" strokeLinecap="round"><path d={`M${x-90} ${410-.63*S1}h210`}/><path d={`M${cx-110} ${410-.92*252}h210`} stroke="#ffe64a"/></g>}
    <C who="mawking" act={act} x={x+(t>3.35&&t<4.1?5*sin(t*44):0)} y={410} size={S1} right={t<5.6} t={t} hop={t>1.2&&t<1.75?26*abs(sin(t*9)):t>3.35&&t<4.1?16*abs(sin(t*14)):t>5.6?step(t,16):0} squash={-.14*a(2.6,.5)+.2*a(4.55,.24)}/>
    {t>3.4&&t<4.1&&<Dizzy x={cx-60} y={250} t={t} r={40} k={0}/>}
    <Spark x={x} y={300} t={t} k={.5*(1-e(1,.3))} r={90} n={5}/><Pop x={x} y={300} k={k(1.2,.35)}/>
    <Grass0 t={t}/>
  </View>
}
const Grass0=({t}:{t:number})=><>{[[-6,240],[58,120],[786,250]].map(([x,h],i)=>{const b=16*sin(t*1.5+i*2);return <path key={i} d={`M${x-22} 470Q${x-10} ${470-h*.6} ${x+b} ${470-h}Q${x+26} ${470-h*.5} ${x+24} 470Z`} fill="#2f8a4f" stroke="#1f6a3c" strokeWidth="5"/>})}</>

/** 地上那隻小不點：平常這麼大 */
const MINI=112
function Bite({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),FOOT=470,HOLD=.96,FLING=4.02,LAND=5.02,DAD=566
  const zoom=1-e(2.05,.5),hang=t>=2.95&&t<FLING,kick=hang?sin((t-2.95)*13):0,fly=k(FLING,LAND-FLING)
  const p:Point=t<.52?[mix(250,410,k(0,.52)),0]:t<HOLD?[mix(410,FOOT,k(.52,.44)),toss(k(.52,.44),70)]:t<2.95?[FOOT+3*sin(t*50),6]:hang?[FOOT-26+30*kick,58+26*abs(kick)]:[mix(FOOT,TX,fly),58*(1-fly)+290*sin(PI*fly)]
  const act=t<.52?still('tinyRun'):t<4.02?still('tinyBite'):t<LAND?still('tinyCry'):poses(t,[[LAND,'tiny'],[5.5,'tinyBite'],[5.9,'tiny']])
  return <View z={1+1.7*zoom} x={mix(400,440,zoom)} y={mix(225,G-50,zoom)} q={shake(t,HOLD,.12)}><Valley t={t}/>
    <C who="yang" act={poses(t,[[0,'peek'],[1,'surprised'],[2.4,'point'],[3.1,'laugh'],[FLING,'surprised'],[5.1,'giggle'],[5.8,'laugh']])} x={YX+66} size={YS} t={t} hop={t>3.1&&t<FLING?12*abs(sin(t*9)):0}/>
    <C who="eric" act={poses(t,[[0,'idle'],[1.6,'ponder'],[2.35,'listen'],[2.75,'giggle'],[2.95,'kick'],[3.5,'laugh'],[3.75,'kick'],[4.15,'laugh'],[5.3,'point'],[5.8,'giggle']])} x={DAD} size={330} t={t} hop={hang?18*abs(sin(t*9)):0} r={hang?5*sin(t*11):0}/>
    <C who="mawking" act={act} x={p[0]} y={G} size={MINI} right={t<FLING||t>=LAND} t={t} hop={p[1]+(t<.52?step(t,10,17):bounce(t-LAND,30))} flip={t>=FLING&&t<LAND?-900*fly:undefined} squash={t>HOLD&&t<2.95?.08*sin(t*36):.24*a(LAND,.24)} shadow={t<.52||t>=LAND}/>
    {t>HOLD&&t<2.3&&seq(4).map(i=>{const u=((t-HOLD)*3+i/4)%1,q=-PI*(.2+.2*i);return <path key={i} d={`M${FOOT+18+cos(q)*(30+10*u)} ${G-40+sin(q)*(30+10*u)}l${cos(q)*11} ${sin(q)*11}`} stroke="#ff8a2b" strokeWidth="4" strokeLinecap="round" opacity={1-u}/>})}
    <Impact x={FOOT+20} y={G-34} k={k(HOLD,.3)} power={-.3}/><Puff x={TX} y={G-10} k={k(LAND,.4)} s={.5}/>
    <Dizzy x={TX} y={G-96} t={t} r={34} k={.6*(t>LAND?1-e(5.5,.2):0)}/>
    {t>2.75&&t<FLING&&seq(3).map(i=><path key={i} d={`M${DAD-90-i*18} ${150+i*20}q-14 14 -2 30`} stroke="#fff" strokeWidth="8" strokeLinecap="round" fill="none" opacity={.5+.5*sin(t*14+i)}/>)}
  </View>
}

/** 給他東西吃之前，大家站的位子（鏡頭拉近一點） */
const TX=270, TS=154, KX=548, PX=672
/** 鏡頭拉近的時候，選好的字要從哪裡飛出來（對回畫面上的格子） */
const NEAR={z:1.12,x:410,y:250}, SLOT:Point=[410,147]
const Trio=({t,boy,dad,bx=KX,dx=PX}:{t:number;boy:{pose:string;since:number};dad:{pose:string;since:number};bx?:number;dx?:number})=><><C who="eric" act={dad} x={dx} size={306} t={t}/><C who="yang" act={boy} x={bx} size={262} t={t}/></>
function Cry({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),RUM=[2.35,3.75],wet=e(.5,4.5),q=RUM.map(r=>shake(t,r,.75)??shake(t,r+.4,.5)).find(Boolean)
  const act=poses(t,[[0,'tiny'],[.35,'tinyCry'],[RUM[0],'tiny'],[3,'tinyCry'],[RUM[1],'tiny'],[4.4,'tinyCry']]),rum=RUM.some(r=>t>r&&t<r+.7)
  return <View z={track(t,[[.2,1],[1.6,1.12]])} x={410} y={track(t,[[.2,225],[1.6,250]])} q={q}><Valley t={t}/>
    <ellipse cx={TX} cy={G+10} rx={60+130*wet} ry={8+14*wet} fill="#8fd8f7" stroke="#5bb3dd" strokeWidth="4"/>
    <Trio t={t} boy={poses(t,[[0,'laugh'],[.55,'surprised'],[.8,'walk'],[1.55,'peek'],[RUM[0],'surprised'],[3.1,'listen'],[RUM[1],'surprised'],[4.5,'ponder'],[5.4,'know']])} dad={poses(t,[[0,'laugh'],[.8,'surprised'],[1.7,'ponder'],[RUM[0],'scared'],[3.2,'listen'],[RUM[1],'scared'],[4.6,'hungry'],[5.4,'point']])} bx={track(t,[[.8,YX+66],[1.55,KX]])} dx={track(t,[[.5,566],[1.3,PX]])}/>
    <C who="mawking" act={act} x={TX+(rum?6*sin(t*60):0)} size={TS} right t={t} squash={rum?.1*sin(t*38):.03*sin(t*11)} hop={rum?7*abs(sin(t*22)):0}/>
    {/* 眼淚噴得比他還高 */}
    {act.pose==='tinyCry'&&seq(16).map(i=>{const u=(t*1.5+i*.31)%1,d=i%2?1:-1;return <ellipse key={i} cx={TX+d*(16+86*u)} cy={G-92-86*u+190*u*u} rx={6} ry={9} fill="#8fdcff" stroke="#4aa8dc" strokeWidth="2.5"/>})}
    {/* 肚子叫：人那麼小，聲音這麼大 */}
    {rum&&seq(4).map(i=>{const u=(t*2.2+i/4)%1;return <circle key={i} cx={TX} cy={G-44} r={30+190*u} fill="none" stroke="#ffb02e" strokeWidth={13*(1-u)} opacity={1-u}/>})}
    <Stand name="prop:caterpillar" x={track(t,[[0,60],[2.2,96],[5,96]])} y={G+36} size={104} t={t} flip hop={RUM.reduce((s,r)=>s+30*a(r,.4),0)}/>
  </View>
}

/** 有洞的大餅：啃出門和窗，住進去。n 啃了幾口 */
const PIE_HOLES:number[][]=[[-46,-34,30],[-46,-6,34],[-18,-22,28],[24,-120,24],[46,-116,18]]
function Last({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),hand:Point=[KX-34,150]
  const boy=(more:[number,string][])=>poses(t,[[0,'know'],[.6,'lift'],[1,'throw'],...more])
  if(c==='豆'){
    // 豆子比他還大。太陽、月亮換了三次，豆子一圈一圈變小，他一圈一圈變圓
    const D=[2.2,3.55,4.9,6.25],day=t<D[0]?0:Math.min(2.999,(t-D[0])/1.35),n=Math.floor(day),part=day-n,night=t>D[0]&&t<D[3]&&part>.5,left=t<D[0]?1:t<D[3]?1-(n+Math.min(1,part*1.5))/3:0,BEAN=150+30*p
    const fat=t<D[0]?0:Math.min(1,(t-D[0])/(D[3]-D[0])),size=mix(TS,196,fat),done=t>=D[3],bx=TX+100,eat=t>D[0]&&!done&&part<.66
    const act=t<HIT?poses(t,[[0,'tinyCry'],[.6,'tiny'],[1,'tinyRun']]):t<D[0]?poses(t,[[HIT,'tinyRun'],[1.9,'tinyBite']]):done?poses(t,[[D[3],'full'],[7,'burp'],[7.4,'full']]):eat?cycle(t,.2,['tinyBite','tiny']):still(fat>.5?'smug':'tiny')
    return <View {...NEAR} q={shake(raw,HIT,p*.5)}><Valley t={t} dusk={night?1:0}/>
      {t>D[0]&&!done&&<g>{night?<Pic name="prop:moon-happy" x={mix(470,130,(part-.5)*2)} y={206-44*sin(PI*(part-.5)*2)} size={112}/>:<Pic name="prop:sun-happy" x={mix(470,130,part*2)} y={206-44*sin(PI*part*2)} size={124}/>}</g>}
      <Trio t={t} boy={t<D[0]?boy([[1.7,'happy']]):done?poses(t,[[D[3],'laugh'],[7.1,'surprised'],[7.4,'laugh']]):still(night?'doze':part<.25?'yawn':'surprised')} dad={t<D[0]?poses(t,[[0,'point'],[HIT,'surprised']]):done?poses(t,[[D[3],'surprised'],[6.8,'giggle']]):still(night?'sleep':part<.25?'yawn':'ponder')}/>
      {left>0&&t>=HIT&&<Stand name="prop:bean-bite" x={bx} size={BEAN*1.2*Math.max(.14,left)} t={t} squash={.22*a(HIT,.3)} foot={.45}/>}
      <C who="mawking" act={act} x={t<HIT?TX:t<D[0]?mix(TX,TX-6,1):TX+(done&&t>6.4?0:30*(1-left))} size={done?210:size} right t={t} hop={t<HIT?0:t<D[0]?16*abs(sin(t*9)):0} squash={(eat?.07*sin(t*30):0)+.2*a(D[3],.3)}/>
      {eat&&seq(4).map(i=>{const u=(t*2.4+i/4)%1;return <circle key={i} cx={TX+44+40*u} cy={G-50-50*u+90*u*u} r={5*(1-u)+2} fill="#5fbf4a" stroke={ink} strokeWidth="2"/>})}
      {['一','二','三'].map((w,i)=>{const at=D[0]+.5+i*1.35;return t>at&&<Tile key={w} char={w} x={318+i*92} y={104-bounce(t-at,24)} size={78*Math.min(1,k(at,.14)*1.1)} r={i%2?4:-4} color="#5fbf4a"/>})}
      <Pop x={bx} y={G-70} k={k(HIT,.4)}/><Fog from={[TX+50,G-120]} to={[520,140]} k={k(7,.3)} t={t} w={40} o={1-e(7.3,.3)} colors={['#dff5c4','#fff']}/>
      <WordShot c={c} t={raw<HIT?raw:t} slot={SLOT} size={116} hand={hand} target={[bx,G-80]} rise={120}/>
    </View>
  }
  if(c==='餅'){
    // 餅比他大好多：啃一個門、兩個窗，搬進去住；睡著了嘴巴還在吃，牆壁少一塊
    const PIE=286+40*p,px=TX+46,py=G-PIE*.47,B=[2.2,2.55,2.9,3.35,3.6],n=B.filter(b=>t>=b).length,IN=3.95,nap=t>4.7
    const act=t<HIT?poses(t,[[0,'tinyCry'],[.6,'tiny'],[1,'surprised']]):t<2.15?poses(t,[[HIT,'tinyRun']]):t<IN?cycle(t,.17,['tinyBite','tiny']):poses(t,[[IN,'tinyRun'],[4.35,'smug'],[5.02,'tinyBite'],[5.32,'smug'],[5.82,'tinyBite'],[6.12,'smug'],[6.62,'tinyBite'],[6.92,'smug']])
    const x=track(t,[[HIT,TX-70],[2.1,TX-96],[3.2,TX-60],[3.35,TX+60],[3.75,TX+70],[IN,TX-50],[4.35,px-52]]),inside=t>4.2,more=nap?Math.min(3,Math.floor((t-5.1)/.8)+1):0
    return <View z={track(t,[[0,1.12],[4.4,1.12],[5.2,1.3]])} x={track(t,[[4.4,410],[5.2,330]])} y={track(t,[[4.4,250],[5.2,290]])} q={shake(raw,HIT,p)}><Valley t={t} dusk={nap?1:0}/>
      <Trio t={t} boy={boy([[1.7,'surprised'],[2.4,'laugh'],[3.6,'point'],[4.7,'peek'],[5.8,'giggle'],[6.8,'yawn']])} dad={poses(t,[[0,'point'],[HIT,'surprised'],[2.6,'hungry'],[3.8,'surprised'],[4.8,'giggle'],[6.2,'yawn']])}/>
      {inside&&<><circle cx={px} cy={py} r={PIE*.4} fill="#7a3f16"/><rect x={px-PIE*.3} y={py} width={PIE*.6} height={PIE*.4} fill="#7a3f16"/><ellipse cx={px-52} cy={G-34} rx="58" ry="50" fill="#ffd36b" opacity=".8"/><C who="mawking" act={act} x={px-50} y={G-10} size={104} right t={t} shadow={false} squash={nap?.06*sin(t*4):0}/></>}
      {t>=HIT&&<g transform={`translate(${px} ${G}) scale(${1+.14*a(HIT,.3)} ${1-.18*a(HIT,.3)})`}><g transform={`scale(${PIE/240})`}><Bitten spots={[...PIE_HOLES.slice(0,n),...(nap?[[92,-176,25],[70,-204,24],[108,-150,22]].slice(0,Math.max(0,more)):[])]} n={12}><image href="/props/big-pancake.png" x="-125" y="-238" width="250" height="250"/></Bitten></g></g>}
      {!inside&&<C who="mawking" act={act} x={x} size={TS*.86} right={t<3.3||t>IN} t={t} hop={t>HIT&&t<2.1?step(t,14):t>3.2&&t<3.8?64:0} squash={t>2.15&&t<IN?.07*sin(t*34):0} shadow={t<3.2||t>3.8}/>}
      {t>2.15&&t<IN&&seq(6).map(i=>{const u=(t*2.6+i/6)%1;return <circle key={i} cx={(t<3.2?px-80:px+60)+70*(i/5-.5)*u*2} cy={(t<3.2?G-50:G-120)-40*u+120*u*u} r={6*(1-u)+2} fill="#e0a548" stroke="#8a5a1c" strokeWidth="2"/>})}
      {t>4.4&&<Steam x={px+60} y={py-PIE*.36} t={t} n={2} s={.8} o={.9*e(4.4,.4)}/>}{nap&&<Zzz x={px-20} y={G-96} s={.85} t={t}/>}
      <Puff x={px} y={G-20} k={k(HIT,.6)} s={1.5}/><Pop x={px+100} y={G-210} k={k(5.1,.3)}/>
      <WordShot c={c} t={raw<HIT?raw:t} slot={SLOT} size={116} hand={hand} target={[px,G-130]} rise={90}/>
    </View>
  }
  // 蛋：正要一口咬下去，蛋先開了。小鴨第一眼看到他
  const OPEN=2.3,CALL=2.95,RUN=3.9,SIT=6.1,EGG=176+30*p,ex=TX+116,dash=t>=RUN&&t<SIT,w=(t-RUN)*3.1,run:Point=[430+240*cos(PI+w),0],duck:Point=[430+240*cos(PI+w-.62),0]
  const x=t<RUN?track(t,[[0,TX],[2,TX+6],[OPEN,TX+6],[2.5,TX-26]]):dash?run[0]-0:track(t,[[SIT,run[0]],[6.35,TX+10]]),right=dash?sin(PI+w)<0:true
  const act=t<RUN?poses(t,[[0,'tinyCry'],[.6,'tiny'],[1,'surprised'],[HIT,'tinyRun'],[2,'tinyBite'],[OPEN,'surprised'],[CALL+.2,'scared'],[3.5,'surprised']]):dash?cycle(t,.5,['tinyRun','tinyCry']):poses(t,[[SIT,'dizzy'],[6.55,'tiny'],[7.05,'smug']])
  const dx=t<3.5?ex:t<RUN?mix(ex,TX+60,k(3.5,.4)):dash?duck[0]:track(t,[[SIT,duck[0]],[6.4,TX+100],[6.7,TX+4]])
  const depth=(q:number)=>dash?18*sin(q):0
  return <View {...NEAR} q={shake(raw,HIT,p*.5)}><Valley t={t}/>
    {dash&&sin(w+PI)<0&&<C who="mawking" act={act} x={x} y={G-26} size={TS*.9} right={right} t={t} hop={step(t,16,17)}/>}
    <Trio t={t} boy={boy([[1.7,'happy'],[OPEN,'surprised'],[CALL,'laugh'],[RUN,'surprised'],[4.6,'laugh'],[6.2,'happy'],[7,'giggle']])} dad={poses(t,[[0,'point'],[OPEN,'surprised'],[3.1,'giggle'],[4.2,'laugh'],[5.4,'surprised'],[6.4,'happy']])}/>
    {t>=HIT&&t<OPEN&&<g transform={`translate(${ex+(t>1.9?4*sin(t*60):0)} ${G}) scale(${1+.22*a(HIT,.3)} ${1-.26*a(HIT,.3)})`}><ellipse cx="0" cy="3" rx={EGG*.34} ry={EGG*.05} fill="#1d183844"/><path d={`M0 ${-EGG*.98}C${EGG*.24} ${-EGG*.98} ${EGG*.41} ${-EGG*.58} ${EGG*.41} ${-EGG*.36}C${EGG*.41} ${-EGG*.12} ${EGG*.22} 0 0 0C${-EGG*.22} 0 ${-EGG*.41} ${-EGG*.12} ${-EGG*.41} ${-EGG*.36}C${-EGG*.41} ${-EGG*.58} ${-EGG*.24} ${-EGG*.98} 0 ${-EGG*.98}Z`} fill="#fbf4e4" stroke={ink} strokeWidth="6"/><path d={`M${EGG*.3} ${-EGG*.5}Q${EGG*.36} ${-EGG*.2} ${EGG*.1} ${-EGG*.07}`} stroke="#e2d3b8" strokeWidth="9" strokeLinecap="round" fill="none"/><path d={`M${-EGG*.24} ${-EGG*.5}Q${-EGG*.2} ${-EGG*.72} ${-EGG*.08} ${-EGG*.82}`} stroke="#fff" strokeWidth="9" strokeLinecap="round" fill="none"/>{t>1.86&&<path d={`M${-EGG*.33} ${-EGG*.5}l${EGG*.11} ${-EGG*.08}l${EGG*.09} ${EGG*.11}l${EGG*.12} ${-EGG*.13}l${EGG*.11} ${EGG*.12}l${EGG*.12} ${-EGG*.1}l${EGG*.1} ${EGG*.06}`} stroke={ink} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none"/>}</g>}
    {t>=OPEN&&t<4.6&&seq(6).map(i=>{const u=k(OPEN,.7);return u<1&&<path key={i} transform={`translate(${ex+(i-2.5)*60*u*1.6} ${G-90-150*u+300*u*u}) rotate(${i*50+u*300})`} d="M-22 0L-8 -20L14 -14L22 6L-4 18Z" fill="#f6efe0" stroke={ink} strokeWidth="5" strokeLinejoin="round"/>})}
    {!(dash&&sin(w+PI)<0)&&<C who="mawking" act={act} x={x} y={G+depth(w)} size={t>=SIT?TS:TS*(t<RUN?1:1.06)} right={right} t={t} hop={dash?step(t,18,17):t>HIT&&t<2?14*abs(sin(t*10)):30*a(OPEN,.3)} squash={.2*a(SIT,.3)}/>}
    {t>=OPEN&&<Stand name="prop:egg-duckling" x={dx} y={G+(dash?depth(w-.62):0)} size={t<3.5?EGG*.9:mix(128,104,k(6.4,.3))} t={t} flip={dash?sin(PI+w-.62)<0:false} hop={(t<3.5?bounce(t-OPEN,50):dash?step(t,20,19):t>6.7?84+7*abs(sin(t*6)):t>6.35?84*k(6.35,.35)+toss(k(6.35,.35),70):0)} squash={.16*a(CALL,.3)}/>}
    <Hearts x={dx} y={t>6.7?G-190:G-130} t={t} k={(t>CALL?1:0)*(dash?.6:1)} n={4} w={90}/>
    <Pop x={ex} y={G-90} k={k(OPEN,.4)}/><Pop x={ex} y={G-90} k={k(HIT,.4)}/>
    <WordShot c={c} t={raw<HIT?raw:t} slot={SLOT} size={116} hand={hand} target={[ex,G-90]} rise={120}/>
  </View>
}
export const reels:Reel[]=[kingReel('bigmouth','大嘴魔王',{cave:Cave,mouth:Mouth,eaten:Eaten,feed:Feed,drive:Drive,inside:Inside,angry:Angry,huge:Huge,trick:Trick,tiny:TinyPage,bite:Bite,cry:Cry,last:Last},cheer)]
