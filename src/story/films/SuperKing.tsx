import {useId} from 'react'
import {PI,Pop,abs,cos,ink,seq,sin,timing,type Point,type Reel,type Shot} from './ReelKit'
import {GROUND as G,Impact,Speed,Tile,Water,mix,poses,shake,stop,track} from './CrewKit'
import {C,Confetti,Dark,Dizzy,Fog,HIT,Heart,Hearts,Meadow,NameSlam,Pic,Puff,Puffy,Rays,Shards,Spark,Steam,Stink,Suck,View,WordShot,bounce,cycle,kingReel,lerp,on,step,still,toss} from './KingKit'
import {cheer} from '../../lib/sfx'

// 《超大魔王》：三個魔王撞成一個，還把太陽吃了。大家太小，就疊成一個大人，把太陽打出來。
// 超大魔王固定在左邊面向右，七個夥伴在右邊；合體以後七個人就是大人的手腳。

type Act={pose:string;since:number}
const GY=G+8, MX=200, MS=486, SUN:Point=[744,72], VX=588, BLOOMS=[18,78,146,404,440,790]
const WHO=['yang','ironturtle','comet','eric','strongman','waveelephant','golem']
const TX=[466,554,642,510,596,682,758], TY=[G+16,G+16,G+16,G-14,G-14,G-14,G-14], TS=[146,142,150,190,196,196,198]
const REST=['scared','scared','scared','scared','surprised','scared','surprised']
const all=(n:number,t:number,keys:[number,string][],late=.05)=>seq(n).map(i=>poses(t,keys.map(([at,p]):[number,string]=>[at<=0?0:at+i*late,p])))
/** 七個人先照自己平常的樣子，再一起換 */
const crew=(t:number,first:string[],keys:[number,string][],last?:number,late=.05)=>seq(7).map(i=>poses(t,[[0,first[i]],...keys.map(([at,p]):[number,string]=>[at+i*late,p]),...(last?[[last+i*.03,first[i]] as [number,string]]:[])]))
type TeamProps={t:number;acts:Act[];x?:number[];y?:number[];size?:number[];hop?:number[];r?:number[];right?:boolean[];squash?:number[];flip?:(number|undefined)[];skip?:number[];shadow?:boolean}
function Team({t,acts,x=TX,y=TY,size=TS,hop,r,right,squash,flip,skip=[],shadow=true}:TeamProps){
  return <>{[6,5,4,3,2,1,0].map(i=>!skip.includes(i)&&<C key={i} who={WHO[i]} act={acts[i]} x={x[i]} y={y[i]} size={size[i]} t={t} hop={hop?.[i]} r={r?.[i]} right={right?.[i]} squash={squash?.[i]} flip={flip?.[i]} shadow={shadow}/>)}</>
}
/** 草地：dark 是天黑多少（太陽被吃掉），dusk 是傍晚多少 */
function World({t,dark=0,sun=true,dusk=0,droop=0}:{t:number;dark?:number;sun?:boolean;dusk?:number;droop?:number}){
  return <><Meadow t={t} sun="" blooms={BLOOMS} droop={Math.max(droop,dark*.8)}/>{sun&&<Pic name="prop:sun-happy" x={SUN[0]} y={SUN[1]+150*dusk} size={124} r={5*sin(t*2)}/>}{dusk>0&&<g opacity={dusk}><Meadow t={t} sun="" blooms={BLOOMS} dusk={1}/></g>}
    {dark>0&&<><rect x="-200" y="-1400" width="1200" height="2100" fill="#15113d" opacity={.78*dark}/>{seq(34).map(i=><circle key={i} cx={i*191%820-10} cy={i*67%200+6} r={1.6+i%3*.9} fill="#fff6cf" opacity={dark*(.55+.35*sin(t*2+i))}/>)}</>}</>
}
/** 超大魔王：glow 是肚子裡的太陽多亮；吃飽的姿勢看得到太陽的臉 */
function Mega({t,act,x=MX,y=GY,size=MS,r=0,hop=0,squash=0,glow=0,face='sun-shock'}:{t:number;act:Act;x?:number;y?:number;size?:number;r?:number;hop?:number;squash?:number;glow?:number;face?:string}){
  const id=useId(),belly=act.pose==='full',[bx,b0]=on(x,y,size,.46,belly?.58:.77,true),by=b0-hop
  return <>{glow>0&&<><defs><radialGradient id={id}><stop stopColor="#fff0a0"/><stop offset=".4" stopColor="#ffb52e" stopOpacity=".62"/><stop offset="1" stopColor="#ff9d1e" stopOpacity="0"/></radialGradient></defs><circle cx={bx} cy={by} r={size*.8} fill={`url(#${id})`} opacity={glow*(.7+.12*sin(t*6))}/></>}
    <C who="megaking" act={act} x={x} y={y} size={size} t={t} r={r} hop={hop} squash={squash} right/>
    {glow>0&&<g opacity={glow} transform={`rotate(${r} ${x} ${y})`}><circle cx={bx} cy={by} r={size*(belly?.23:.17)} fill={`url(#${id})`} opacity={belly?.9:.75}/>{belly&&<Pic name={'prop:'+face} x={bx+size*.014*sin(t*9)} y={by+size*.012*cos(t*11)} size={size*.25} r={8*sin(t*7)} o={.86}/>}</g>}</>
}

// ── 合體 ──
type Body={x:number;y?:number;s:number;a:number;b:number;crouch?:number;lean?:number;walk?:number;fist?:number}
const rad=(d:number)=>d*PI/180
/** 大人的骨架：大力士和石頭人當腳、大浪象當身體、鐵甲龜和飛腿豹當手、爸爸當頭、楊捷睿站在頭上。a、b 是前後兩隻手的角度（0 往下、90 往前、180 往上） */
function joints({x,y=GY,s,a,b,crouch=0,lean=0,walk=0,fist=1}:Body){
  const lf=Math.max(0,sin(walk))*28,rf=Math.max(0,-sin(walk))*28,up=88*crouch-(walk?7*abs(sin(walk)):0),hip:Point=[0,-166+up]
  const turn=([px,py]:Point):Point=>{const d=rad(lean),qx=px-hip[0],qy=py-hip[1];return [hip[0]+qx*cos(d)-qy*sin(d),hip[1]+qx*sin(d)+qy*cos(d)]}
  const w=([px,py]:Point):Point=>[x+s*px,y+s*py],arm=([px,py]:Point,d:number):Point=>[px-128*sin(rad(d)),py+128*cos(rad(d))]
  const sa=turn([-54,-282+up]),sb=turn([58,-282+up]),A=arm(sa,a),B=arm(sb,b),fa:Point=[-76,-lf],fb:Point=[78,-rf],neck=turn([0,-300+up]),head=turn([0,-372+up])
  const put=(p:Point,size:number,r=0,mid=false)=>{const [px,py]=w(p);return {x:px,y:py+(mid?.453*size*s:0),size:size*s,r}}
  return {hip:w(hip),neck:w(neck),head:w(head),sa:w(sa),sb:w(sb),A:w(A),B:w(B),fa:w(fa),fb:w(fb),
    put:[put(turn([6,-420+up]),146,lean),{...put(A,164*fist,0,true),flip:(a-90)*.62},{...put(B,166,0,true),flip:(b-90)*.3},put(turn([2,-216+up]),250,lean),put([fa[0]-4,fa[1]],204),put(turn([0,-112+up]),246,lean),put([fb[0]+6,fb[1]],208)] as {x:number;y:number;size:number;r:number;flip?:number}[]}
}
/** 畫大人。u 是每個人飛到位子上多少（合體的時候用），aura 是身上的光 */
function Giant({t,body,acts,u,aura=1,sink=0}:{t:number;body:Body;acts:Act[];u?:number[];aura?:number;sink?:number}){
  const j=joints(body),s=body.s,bone=(p:Point,q:Point,w:number)=><path d={`M${p[0]} ${p[1]}L${q[0]} ${q[1]}`} strokeWidth={w*s}/>
  const skin=(extra:number)=><>{bone(j.hip,j.fa,96+extra)}{bone(j.hip,j.fb,96+extra)}{bone(j.hip,j.neck,142+extra)}{bone(j.sa,j.A,78+extra)}{bone(j.sb,j.B,78+extra)}{bone(j.sa,j.sb,92+extra)}<circle cx={j.head[0]} cy={j.head[1]} r={(80+extra/2)*s} stroke="none"/></>
  return <>{aura>0&&<g strokeLinecap="round" opacity={aura}><g stroke="#fff3a8" fill="#fff3a8" opacity={.34+.08*sin(t*7)}>{skin(46+8*sin(t*7))}</g><g stroke="#ffd23c" fill="#ffd23c" opacity=".62">{skin(14)}</g><g stroke="#fff6c9" fill="#fff6c9" opacity=".75">{skin(-10)}</g></g>}
    {[2,6,4,3,5,0,1].map(i=>{const v=u?u[i]:1,p=j.put[i],x=mix(TX[i],p.x,v),y=mix(TY[i],p.y,v),size=mix(TS[i],p.size,v);return <C key={i} who={WHO[i]} act={acts[i]} x={x} y={y} size={size} t={t} r={p.r*v} hop={v>0&&v<1?toss(v,120):0} flip={v>0&&v<1?-360*v:v>=1&&p.flip?p.flip:undefined} shadow={v<=0} squash={(i===4||i===6)&&v>=1?.26*(body.crouch??0)+sink:0}/>})}</>
}
const GO=['point','ready','dash','angry','flex','idle','stomp']
/** 決鬥前的站位：大人在右邊擺好架式 */
const DUEL:Body={x:612,s:.74,a:62,b:-18}

// ── 掉下來 ──
const PX=[112,248,384], KW=['mawking','ironking','stinkking'], BS=[268,290,258]
function Fall({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),LAND=[3.05,3.3,3.55],OUT=[4.7,4.9,5.1],cam=1000*(1-e(1.75,1.05)),S:Point[]=[[170,190],[404,244],[640,176]],FLIP=1.05,HOLD=3.0
  return <View q={LAND.map(b=>shake(t,b,.9)).find(Boolean)}><rect x="-200" y="-200" width="1200" height="900" fill="#3fb1ee"/>
    {cam>1&&seq(7).map(i=>{const y=((i*150-t*560)%760+760)%760-130;return <Puffy key={i} x={[90,330,560,760,210,470,690][i]} y={y} s={1+i%3*.35}/>})}
    <g transform={`translate(0 ${cam})`}><World t={t}/>
      {t>=LAND[0]&&seq(3).map(i=>t>=LAND[i]&&<g key={i}><ellipse cx={PX[i]} cy={G+6} rx="78" ry="19" fill="#4b3a2a"/><ellipse cx={PX[i]} cy={G+3} rx="60" ry="12" fill="#2b2018"/></g>)}
      <Team t={t} acts={crew(t,['happy','eat','happy','eat','laugh','happy','happy'],[[2.05,'surprised'],[2.9,'duck'],[3.95,'surprised'],[5.2,'scared']])} hop={TX.map((_,i)=>LAND.reduce((m,b)=>m+54*a(b+i*.015,.32),0))}/>
      {t<2.2&&<Pic name="🍉" x={424} y={G-10} size={70}/>}</g>
    {/* 三個一邊叫一邊掉 */}
    {seq(3).map(i=>{const dive=k(LAND[i]-.34,.34),[sx,sy]=S[i],x=mix(sx+18*sin(t*3+i*2),PX[i],dive),y=mix(sy+20*sin(t*2.4+i),G-BS[i]*.14,dive*dive);if(t>=LAND[i])return null
      return <g key={i}>{dive>0?<path d={`M${x-26} ${y-60}L${x} ${y-420}L${x+26} ${y-60}Z`} fill="#ffb52e" opacity=".65"/>:seq(3).map(j=><path key={j} d={`M${x-60+j*60} ${y-150-20*sin(t*20+j)}v-70`} stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".8"/>)}
        <Pic name={`${KW[i]}/${dive>0?'scared':cycle(t+i*.13,.44,[['scared','surprised','jump'],['surprised','scared','jump'],['surprised','jump','scared']][i]).pose}`} x={x} y={y} size={BS[i]*1.02} r={dive>0?180*dive:22*sin(t*2.2+i*2)} flip/></g>})}
    {/* 鐵甲撐一把傘，啪，翻過去了 */}
    {t<2.6&&<Pic name="prop:umbrella" x={S[1][0]+34+18*sin(t*3+2)+120*k(1.75,.7)} y={S[1][1]-150+20*sin(t*2.4+1)-520*k(1.75,.7)**1.4} size={150} h={t<FLIP?1:-1} r={t<FLIP?10*sin(t*6):-8+14*sin(t*13)+300*k(1.75,.7)}/>}<Pop x={S[1][0]+40} y={90} k={k(FLIP,.35)}/>
    {cam>100&&<Speed t={t} k={0}/>}
    {/* 頭插在土裡，兩隻腳在外面踢 */}
    {seq(3).map(i=>t>=LAND[i]&&(t<OUT[i]?<Stuck key={i} who={KW[i]} x={PX[i]} size={BS[i]} t={t+i} k={k(LAND[i],.2)}/>:<C key={i} who={KW[i]} act={poses(t,[[OUT[i],'surprised'],[OUT[i]+.42,'dizzy']])} x={PX[i]} y={GY} size={BS[i]} t={t} right hop={120*sin(PI*k(OUT[i],.42))} squash={.2*a(OUT[i]+.42,.28)}/>))}
    {LAND.map((b,i)=><g key={i}><Shards x={PX[i]} y={G} k={k(b,.8)} n={13} reach={200} color="#8a5a2c"/><Puff x={PX[i]} y={G+4} k={k(b,.6)} s={1}/><Impact x={PX[i]} y={G-14} k={k(b,.35)} power={.7}/></g>)}
    {OUT.map((b,i)=><g key={i}><Shards x={PX[i]} y={G} k={k(b,.6)} n={8} reach={130} color="#8a5a2c" size={12}/><Dizzy x={PX[i]} y={G-BS[i]*.78} t={t+i} k={t>b+.5?.9:0}/></g>)}{t>HOLD&&null}
  </View>
}
/** 頭下腳上插在土裡 */
function Stuck({who,x,size,t,k}:{who:string;x:number;size:number;t:number;k:number}){
  const id=useId()
  return <g><defs><clipPath id={id}><rect x={x-300} y="-300" width="600" height={G+302}/></clipPath></defs><g clipPath={`url(#${id})`}><g transform={`translate(${x} ${G+size*.1}) rotate(${180+10*sin(t*15)}) scale(1 ${mix(.7,1,k)})`}><image href={`/hero/${who}/${Math.floor(t/.22)%2?'happy':'surprised'}.png`} x={-size/2} y={-size/2} width={size} height={size}/></g></g><path d={`M${x-74} ${G+10}q14 -24 36 -14q16 -18 38 -4q22 -14 38 4q22 -8 36 14Z`} fill="#7a5230" stroke="#4b3a2a" strokeWidth="5" strokeLinejoin="round"/></g>
}

// ── 變成一個 ──
function Merge({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),MAD=.35,BACK=.95,RUN=1.4,BONK=1.75,BOOM=2.75,away=[36,248,458],run=k(RUN,BONK-RUN)**1.6,bx=(i:number)=>t<RUN?mix(PX[i],away[i],e(BACK,.35)):mix(away[i],248,run),u=k(BOOM,.55),grow=.32+.68*(1-(1-u)**3)+.12*sin(PI*u),COL=['#e2263c','#4a3f8f','#a9b92f'],blow=e(BOOM+.05,.3)*(1-e(4.6,.7)),spin=1-k(BONK,BOOM-BONK)
  return <View q={shake(t,BONK,1)??shake(t,BOOM+.4,1.1)}><World t={t} droop={.5*blow}/>{t>=BOOM&&<Rays x={230} y={210} t={t} k={e(BOOM+.1,.3)*(1-e(4.8,.8))} color="#fff" o={.5}/>}
    <Team t={t} acts={crew(t,REST,[[MAD+.1,'surprised'],[BONK,'duck'],[2.3,'surprised'],[BOOM,'scared'],[4,'surprised'],[5,'scared']])} x={TX.map((x,i)=>x+blow*[34,30,26,34,28,22,18][i])} r={TX.map(()=>13*blow+(blow>.4?2*sin(t*40):0))} hop={TX.map((_,i)=>50*a(BOOM+.4+i*.02,.34))}/>
    {t<BONK&&seq(3).map(i=><C key={i} who={KW[i]} act={poses(t,[[0,'dizzy'],[MAD,'surprised'],[MAD+.2,'angry'],[MAD+.36+i*.05,'point'],[BACK,'angry'],[RUN,i===1?'jump':'dash']])} x={bx(i)} y={GY} size={BS[i]} t={t} right={i===2?false:i===1?t%.5>.25||t>BACK:true} hop={i===1&&t>RUN?230*sin(PI*k(RUN,BONK-RUN)*.86):t>RUN?step(t,18,24):t>BACK?step(t+i*.2,12,16):0}/>)}
    {t>RUN&&t<BONK&&seq(2).map(i=><Puff key={i} x={i?away[2]:away[0]} y={G+4} k={k(RUN,.4)} s={.8}/>)}
    {/* 三個轉成一團 */}
    {t>=BONK&&t<BOOM&&<g>{seq(3).map(i=>{const q=t*17+i*PI*2/3,R=30+76*spin;return <g key={i}><path d={`M${248+(R+70)*cos(q)} ${262+(R+44)*sin(q)}A${R+70} ${R+44} 0 0 0 ${248+(R+70)*cos(q-1.5)} ${262+(R+44)*sin(q-1.5)}`} stroke={COL[i]} strokeWidth="24" strokeLinecap="round" fill="none" opacity=".85"/><Pic name={`${KW[i]}/dizzy`} x={248+R*cos(q)} y={262+R*.6*sin(q)} size={230} r={t*620+i*120}/></g>})}<Pic name="⭐" x={248+190*cos(t*9)} y={250+120*sin(t*9)} size={60} r={t*400}/><Pic name="🌟" x={248+190*cos(t*9+3)} y={250+120*sin(t*9+3)} size={52} r={-t*400}/></g>}
    {t>=BOOM&&<><Mega t={t} act={poses(t,[[BOOM,'roar'],[4.15,'laugh'],[5.2,'idle']])} x={mix(248,MX,u)} size={MS*grow} squash={.16*a(BOOM+.42,.3)} hop={0}/></>}
    <Impact x={248} y={250} k={k(BONK,.4)} power={1.1}/><Puff x={248} y={270} k={k(BOOM-.05,.65)} s={2.2}/><Shards x={230} y={G} k={k(BOOM+.4,.8)} n={14} reach={260} color="#8a5a2c"/>
    <NameSlam text="超大魔王" t={t} at={3.5} gone={5.75} x={588} y={84} size={86} color="#c2263f"/>
  </View>
}

// ── 吃掉太陽 ──
/** 一片黑，只看得到大家的眼睛 */
function Eyes({t,k}:{t:number;k:number}){
  if(k<=0)return null
  const blink=(i:number)=>Math.sin(t*2.6+i*1.7)>.93?.12:1
  return <g opacity={k}><rect x="-200" y="-200" width="1200" height="900" fill="#0b0824" opacity=".97"/>{WHO.map((_,i)=>{const x=TX[i]-.04*TS[i],y=TY[i]-.62*TS[i],r=.062*TS[i],g=.1*TS[i];return <g key={i}>{[-1,1].map(d=><g key={d} transform={`translate(${x+d*g} ${y}) scale(1 ${blink(i)})`}><ellipse rx={r} ry={r*1.25} fill="#fff"/><circle cx={r*.5*sin(t*3+i)} cy={r*.2} r={r*.5} fill="#15113d"/></g>)}</g>})}
    {[-1,1].map(d=><path key={d} transform={`translate(${MX+6+d*24} 168) scale(${d} ${blink(9)})`} d="M-18 -10L22 -22L18 12Q0 16 -18 -10Z" fill="#ffd23c"/>)}</g>
}
function Eat({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),OPEN=.55,PULL=.8,EAT=1.5,LIT=3.15,u=k(PULL,EAT-PULL)**1.7,mouth=on(MX,GY,MS,.47,.56,true),[sx,sy]=lerp(SUN,mouth,u),dark=e(EAT+.05,.35),pull=e(PULL,.3)*(1-e(EAT,.2)),black=e(EAT+.35,.18)*(1-e(LIT,.25)),tug=t>OPEN&&t<PULL+.25
  return <View q={shake(t,EAT,.5)??shake(t,LIT,.3)}><World t={t} dark={dark} sun={false}/>
    {t<EAT&&u<=0&&<Rays x={SUN[0]} y={SUN[1]} t={t} k={1} R={150} color="#fff3a8" o={.4}/>}
    <Team t={t} acts={crew(t,['scared','scared','surprised','scared','surprised','scared','surprised'],[[.5,'surprised'],[EAT,'scared'],[LIT+.1,'surprised'],[4.3,'scared']])} x={TX.map((x,i)=>x-pull*[26,24,22,26,22,16,14][i])} r={TX.map((_,i)=>-14*pull+(pull>.4?2*sin(t*40+i):0))}/>
    <Mega t={t} act={poses(t,[[0,'idle'],[.2,'laugh'],[OPEN,'gape'],[EAT,'full'],[4.25,'laugh'],[5.35,'full']])} glow={e(LIT,.3)} squash={.13*a(EAT,.35)+(t>LIT+.3?.02*sin(t*8):0)} r={t>OPEN&&t<EAT?-3:0}/>
    <Suck x={mouth[0]+60} y={mouth[1]} t={t} k={pull} reach={560} spread={240}/>
    {t<EAT&&<Pic name={t<.5?'prop:sun-happy':'prop:sun-shock'} x={sx+(tug?5*sin(t*50):0)} y={sy-60*sin(PI*u)} size={128*(1-.45*u)} w={1+.3*sin(PI*Math.min(1,u*1.3))} r={t<.5?5*sin(t*2):-260*u}/>}
    <Pop x={mouth[0]} y={mouth[1]} k={k(EAT,.35)}/><Eyes t={t} k={black}/>{t>EAT+.4&&t<LIT&&<text x={MX+130} y={150} fontSize="54" fontWeight="900" fill="#ffd23c" transform={`rotate(${6*sin(t*9)} ${MX+140} 140)`} opacity={black}>?</text>}
  </View>
}

// ── 選「叫誰來打」 ──
const BELLY:Point=on(MX,GY,MS,.46,.58,true), MOUTH:Point=on(MX,GY,MS,.47,.56,true)
function Fight({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t)
  if(c==='豹'){
    // 太快了，煞不住，直接衝進他嘴裡；在肚子裡繼續跑，魔王癢得受不了
    const IN=2.95,OUT=5.15,HOME=5.8,dash=t>=HIT&&t<IN,inside=t>=IN&&t<OUT,q=t*8.5
    const at=():[number,number,number,boolean]=>t<1.8?[mix(TX[2],-140,k(HIT,.3)),TY[2],150,false]:t<2.2?[mix(-140,930,k(1.86,.32)),G-26,132,true]:t<2.56?[mix(930,-140,k(2.24,.3)),TY[2]+6,158,false]:[mix(900,MOUTH[0],k(2.6,.35)),mix(TY[2],MOUTH[1]+40,k(2.6,.35)),mix(150,86,k(2.6,.35)),false]
    const [cx,cy,cs,cr]=at(),home=k(OUT,HOME-OUT),tick=inside?1:0
    return <View q={shake(raw,HIT,p*.4)??(inside?`translate(${3*sin(t*37)} ${2*cos(t*33)})`:undefined)??shake(t,HOME,.4)}><World t={t} dark={1} sun={false}/>
      <Team t={t} skip={t>=HIT&&t<HOME?[2]:[]} acts={seq(7).map(i=>i===2?poses(t,[[0,REST[2]],[.32,'know'],[.62,'ready'],[HOME,'dizzy'],[7.3,REST[2]]]):poses(t,[[0,REST[i]],[.45+i*.04,'happy'],[1.55+i*.03,'surprised'],[IN+.1,'scared'],[3.7+i*.05,'surprised'],[HOME,'giggle'],[7.25+i*.03,REST[i]]]))} hop={TX.map((_,i)=>i===2?30*a(HOME,.3):0)}/>
      <Mega t={t} act={t<HIT?still('full'):inside&&t>IN+.35&&t<OUT-.2?still('full'):poses(t,[[0,'full'],[HIT+.05,'surprised'],[2.3,'gape'],[IN,'full'],[OUT-.2,'gape'],[HOME-.1,'laugh'],[7.25,'full']])} glow={1} r={inside?7*sin(t*15):0} hop={inside?26*abs(sin(t*9)):0} squash={.12*a(IN,.3)+(inside?.05*sin(t*18):0)}/>
      {dash&&seq(4).map(i=><g key={i} opacity={1-i*.24}><C who="comet" act={still('dash')} x={cx+(cr?-1:1)*i*46} y={cy-i*2} size={cs} t={t} right={cr} shadow={i===0&&t<2.56}/></g>)}{dash&&<Speed t={t} k={.7} dir={t>1.8&&t<2.2?1:-1}/>}{dash&&t>2.6&&<g stroke="#ffd23c" strokeWidth="6" strokeLinecap="round">{seq(6).map(i=><path key={i} d={`M${cx+30+i*10} ${cy}l${26+i*9} ${-8-i*7}`}/>)}</g>}
      {inside&&tick>0&&<g opacity=".88"><Dark k={.92} tint={[.12,.03,.05]}><C who="comet" act={still('dash')} x={BELLY[0]+74*cos(q)} y={BELLY[1]+66+34*sin(q)-26*abs(sin(t*9))} size={118} t={t} right={sin(q)>0} r={7*sin(t*15)} shadow={false}/></Dark></g>}
      {t>=OUT&&t<HOME&&<C who="comet" act={still('surprised')} x={mix(MOUTH[0]+40,TX[2],home)} y={mix(MOUTH[1]+50,TY[2],home)-170*sin(PI*home)} size={mix(90,TS[2],home)} t={t} flip={720*home} shadow={false}/>}
      <Pop x={MOUTH[0]} y={MOUTH[1]} k={k(IN,.35)}/><Puff x={MOUTH[0]+60} y={MOUTH[1]} k={k(OUT,.5)} s={.9}/><Puff x={TX[2]} y={G+10} k={k(HOME,.5)} s={.7}/><Dizzy x={TX[2]} y={TY[2]-130} t={t} k={t>HOME+.15&&t<7.25?.8:0}/>{inside&&t>3.4&&<text x={MX+150} y={96} fontSize="60" fontWeight="900" fill="#ffe14d" stroke={ink} strokeWidth="10" paintOrder="stroke" transform={`rotate(${10*sin(t*14)} ${MX+170} 80)`}>!?</text>}{t>HOME&&t<7.2&&<Steam x={TX[2]} y={TY[2]-130} t={t} n={3} s={.9}/>}
      <WordShot c={c} t={raw<HIT?raw:t} hand={[TX[2]-20,G-80]} target={[MOUTH[0]+30,150]}/>
    </View>
  }
  // 象：水噴在發燙的肚子上，滋——全部變成雲，飄到大家頭上又下雨
  const FRONT=.75,WET=[HIT,3.7],DARK=4.75,OFF=6.5,step2=e(FRONT,.4)*(1-e(6.45,.65)),ex=mix(TX[5],508,step2),ey=mix(TY[5],G+22,step2),es=mix(TS[5],240,step2),tip=on(ex,ey,es,.12,.5),CX=[446,528,612,696,772],born=(i:number)=>2.05+i*.32,rain=e(DARK+.15,.3)*(1-e(OFF-.25,.3)),wet=t>DARK+.25&&t<7.2
  return <View q={shake(raw,HIT,p*.4)}><World t={t} dark={1} sun={false}/>
    <Mega t={t} act={poses(t,[[0,'full'],[HIT+.1,'surprised'],[2,'full'],[3.9,'laugh'],[5,'full'],[5.6,'laugh'],[7.25,'full']])} glow={1+.25*e(1.7,.4)*(1-e(4,.5))} squash={t>2&&t<3.7?.02*sin(t*24):0}/>
    <Team t={t} skip={[5]} acts={seq(7).map(i=>poses(t,[[0,REST[i]],[.45+i*.04,'happy'],[2.4+i*.05,'surprised'],[DARK+.3+i*.04,'cold'],[7.25+i*.03,REST[i]]]))}/>
    {t<WET[1]+.2&&<Water from={tip} to={[BELLY[0]+36,BELLY[1]+6]} k={k(HIT,.3)*(1-k(WET[1]-.1,.25))} t={t} power={.45+.5*p}/>}
    <C who="waveelephant" act={poses(t,[[0,REST[5]],[.32,'know'],[.62,'inhale'],[1,'blast'],[WET[1],'surprised'],[DARK+.3,'cold'],[6.4,'tired'],[7.25,REST[5]]])} x={ex} y={ey} size={es} t={t} hop={step2>0&&step2<1?step(t,12,14):0}/>
    {t>1.7&&t<4&&seq(5).map(i=><Puff key={i} x={BELLY[0]+20+i*16} y={BELLY[1]-10-i*8} k={(t*1.5+i*.2)%1} s={.55} color="#fff" edge="#cfe3f2"/>)}{t>1.7&&t<4&&<Steam x={BELLY[0]+20} y={BELLY[1]-70} t={t*1.8} n={6} s={1.5}/>}
    {CX.map((x,i)=>{const b=born(i),v=e(b,1.1),off=k(OFF+i*.04,.6),dk=t>DARK+i*.05,s=(i%2?150:168)*Math.min(1,v*1.5);return t>b&&off<1&&<g key={i}>{rain>0&&seq(4).map(j=>{const w=(t*2.3+j*.27+i*.13)%1;return <path key={j} d={`M${x-42+j*28} ${118+230*w}l-6 24`} stroke="#a9e4ff" strokeWidth="6" strokeLinecap="round" opacity={rain*(1-w*.4)}/>})}<Pic name={dk?'prop:cloud-dark':'prop:cloud-happy'} x={mix(BELLY[0]+30,x,v)+8*sin(t*2+i)+300*off} y={mix(BELLY[1]-30,74+i%2*22,v)-240*off} size={s} w={1+.12*a(DARK+i*.05,.3)}/></g>})}
    {wet&&TX.map((x,i)=>i!==5&&<path key={i} d={`M${x-30} ${TY[i]-TS[i]*.9}q8 14 0 20M${x+26} ${TY[i]-TS[i]*.86}q8 14 0 20`} stroke="#8bd3ff" strokeWidth="6" strokeLinecap="round" fill="none"/>)}
    <WordShot c={c} t={raw<HIT?raw:t} hand={[tip[0]-6,tip[1]-50]} target={[BELLY[0]+30,130]}/>
  </View>
}

// ── 大家都太小 ──
function Tiny({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),UP=[.75,1.25,1.75],STOMP=3.0,IDEA=4.15,DOWN=5.05,pull=1-e(DOWN,.5),grow=(e(UP[0],.2)*150+e(UP[1],.2)*230+e(UP[2],.2)*330)*pull,size=MS+grow,mx=mix(MX,392-.4*size,grow>0?Math.min(1,grow/150):0),small=1-.34*e(UP[0],1.2)*pull,sx=(x:number)=>mix(640,x,small),jump=k(STOMP+.04,.62),on2=t>STOMP+.66?1-e(DOWN+.1,.35):0
  const ride=[3,4,6],px=(i:number)=>i<3&&jump>0?mix(sx(TX[i]),sx(TX[ride[i]]),t<DOWN+.1?jump:on2):sx(TX[i]),py=(i:number)=>i<3&&jump>0?mix(TY[i],TY[ride[i]]-TS[ride[i]]*small*.8,t<DOWN+.1?jump:on2):TY[i]
  return <View q={UP.map(b=>shake(t,b+.12,.7)).find(Boolean)??shake(t,STOMP,1.3)}><World t={t} dark={1} sun={false}/>
    <Mega t={t} act={poses(t,[[0,'full'],[UP[0],'roar'],[UP[1],'full'],[UP[2],'roar'],[2.5,'laugh'],[DOWN,'full']])} glow={1} x={mx} size={size} hop={90*sin(PI*k(STOMP-.42,.42))} squash={.07*a(STOMP,.3)}/>
    {t>STOMP-.45&&t<STOMP&&<ellipse cx="560" cy={G+8} rx={320*k(STOMP-.45,.4)} ry="26" fill="#07051a" opacity=".5"/>}
    <Team t={t} acts={seq(7).map(i=>poses(t,[[0,REST[i]],[UP[0]+i*.02,'surprised'],[UP[2],'scared'],[STOMP+.04,'surprised'],[STOMP+.7,i<3?'dizzy':'surprised'],[IDEA-.35,'surprised'],...(i===0?[[IDEA,'know']] as [number,string][]:[[IDEA+.35+i*.03,'happy']] as [number,string][]),[5.75,REST[i]]]))} x={TX.map((_,i)=>px(i))} y={TX.map((_,i)=>py(i))} size={TS.map(s=>s*small)} hop={TX.map((_,i)=>(i<3?210:120)*sin(PI*jump)+(on2>0&&t>DOWN+.1&&i<3?50*sin(PI*k(DOWN+.1,.35)):0)+UP.reduce((m,b)=>m+20*a(b+.12,.28),0))} flip={TX.map((_,i)=>i<3&&jump>0&&jump<1?-360*jump:undefined)}/>
    <Shards x={300} y={G+4} k={k(STOMP,.8)} n={16} reach={300} color="#4b4a6a" size={22}/><Puff x={240} y={G+10} k={k(STOMP,.7)} s={1.5}/><Puff x={470} y={G+14} k={k(STOMP+.05,.6)} s={.9}/>
    {t>IDEA&&t<DOWN+.4&&<g transform={`translate(${px(0)-4} ${py(0)-TS[0]*small-34}) scale(${1+.1*sin(t*12)})`}><Rays x={0} y={0} t={t*4} k={1} R={70} color="#fff3a8" o={.7}/><Pic name="💡" x={0} y={0} size={70}/></g>}
  </View>
}

// ── 選「變成一個大＿」 ──
function Join({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),hand:Point=[TX[0]-22,G-124]
  if(c==='球'){
    // 大家抱成一顆球滾過去，被魔王接住、舉高、丟出去；繞一圈從後面回來，打到他的頭
    const BALL=1.95,GRAB=2.75,THROW=3.45,BACK=5.0,BONK=5.3,OPEN=6.0,R=106,held:Point=[MX-4,GY-.93*MS+20],roll=k(2.05,GRAB-2.05),up=k(GRAB,.35)
    const at:Point=t<GRAB?[mix(600,404,roll*roll),G+14-R]:t<THROW?lerp([404,G+14-R],[held[0]+4*sin(t*30),64],up):t<3.95?lerp([held[0],64],[980,40],k(THROW,.45)):t<BONK?lerp([-160,60],[96,96],k(BACK,BONK-BACK)):[mix(96,600,k(BONK,OPEN-BONK)),mix(96,G+14-R,k(BONK,OPEN-BONK)**2)-110*sin(PI*k(BONK,OPEN-BONK))]
    const seen=t>=BALL&&t<OPEN&&!(t>3.95&&t<BACK),spin=t<GRAB?-520*roll:t<THROW?20*sin(t*20):t*760,join=k(1.5,BALL-1.5),burst=k(OPEN,.35)
    return <View q={shake(raw,HIT,p*.4)??shake(t,THROW,.5)??shake(t,BONK,.8)??shake(t,OPEN,.4)}><World t={t} dark={1} sun={false}/>
      <Mega t={t} act={poses(t,[[0,'full'],[1.7,'surprised'],[2.35,'gape'],[GRAB,'roar'],[THROW,'punch'],[4.1,'laugh'],[BONK,'hit'],[6.4,'laugh'],[7.25,'full']])} glow={1} hop={40*a(THROW,.3)} r={-6*a(BONK,.5)}/>
      {(t<BALL||t>=OPEN)&&<Team t={t} acts={seq(7).map(i=>t<OPEN?poses(t,[[0,REST[i]],...(i===0?[[.32,'know'],[.62,'lift'],[1,'throw']] as [number,string][]:[[.5+i*.04,'happy']] as [number,string][]),[1.5,'jump']]):poses(t,[[OPEN,'surprised'],[OPEN+.35,'dizzy'],[7.2+i*.03,REST[i]]]))} x={TX.map(x=>t<OPEN?mix(x,600,join):mix(600,x,burst))} y={TY.map(y=>t<OPEN?mix(y,G-40,join):y)} hop={TX.map((_,i)=>t<OPEN?90*sin(PI*join):(60+i*16)*sin(PI*burst))} size={TS.map(s=>t<OPEN?mix(s,s*.7,join):mix(s*.7,s,burst))}/>}
      {seen&&<g transform={`translate(${at[0]} ${at[1]}) rotate(${spin})`}><Ball R={R} t={t}/></g>}{t>THROW&&t<3.95&&<Speed t={t} k={1} dir={1}/>}
      {t>3.95&&t<BACK&&<g><path d={`M${830-60*(t-4)} ${190-50*sin(t*3)}q-20 -14 -40 0`} stroke="#fff" strokeWidth="6" strokeLinecap="round" fill="none" opacity=".7"/><Pic name="💫" x={728} y={96} size={104*sin(PI*k(3.95,.9))} r={t*200}/></g>}
      <Puff x={600} y={G-70} k={k(BALL-.05,.5)} s={1.5}/><Impact x={110} y={110} k={k(BONK,.4)} power={.7}/><Dizzy x={MX-20} y={50} t={t} k={t>BONK+.1&&t<6.4?1:0}/><Puff x={600} y={G-60} k={k(OPEN-.03,.5)} s={1.6}/>{TX.map((x,i)=><Dizzy key={i} x={x} y={TY[i]-TS[i]*.9} t={t+i} r={36} k={t>OPEN+.35&&t<7.2?.6:0}/>)}
      <WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={[600,190]}/>
    </View>
  }
  // 人：兩隻腳、身體、兩隻手、頭……最後楊捷睿跳到最上面，光一亮，變成一個大人
  const AT=[3.7,2.85,2.95,3.3,1.75,2.4,1.95],D=.42,u=AT.map(b=>k(b,D)),on3=AT.map(b=>b+D),FORM=4.35,body:Body={x:612,s:.66,a:mix(24,40,e(FORM,.4)),b:mix(10,-14,e(FORM,.4)),crouch:1},glow=e(FORM,.35)
  return <View q={on3.map(b=>shake(t,b,.22)).find(Boolean)??shake(raw,HIT,p*.4)??shake(t,FORM,.7)}><World t={t} dark={1} sun={false}/>{glow>0&&<Rays x={612} y={250} t={t} k={glow} color="#fff3a8" o={.42}/>}
    <Mega t={t} act={poses(t,[[0,'full'],[1.7,'laugh'],[3.4,'full'],[FORM+.1,'surprised'],[5.6,'full'],[6.3,'surprised']])} glow={1}/>
    {t>2&&<g opacity={e(2.2,.4)*(1-e(5.6,.8))} transform={`translate(612 ${mix(216,196,glow)}) scale(${1+.12*a(FORM,.5)})`}><Tile char="人" x={0} y={0} size={400} bare hot={glow>.2?[0,1]:[]}/></g>}
    <Giant t={t} body={body} aura={glow} u={u} acts={seq(7).map(i=>t<AT[i]?poses(t,[[0,REST[i]],...(i===0?[[.32,'know'],[.62,'lift'],[1,'throw']] as [number,string][]:[[.5+i*.04,'surprised']] as [number,string][]),[1.6,'happy']]):t<on3[i]?still('jump'):poses(t,[[on3[i],['lift','ready','stride','happy','squat','idle','stomp'][i]],[FORM,['lift','ready','dash','laugh','flex','lift','lift'][i]],[5.4,GO[i]]]))}/>
    {seq(7).map(i=>{const q=joints(body).put[i];return <Pop key={i} x={q.x} y={q.y-q.size*.4} k={k(on3[i],.32)}/>})}<Spark x={612} y={220} t={t} k={glow*1.3} n={10} r={230} color="#fff3a8"/>
    <WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={[612,170]}/>
  </View>
}
/** 大家抱成一顆球：七張臉擠在一起 */
function Ball({R,t}:{R:number;t:number}){
  const id=useId()
  return <><defs><clipPath id={id}><circle r={R}/></clipPath></defs><circle r={R} fill="#ffcf6b" stroke={ink} strokeWidth="12"/><g clipPath={`url(#${id})`}>{seq(7).map(i=>{const q=i*2*PI/6,m=i===6?0:R*.58;return <g key={i} transform={`translate(${m*cos(q)} ${m*sin(q)}) rotate(${i===6?0:q*180/PI+90})`}><image href={`/hero/${WHO[[1,2,4,5,6,3,0][i]]}/${Math.floor(t*4+i)%2?'surprised':'happy'}.png`} x="-62" y="-46" width="124" height="124"/></g>})}</g><circle r={R} fill="none" stroke={ink} strokeWidth="7"/><path d={`M${-R*.6} ${-R*.55}Q${-R*.2} ${-R*.9} ${R*.25} ${-R*.82}`} stroke="#fff" strokeWidth="8" strokeLinecap="round" fill="none" opacity=".8"/></>
}

// ── 站起來 ──
function Up({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),TRY=.35,RISE=1.25,TOP=2.35,STAMP=3.0,rise=e(RISE,1.1),strain=t>TRY&&t<RISE,body:Body={x:612,s:mix(.66,DUEL.s,rise),a:track(t,[[0,40],[RISE,20],[TOP,150],[3.6,150],[4,DUEL.a]]),b:track(t,[[0,-14],[RISE,-10],[TOP,150],[3.6,150],[4,DUEL.b]]),crouch:1-rise+(strain?.06*sin(t*30):0)-.0,lean:strain?3*sin(t*22):0,walk:t>STAMP&&t<STAMP+.6?(t-STAMP)*PI/.3:0}
  return <View q={(strain?`translate(${2*sin(t*50)} 0)`:undefined)??shake(t,STAMP+.15,.7)??shake(t,STAMP+.45,.7)}><World t={t} dark={1} sun={false}/>
    <Rays x={612} y={220} t={t} k={.5+.5*rise} color="#fff3a8" o={.42}/>
    <Mega t={t} act={poses(t,[[0,'surprised'],[.5,'laugh'],[1.7,'surprised'],[3.2,'shy'],[4.4,'roar'],[5.6,'full']])} glow={1} r={t>1.7&&t<4.4?-3+1.4*sin(t*20):0}/>
    {/* 站起來的時候，小鳥和雲都到肩膀旁邊了 */}
    <Puffy x={780-30*sin(t*.7)} y={mix(-60,132,rise)} s={.8} color="#8f86c9"/><Puffy x={470+20*sin(t*.8)} y={mix(-60,86,rise)} s={.62} color="#8f86c9"/>
    <Giant t={t} body={body} acts={seq(7).map(i=>poses(t,[[0,GO[i]],[TRY,['surprised','ready','dash','angry','strain','angry','stomp'][i]],[RISE,['lift','ready','dash','surprised','strain','lift','lift'][i]],[TOP+.1,['happy','ready','dash','laugh','flex','lift','lift'][i]],[4.05,GO[i]]]))}/>
    {t>TOP&&t<4&&<Pic name="prop:bird" x={mix(900,400,k(TOP,1.6))} y={92+10*sin(t*8)} size={58}/>}{strain&&seq(6).map(i=>{const v=(t*1.8+i/6)%1;return <ellipse key={i} cx={612+(i-2.5)*50} cy={210+70*v*v-40*v} rx="7" ry="12" fill="#8bd3ff" stroke="#3a93d0" strokeWidth="3" opacity={1-v}/>})}
    {[.15,.45].map((d,i)=><Puff key={i} x={612+(i?58:-58)} y={G+12} k={k(STAMP+d,.5)} s={.8}/>)}<Spark x={612} y={200} t={t} k={rise*1.2} n={8} r={220} color="#fff3a8"/>
  </View>
}

// ── 推來推去 ──
function Push({t}:Shot){
  const {k,ease:e}=timing(t),HITS=.95,END=5.35,d=track(t,[[HITS,0],[1.9,96],[2.5,108],[3.3,-10],[3.9,-52],[4.7,14],[END,0]]),near=e(.35,.6)*(1-e(END,.5)),win=t>2.5&&t<4.2,push=t>HITS&&t<END,wob=push?1.4*sin(t*34):0,walk=t<.35||t>5.95?0:push?(win?-1:1)*t*13:t*15
  const body:Body={...DUEL,x:mix(DUEL.x,536,near)+d,a:mix(DUEL.a,88,near),b:mix(DUEL.b,96,near),lean:-15*near+(win?-4:5)*(push?1:0)+wob,walk}
  return <View q={shake(t,HITS,.9)??(push?`translate(${1.8*sin(t*41)} ${1.2*cos(t*37)})`:undefined)}><World t={t} dark={1} sun={false}/>
    <Mega t={t} act={poses(t,[[0,'full'],[.35,'roar'],[HITS,'roar'],[2.5,'hit'],[3.5,'shy'],[4.2,'roar'],[END,'full']])} glow={1} x={MX+d+14*near} r={7*near*(win?-1:1)+wob} hop={t>.35&&t<HITS?step(t,18,15):push?step(t,7,14):0}/>
    <Giant t={t} body={body} acts={seq(7).map(i=>poses(t,[[0,GO[i]],[HITS,['push','ready','dash','push','strain','push','push'][i]],[1.7,['surprised','ready','surprised','scared','strain','surprised','surprised'][i]],[2.5,['point','ready','dash','angry','push','angry','stomp'][i]],[4.2,['surprised','ready','surprised','surprised','strain','push','push'][i]],[END+.1,['tired','ready','dash','tired','strain','tired','stomp'][i]],[6,GO[i]]]))}/>
    <Impact x={392} y={210} k={k(HITS,.4)} power={.9}/>
    {push&&<>{seq(5).map(i=>{const v=(t*1.7+i*.2)%1;return <Puff key={i} x={(win?MX+d-90:body.x+110)+(win?-1:1)*60*v+i*8} y={G+12} k={v} s={.55}/>})}{seq(6).map(i=>{const v=(t*1.5+i/6)%1,x=i%2?body.x:MX+d;return <ellipse key={i} cx={x+(i-2.5)*36} cy={104+80*v*v-46*v} rx="7" ry="12" fill="#8bd3ff" stroke="#3a93d0" strokeWidth="3" opacity={1-v}/>})}<g stroke="#4b4a6a" strokeWidth="8" strokeLinecap="round" fill="none" opacity={e(1.2,.5)}><path d={`M${400+d*.4} ${G+18}l-24 14l-30 -8M${430+d*.4} ${G+18}l22 16l34 -8`}/></g></>}
    {push&&[[388,150],[404,250]].map(([x,y],i)=><path key={i} d="M-14 0H14M0 -14V14M-10 -10L10 10M-10 10L10 -10" transform={`translate(${x+d} ${y}) scale(${.8+.5*abs(sin(t*9+i*2))})`} stroke="#fff3a8" strokeWidth="7" strokeLinecap="round"/>)}
  </View>
}

// ── 選「＿他的大肚子」 ──
function Final({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t)
  if(c==='親'){
    // 爸爸嘟起嘴，親在大肚子上，魔王臉紅了，笑到整個地都在搖
    const KISS=2.35,LAUGH=3.45,END=6.5,go=e(1.6,.6)*(1-e(2.95,.55)),ha=t>LAUGH&&t<END,shy=e(KISS+.15,.3)*(1-e(END,.5)),body:Body={...DUEL,x:mix(DUEL.x,452,go),lean:-54*go+(ha?6*sin(t*8.4):0),a:mix(DUEL.a,-30,go),b:mix(DUEL.b,-70,go),walk:t>1.55&&t<3.5&&go<.98?t*15:ha?t*9:0}
    const kiss:Point=[BELLY[0]+74,BELLY[1]-4]
    return <View q={shake(raw,HIT,p*.3)??(ha?`translate(${5*sin(t*31)} ${4*cos(t*27)})`:undefined)}><World t={t} dark={1} sun={false}/>
      <Mega t={t} act={t>LAUGH&&t<END?cycle(t,.62,['laugh','shy','laugh']):poses(t,[[0,'full'],[1.75,'surprised'],[KISS+.12,'shy'],[LAUGH,'laugh'],[END,'shy'],[7.2,'full']])} glow={1} r={ha?9*sin(t*8.4):0} hop={ha?24*abs(sin(t*8.4)):0} squash={ha?.05*sin(t*16.8):0}/>
      {shy>0&&<g opacity={shy*.5}>{[-1,1].map(d=><ellipse key={d} cx={MX+4+d*74} cy={186} rx="30" ry="18" fill="#ff4f7a"/>)}</g>}{t>KISS&&t<7.1&&<Pic name="💋" x={kiss[0]-20+(ha?9*sin(t*8.4):0)} y={kiss[1]+26-(ha?24*abs(sin(t*8.4)):0)} size={92*e(KISS,.15)} r={-14} o={1-e(6.8,.3)}/>}
      <Giant t={t} body={body} acts={seq(7).map(i=>i===3?poses(t,[[0,GO[3]],[.32,'know'],[.62,'blow'],[KISS+.35,'giggle'],[LAUGH+.2,'surprised'],[5,'laugh'],[7.1,GO[3]]]):poses(t,[[0,GO[i]],[1.6,['surprised','ready','dash','','idle','surprised','surprised'][i]||GO[i]],[KISS+.2,['giggle','ready','stride','','laugh','laugh','laugh'][i]||GO[i]],[LAUGH+.1,['surprised','ready','surprised','','surprised','surprised','surprised'][i]||GO[i]],[7.1,GO[i]]]))}/>
      <Heart x={kiss[0]+30} y={kiss[1]-66*k(KISS,.6)} s={1.7*sin(PI*k(KISS,.75))}/><Hearts x={MX+20} y={150} t={t} k={shy*1.2} n={6} w={330}/>{ha&&<><Shards x={MX} y={G+10} k={(t*1.6)%1} n={8} reach={190} color="#4b4a6a" size={14}/>{seq(4).map(i=><path key={i} d={`M${400+i*110} ${G+22}l18 -12l22 14l20 -12`} stroke="#fff" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={.4+.4*sin(t*20+i)}/>)}</>}
      <WordShot c={c} t={raw<HIT?raw:t} hand={[DUEL.x-10,70]} target={[BELLY[0]+60,140]}/>
    </View>
  }
  // 打：手臂轉好幾圈，鐵甲拳頭變好大，砰！太陽從嘴巴飛回天上
  const WIND=1.7,PUNCH=2.65,SPIT=3.05,SKY=3.75,big=1+(1.05+.5*p)*e(HIT,.5)*(1-e(3.3,.5)),lunge=k(PUNCH-.16,.16)*(1-e(3.3,.55)),turn=k(WIND,PUNCH-.16-WIND),win=e(4.05,.4),fly=k(SPIT,SKY-SPIT),[sx,sy]=lerp([MOUTH[0]+70,MOUTH[1]-20],SUN,fly),light=e(SPIT+.25,.8)
  const body:Body={...DUEL,x:t<PUNCH?mix(mix(DUEL.x,636,e(WIND,.4)),484,lunge):mix(484,VX,e(3.3,.55)),a:t<PUNCH-.16?DUEL.a-720*turn**1.4-20*e(HIT,.3):lunge>0&&t<3.3?92:mix(92,152,win),b:mix(mix(DUEL.b,-46,e(WIND,.4)),152,win),lean:mix(8*e(WIND,.4),-14,lunge)*(1-win),fist:big,walk:t>4.4?t*9:0}
  return <View q={shake(raw,HIT,p*.4)??shake(t,PUNCH,1.5+p)??shake(t,SKY,.4)}><World t={t} dark={1-light} sun={false}/>
    {light>0&&<Rays x={SUN[0]} y={SUN[1]} t={t} k={light} color="#fff3a8" o={.55} R={900}/>}
    <Mega t={t} act={poses(t,[[0,'full'],[1.75,'surprised'],[2.3,'shy'],[PUNCH,'hit'],[4.3,'fallapart']])} glow={1-e(SPIT-.08,.15)} x={MX-26*e(PUNCH,.12)*(1-e(4.2,.4))} r={-10*e(PUNCH,.1)*(1-e(4.1,.3))} hop={24*a(PUNCH,.4)} squash={.16*a(4.3,.35)}/>
    <Giant t={t} body={body} acts={seq(7).map(i=>poses(t,[[0,GO[i]],...(i===3?[[.32,'know'],[.62,'angry']] as [number,string][]:[]),[WIND,['point','shell','dash','angry','strain','angry','stomp'][i]],[PUNCH-.16,['lift','shell','dash','roar','push','blast','push'][i]==='roar'?'angry':['lift','shell','dash','angry','push','angry','push'][i]],[3.35,['surprised','ready','surprised','surprised','surprised','surprised','surprised'][i]],[4.1,['happy','lift','happy','laugh','flex','lift','lift'][i]]]))}/>
    {t>=SPIT-.08&&<g>{fly<1&&seq(5).map(i=>{const v=Math.max(0,fly-i*.07),[x,y]=lerp([MOUTH[0]+70,MOUTH[1]-20],SUN,v);return <circle key={i} cx={x} cy={y-70*sin(PI*v)} r={34-i*5} fill="#ffe27a" opacity={.5-i*.09}/>})}<Pic name={t<4?'prop:sun-shock':'prop:sun-happy'} x={sx} y={sy-70*sin(PI*fly)} size={mix(80,128,fly)*(1+.3*a(SKY,.4))} r={fly<1?720*fly:5*sin(t*2)}/></g>}
    <Impact x={BELLY[0]+96} y={BELLY[1]+6} k={k(PUNCH,.45)} power={1.5}/><Pop x={MOUTH[0]+70} y={MOUTH[1]-20} k={k(SPIT,.35)}/><Shards x={BELLY[0]+80} y={BELLY[1]} k={k(PUNCH,.8)} n={16} reach={260} color="#ffd23c"/>
    {t>WIND&&t<PUNCH-.16&&<g fill="none" stroke="#fff3a8" strokeLinecap="round" opacity=".7">{seq(2).map(i=><path key={i} d={`M${body.x-50+100*cos(t*20+i*3)} ${190+100*sin(t*20+i*3)}A100 100 0 0 0 ${body.x-50+100*cos(t*20+i*3-1.6)} ${190+100*sin(t*20+i*3-1.6)}`} strokeWidth="12"/>)}</g>}
    <Dizzy x={MX} y={44} t={t} k={t>4.5?1.1:0}/><Confetti t={t} k={e(4.2,.4)}/>
    <WordShot c={c} t={raw<HIT?raw:t} hand={[DUEL.x-20,80]} target={[body.x-120,150]}/>
  </View>
}

// ── 天亮了 ──
const LX=[84,192,300], LS=[180,204,190]
type TrioProps={t:number;acts:Act[];x?:number[];y?:number[];hop?:number[];r?:number[];right?:boolean[];size?:number[];squash?:number[];flip?:(number|undefined)[];skip?:number[];o?:number}
function Trio({t,acts,x=LX,y,hop,r,right,size=LS,squash,flip,skip=[]}:TrioProps){return <>{[1,0,2].map(i=>!skip.includes(i)&&<C key={i} who={KW[i]} act={acts[i]} x={x[i]} y={y?.[i]??GY} size={size[i]} t={t} hop={hop?.[i]} r={r?.[i]} right={right?.[i]??true} squash={squash?.[i]} flip={flip?.[i]}/>)}</>}
function Light({t}:Shot){
  const {k,ease:e,arc:a}=timing(t),CRACK=[.45,.85,1.2],POOF=1.5,LAND=[2.15,2.3,2.45],LEAN=2.9,BOO=3.65,OFF=4.35,fly=(i:number)=>k(POOF,LAND[i]-POOF),lean=e(LEAN,.45)*(1-e(BOO+.35,.35)),back=seq(7).map(i=>1-k(OFF+[0,.16,.2,.3,.62,.46,.66][i],.42)),body:Body={...DUEL,x:mix(VX,486,lean),a:mix(152,100,lean),b:mix(152,60,lean),lean:-30*lean,walk:t<1.4?t*9:0}
  return <View q={shake(t,POOF,.8)??shake(t,BOO,.5)}><World t={t}/><Rays x={SUN[0]} y={SUN[1]} t={t} k={1-e(1.2,1)} color="#fff3a8" o={.5} R={900}/>
    {t<POOF?<Mega t={t} act={still('fallapart')} r={5*sin(t*22)*k(.3,.8)} squash={CRACK.reduce((m,b)=>m+.1*a(b,.22),0)}/>:<Trio t={t} acts={seq(3).map(i=>poses(t,[[POOF,'surprised'],[LAND[i],'dizzy'],[2.65,i===0?'tiny':'surprised'],[LEAN+.25,'scared'],[BOO,i===0?'tinyCry':'cry'],[4.5,'scared'],[5.5,i===0?'tiny':'surprised']]))} x={LX.map((x,i)=>mix(MX,x,fly(i))+(t>LEAN+.2&&t<5.4?[34,0,-34][i]*e(LEAN+.2,.25)*(1-e(5.1,.3))+2*sin(t*40+i):0))} hop={LX.map((_,i)=>210*sin(PI*fly(i))+50*a(BOO,.35)+24*a(LAND[i],.3))} flip={LX.map((_,i)=>fly(i)<1?-540*fly(i):undefined)} squash={LAND.map(b=>.22*a(b,.28))}/>}
    {t<POOF&&CRACK.map((b,i)=>t>b&&<path key={i} d={`M${MX-70+i*66} ${120+i*40}l18 26l-20 20l22 26l-14 22`} stroke="#fff3a8" strokeWidth="9" strokeLinejoin="round" strokeLinecap="round" fill="none"/>)}
    {t<OFF+1.1?<Giant t={t} body={body} u={back} aura={1-e(OFF-.1,.3)} acts={seq(7).map(i=>back[i]<=0?poses(t,[[OFF,'happy'],[5.6,'laugh']]):back[i]<1?still('jump'):poses(t,[[0,['happy','lift','happy','laugh','flex','lift','lift'][i]],[POOF,['surprised','ready','surprised','surprised','surprised','surprised','surprised'][i]],[LEAN,['point','ready','stride','smug','flex','laugh','laugh'][i]],[BOO,['lift','ready','dash','happy','flex','laugh','lift'][i]]]))}/>:<Team t={t} acts={all(7,t,[[0,'happy'],[5.6,'laugh']],.03)}/>}
    <Puff x={MX} y={250} k={k(POOF-.05,.7)} s={2.2}/><Shards x={MX} y={230} k={k(POOF,.8)} n={14} reach={260} color="#ffd23c"/>{LAND.map((b,i)=><Puff key={i} x={LX[i]} y={G+12} k={k(b,.45)} s={.5}/>)}
    {t>BOO&&t<BOO+.6&&<g transform={`translate(388 120) scale(${1+.2*sin(t*30)})`} stroke="#ff6a4a" strokeWidth="10" strokeLinecap="round">{[-28,0,28].map((d,i)=><path key={i} d="M0 0H-44" transform={`rotate(${d}) translate(-10 0)`}/>)}</g>}
  </View>
}
function Sorry({t}:Shot){
  // 三個排排站，一起鞠躬；鐵甲的門打開，小蟲也出來鞠躬。楊捷睿跑過去抱抱
  const {k,ease:e,arc:a}=timing(t),BOW=[.95,1.2,1.45],UPP=2.5,AGAIN=2.8,GOY=3.7,HUG=4.25,bow=(i:number)=>(e(BOW[i],.2)*(1-e(UPP,.2))+e(AGAIN+i*.04,.18)*(1-e(3.5+i*.05,.2))),run=e(GOY,HUG-GOY),worm=e(2.55,.25)
  return <View q={undefined} z={track(t,[[.3,1],[1,1.2],[3.4,1.2],[4,1.08]])} x={track(t,[[.3,400],[1,330],[3.4,330],[4,370]])} y={track(t,[[.3,225],[1,262],[4,250]])}><World t={t}/>
    <Team t={t} skip={t>GOY?[0]:[]} acts={seq(7).map(i=>poses(t,[[0,'laugh'],[.4+i*.04,i%2?'angry':'smug'],[1.5+i*.05,'surprised'],[2.9+i*.05,'giggle'],[4+i*.05,'happy'],[5.2+i*.05,'laugh']]))} hop={TX.map((_,i)=>t>4.3?18*abs(sin(t*7+i)):0)}/>
    <Trio t={t} acts={seq(3).map(i=>poses(t,[[0,i===0?'tiny':'surprised'],[.35,'scared'],[BOW[i],'bow'],[UPP,i===1?'doorOpen':'cry'],[AGAIN+i*.04,i===1?'doorOpen':'bow'],[3.5+i*.05,i===1?'doorOpen':'cry'],[HUG,i===2?'hug':'happy'],[5.3,i===0?'hug':'happy']]))} r={LX.map((_,i)=>13*bow(i))} squash={LX.map((_,i)=>.12*bow(i))} hop={LX.map((_,i)=>t>HUG?20*abs(sin(t*7+i)):0)}/>
    {worm>0&&t<5.1&&<Pic name={bow(1)>.3?'prop:kingworm-cry':'prop:kingworm'} x={LX[1]+76+6*sin(t*6)} y={GY-60+6*bow(1)-10*abs(sin(t*6))} size={96*worm*(1-e(4.9,.2))} r={26*bow(1)} flip/>}
    {t>GOY&&<C who="yang" act={poses(t,[[GOY,'dash'],[HUG,'hug'],[5.3,'happy'],[5.75,'hug']])} x={mix(TX[0],LX[2]+76,run)} y={G+16} size={TS[0]*1.12} t={t} hop={run<1?step(t,16,15):16*abs(sin(t*7))}/>}
    {BOW.map((b,i)=><Pop key={i} x={LX[i]+40} y={GY-LS[i]*.86} k={k(b,.3)}/>)}<Hearts x={330} y={210} t={t} k={e(HUG,.3)*1.1} n={6} w={300}/><Stink x={LX[2]} y={GY-150} t={t} k={e(1.45,.3)*(1-e(3,.4))} n={3} w={110} h={80} s={.7}/>
    {t>.35&&t<HUG&&seq(4).map(i=>{const v=(t*1.4+i/4)%1;return <ellipse key={i} cx={LX[i%3]+(i%2?34:-34)} cy={GY-150+60*v*v-30*v} rx="6" ry="10" fill="#8bd3ff" stroke="#3a93d0" strokeWidth="3" opacity={1-v}/>})}
  </View>
}

// ── 夜市 ──
const CART:Point=[196,G-6], CS=344
/** 一條燈籠：k 是掛起來多少 */
const Lamps=({t,k}:{t:number;k:number})=>k<=0?null:<g transform={`translate(0 ${-130*(1-k)})`}><path d="M-20 14Q200 74 400 36T820 16" stroke="#5b3a2a" strokeWidth="5" fill="none"/>{seq(7).map(i=>{const x=44+i*120,y=[44,56,54,42,34,30,26][i]+18;return <g key={i}><circle cx={x} cy={y+22} r={48+4*sin(t*4+i)} fill="#ffcf6b" opacity=".28"/><Pic name="🏮" x={x} y={y+24} size={70} r={6*sin(t*2+i)}/></g>})}</g>
const Cart=({x=CART[0],t,moving=false}:{x?:number;t:number;moving?:boolean})=><><ellipse cx={x} cy={G+10} rx="140" ry="12" fill="#1d183844"/><Pic name="prop:food-cart" x={x} y={CART[1]-.453*CS+14-(moving?step(t,5,18):0)} size={CS} r={moving?1.4*sin(t*18):0}/></>
function Hungry({t}:Shot){
  // 肚子一個接一個叫；天黑了；三個魔王想到好主意，推了一台餐車來
  const {k,ease:e,arc:a}=timing(t),GR=[.5,.72,.94,1.16,1.38,1.6,1.82],BIG=2.35,IDEA=3.15,RUN=3.5,COME=4.15,PARK=5.1,dusk=e(1.6,2),gone=k(RUN,.45),come=e(COME,PARK-COME),cx=mix(-240,CART[0],come),with3=t>=COME
  const growl=(i:number)=>a(GR[i],.42)+a(BIG,.7)
  return <View q={shake(t,BIG,.7)} z={track(t,[[.15,1],[.6,1.5],[2.7,1.5],[3.1,1]])} x={track(t,[[.15,400],[.6,612],[2.7,612],[3.1,400]])} y={track(t,[[.15,225],[.6,308],[2.7,308],[3.1,225]])}><World t={t} dusk={dusk} sun={dusk<.5}/><Lamps t={t} k={e(PARK-.1,.45)}/>
    {with3&&<Cart x={cx} t={t} moving={come<1}/>}
    {t<COME&&<Trio t={t} acts={seq(3).map(i=>poses(t,[[0,'happy'],[BIG,'surprised'],[IDEA-.35,'ponder'],[IDEA+i*.05,'know'],[RUN,'dash']]))} x={LX.map((x,i)=>x-(420+i*30)*gone)} right={LX.map(()=>t<RUN)} hop={LX.map((_,i)=>gone>0?step(t+i*.1,18,14):30*a(IDEA+i*.05,.28))}/>}
    {with3&&<Trio t={t} acts={seq(3).map(i=>come<1?cycle(t+i*.1,.4,['walk','push']):poses(t,[[PARK,'happy'],[5.5+i*.04,'idle']]))} x={LX.map(x=>x+cx-CART[0])} hop={LX.map((_,i)=>come<1?step(t+i*.1,12,14):24*a(PARK,.3))}/>}
    <Team t={t} acts={seq(7).map(i=>poses(t,[[0,'laugh'],[GR[i],'surprised'],[GR[i]+.4,'hungry'],[BIG,'hold'],[3+i*.05,'hungry'],[COME+.2+i*.04,'surprised'],[PARK+i*.04,'drool']]))} squash={TX.map((_,i)=>.09*growl(i))} hop={TX.map((_,i)=>22*a(PARK+i*.03,.3))} r={TX.map((_,i)=>4*sin(t*46+i)*growl(i))}/>
    {/* 咕嚕咕嚕 */}{TX.map((x,i)=>{const g=Math.min(1,growl(i));return g>0&&<g key={i} transform={`translate(${x-TS[i]*.02} ${TY[i]-TS[i]*.3})`} stroke="#ff7a3c" strokeWidth="7" strokeLinecap="round" fill="none" opacity={g}>{[-1,1].map(d=><path key={d} d={`M${d*TS[i]*.3} -18q${d*12} 9 0 18t0 18`}/>)}</g>})}
    {t>2.5&&t<COME+.2&&['🍔','🍉','🍖'].map((m,i)=><g key={i} opacity={e(2.95+i*.12,.25)*(1-e(COME,.2))}><circle cx={530+i*100} cy={92+8*sin(t*3+i)} r="42" fill="#fff" stroke={ink} strokeWidth="5"/><circle cx={526+i*100} cy={148+6*sin(t*3+i)} r="9" fill="#fff" stroke={ink} strokeWidth="4"/><Pic name={m} x={530+i*100} y={92+8*sin(t*3+i)} size={54}/></g>)}
    {t>IDEA&&t<RUN&&LX.map((x,i)=><Pic key={i} name="💡" x={x} y={GY-LS[i]*.98-16} size={56*e(IDEA+i*.05,.12)}/>)}{come>0&&come<1&&seq(3).map(i=><Puff key={i} x={cx-130-i*30} y={G+10} k={(t*2+i*.33)%1} s={.5}/>)}
  </View>
}
/** 大餅：還沒咬的時候，用左半邊跟它的鏡子拼成完整的一張 */
function Cake({size,bitten}:{size:number;bitten:boolean}){
  const id=useId(),img=<image href="/props/big-pancake.png" x={-size/2} y={-size/2} width={size} height={size}/>
  return bitten?img:<><defs><clipPath id={id}><rect x={-size/2} y={-size/2} width={size*.505} height={size}/></clipPath></defs><g transform="scale(-1 1)"><g clipPath={`url(#${id})`}>{img}</g></g><g clipPath={`url(#${id})`}>{img}</g></>
}
/** 這本最後：魔王煮東西給大家吃 */
function Last({t:raw,c,power:p=.5}:Shot){
  const t=stop(raw,HIT,.08+.08*p),{k,ease:e,arc:a}=timing(t),chef=c==='豆'?2:c==='餅'?0:1,hand:Point=[LX[chef]+26,GY-LS[chef]*.86],cook=(late=99):[number,string][]=>[[0,'idle'],[.32,'know'],[.62,'lift'],[1,'throw'],[1.45,chef===1?'dance':'cook'],[late,'happy']]
  const base=<><World t={t} dusk={1} sun={false}/><Lamps t={t} k={1}/><Cart t={t}/></>,shot=(target:Point)=><WordShot c={c} t={raw<HIT?raw:t} hand={hand} target={target}/>
  if(c==='豆'){
    const DISH:Point=[408,G-24],SMELL=1.9,TRY=3.05,BITE=3.7,YUM=4.35,ALL=4.95,rush=e(ALL,.45),near=e(TRY,.5),ds=(210+40*p)*e(HIT,.25)
    const to=[352,476,548,524,600,676,744]
    return <View q={shake(raw,HIT,p*.4)}>{base}{t>YUM&&<Rays x={DISH[0]+90} y={G-90} t={t} k={e(YUM,.3)*(1-e(7,.6))} R={420} color="#fff3a8" o={.4}/>}
      <Trio t={t} acts={[poses(t,[[0,'idle'],[SMELL+.2,'stinky'],[YUM+.2,'surprised'],[ALL,'eat']]),poses(t,[[0,'idle'],[SMELL+.3,'scared'],[YUM+.2,'surprised'],[ALL,'happy']]),poses(t,cook(ALL))]} hop={LX.map((_,i)=>t>ALL?20*abs(sin(t*7+i)):i===2&&t>1.4?6*abs(sin(t*9)):0)}/>
      <Team t={t} skip={[0]} acts={seq(7).map(i=>poses(t,[[0,'drool'],[SMELL+i*.05,'stinky'],[2.75+i*.04,i===3?'dizzy':'sour'],[BITE+.1+i*.04,'surprised'],[ALL+i*.03,'dash'],[ALL+.5,'eat'],[6.4+i*.05,i%2?'happy':'eat'],[7.1+i*.05,'eat']]))} x={TX.map((x,i)=>mix(x,to[i],rush))} hop={TX.map((_,i)=>rush>0&&rush<1?step(t+i*.1,16,15):t>ALL+.5?10*abs(sin(t*8+i)):0)}/>
      {t>=HIT&&<><Pic name="prop:stinky-tofu" x={DISH[0]} y={DISH[1]-ds*.34} size={ds} w={1+.02*sin(t*9)}/><Stink x={DISH[0]} y={DISH[1]-ds*.55} t={t} k={e(SMELL-.2,.4)*(1-.6*e(YUM,.5))} n={6} w={250} h={130}/></>}
      {t>SMELL&&t<BITE&&<Fog from={[DISH[0]+60,G-120]} to={[840,G-150]} k={e(SMELL,.7)} t={t} w={58} o={.72*(1-e(BITE-.4,.4))} colors={['#c9d64a','#a9b92f','#e3eb86']}/>}
      <C who="yang" act={poses(t,[[0,'drool'],[SMELL,'stinky'],[TRY,'sour'],[BITE,'eat'],[BITE+.4,'surprised'],[YUM,'drool'],[ALL,'eat'],[6.2,'happy'],[7,'eat']])} x={mix(TX[0],DISH[0]+90,near)} y={G+22} size={mix(TS[0],172,near)} t={t} hop={near>0&&near<1?step(t,10,14):40*a(YUM,.3)+(t>ALL?14*abs(sin(t*8)):0)}/>
      <Hearts x={520} y={200} t={t} k={e(YUM,.3)*1.1} n={7} w={420}/><Puff x={DISH[0]} y={DISH[1]-60} k={k(HIT-.03,.5)} s={1.2} color="#e3eb86" edge="#a9b92f"/>{shot([DISH[0]+20,150])}
    </View>
  }
  if(c==='餅'){
    const LANDS=3.25,SNEAK=3.75,CHOMP=4.35,EATS=5.35,u=k(HIT,LANDS-HIT),size=mix(90,300+30*p,e(HIT,1.5)),at:Point=t<LANDS?[mix(210,452,u),mix(210,G-150,u)-230*sin(PI*u)*.72]:[452,G-150],bitten=t>=CHOMP,mx=mix(LX[0],344,e(SNEAK,.4)),to=[508,582,664,560,628,700,762]
    return <View q={shake(raw,HIT,p*.4)??shake(t,LANDS,.6)??shake(t,CHOMP,.6)}>{base}
      <Trio t={t} skip={[0]} acts={[still('idle'),poses(t,[[0,'idle'],[1.7,'surprised'],[CHOMP,'laugh'],[EATS,'happy']]),poses(t,[[0,'idle'],[1.75,'surprised'],[CHOMP+.05,'laugh'],[EATS+.1,'happy']])]} hop={LX.map((_,i)=>t>EATS?20*abs(sin(t*7+i)):0)}/>
      {t>=HIT&&<g transform={`translate(${at[0]} ${at[1]}) rotate(${t<LANDS?t*420:bitten?180:0}) scale(${1+.1*a(LANDS,.3)} ${1-.14*a(LANDS,.3)})`}><Cake size={size} bitten={bitten}/></g>}
      <Team t={t} acts={seq(7).map(i=>poses(t,[[0,'drool'],[1.6+i*.03,'surprised'],[LANDS+i*.04,'drool'],[CHOMP+.05+i*.03,'surprised'],[4.75+i*.05,'laugh'],[EATS+i*.04,'eat'],[6.5+i*.05,i%2?'happy':'eat'],[7.2+i*.05,'eat']]))} x={TX.map((x,i)=>mix(x,to[i],e(2.7,.5)))} hop={TX.map((_,i)=>30*a(LANDS+i*.02,.3)+(t>EATS?10*abs(sin(t*8+i)):0))}/>
      <C who="mawking" act={poses(t,[...cook().slice(0,5),[LANDS+.1,'drool'],[SNEAK,'sneak'],[CHOMP-.18,'gape'],[CHOMP,'eat'],[5.2,'happy'],[6.1,'eat'],[7,'happy']])} x={mx} y={GY+6} size={mix(LS[0],236,e(SNEAK,.4))} t={t} right hop={t>SNEAK&&t<CHOMP-.2?step(t,8,13):t>5.2?14*abs(sin(t*7)):0}/>
      <Pop x={330} y={G-150} k={k(CHOMP,.4)}/>{bitten&&seq(7).map(i=>{const v=k(CHOMP,.9);return <circle key={i} cx={332+(i-3)*34*v} cy={G-150-70*sin(PI*v)+90*v*v} r={6-i%3} fill="#e8a53c" stroke="#8a5a2c" strokeWidth="3" opacity={1-v}/>})}<Hearts x={600} y={190} t={t} k={e(EATS+.1,.3)*1.1} n={6} w={340}/><Spark x={at[0]} y={at[1]} t={t} k={t>LANDS?1.1:0} n={7} r={180} color="#fff3a8"/><Puff x={214} y={220} k={k(HIT-.03,.4)} s={.8}/>{shot([300,130])}
    </View>
  }
  // 冰：鐵甲一直轉，雪越堆越高，把大家都頂上去，變成一座大雪山
  const RISE=2.0,TOP=3.7,SLIDE=4.7,rise=e(RISE,TOP-RISE),peak=mix(560,96,rise),slope=(x:number)=>G+30-(G+30-peak)*Math.max(0,1-abs(x-540)/330)**.85,ox=[540,452,626,396,686,474,612],stand=(i:number)=>mix(TX[i],ox[i],rise),yy=(i:number)=>mix(TY[i],Math.min(TY[i],slope(ox[i])+18),rise),sl=(i:number)=>i===0&&t>SLIDE?k(SLIDE,.75):0,yx=mix(540,322,sl(0)),berry=[[440,298,-14],[548,268,0],[652,306,12],[500,372,-8],[608,384,10]]
  return <View q={shake(raw,HIT,p*.4)??(t>RISE&&t<TOP?`translate(${2.4*sin(t*41)} ${1.8*cos(t*37)})`:undefined)??shake(t,TOP,.5)}>{base}
    <Trio t={t} acts={[poses(t,[[0,'idle'],[1.7,'surprised'],[TOP,'lick'],[5.6,'cold'],[6.6,'lick']]),t>1.45&&t<TOP+.4?cycle(t,.4,['dance','jump','happy']):poses(t,[...cook().slice(0,5),[TOP+.4,'happy']]),poses(t,[[0,'idle'],[1.75,'surprised'],[TOP+.1,'cold'],[5.2,'happy']])]} r={[0,t>1.5&&t<TOP?14*sin(t*17):0,0]} hop={[0,t>1.5&&t<TOP?26*abs(sin(t*9)):t>TOP?18*abs(sin(t*7)):0,0]}/>
    {t>1.55&&t<TOP&&<g>{seq(12).map(i=>{const v=(t*2+i/12)%1;return <circle key={i} cx={mix(LX[1]+40,540,v)} cy={mix(GY-150,G-60,v)-190*sin(PI*v)} r={8+i%4*4} fill="#fff" stroke="#bfe3f7" strokeWidth="3"/>})}</g>}
    {/* 雪山 */}{rise>0&&<g strokeLinejoin="round"><path d={`M196 ${G+60}Q300 ${mix(G+50,G-24,rise)} 392 ${mix(G+50,250,rise)}Q450 ${mix(G+46,150,rise)} 494 ${peak+30}Q540 ${peak-22} 588 ${peak+34}Q640 ${mix(G+46,170,rise)} 700 ${mix(G+50,264,rise)}Q790 ${mix(G+50,G-20,rise)} 890 ${G+60}Z`} fill="#fff" stroke="#7fb6de" strokeWidth="8"/><path d={`M546 ${peak+20}Q600 ${mix(G+46,150,rise)} 700 ${mix(G+50,264,rise)}Q790 ${mix(G+50,G-20,rise)} 890 ${G+60}H600Q650 ${mix(G+50,300,rise)} 546 ${peak+20}Z`} fill="#d3ecfb"/><path d={`M420 ${mix(G+50,268,rise)}q18 30 -6 62t10 70M500 ${mix(G+50,250,rise)}q20 40 -4 84M640 ${mix(G+50,286,rise)}q24 34 4 80`} stroke="#b4dcf3" strokeWidth="10" strokeLinecap="round" fill="none"/><path d={`M470 ${mix(G+50,170,rise)}Q540 ${peak+16} 610 ${mix(G+50,176,rise)}q-14 50 -30 18q-14 64 -34 14q-18 72 -34 8q-24 40 -42 -46Z`} fill="#ff4f6a" stroke="#c22647" strokeWidth="6" opacity={e(TOP-.2,.4)}/><path d={`M330 ${mix(G+50,330,rise)}q30 -34 52 -30M690 ${mix(G+50,318,rise)}q26 20 44 40`} stroke="#cfe8f7" strokeWidth="9" strokeLinecap="round" fill="none"/></g>}
    {berry.map(([x,y,q],i)=>{const v=k(TOP-.1+i*.12,.4);return v>0&&<Pic key={i} name="🍓" x={x} y={mix(-80,y,v*v)-bounce(t-TOP-.3-i*.12,26)} size={86} r={q+4*sin(t*3+i)}/>})}
    <Team t={t} skip={t>SLIDE?[0]:[]} acts={seq(7).map(i=>poses(t,[[0,'drool'],[1.65+i*.03,'surprised'],[TOP+i*.04,'cold'],[4.3+i*.05,'eat'],[5.4+i*.05,i%2?'happy':'cold'],[6.3+i*.05,i%2?'eat':'happy']]))} x={TX.map((_,i)=>stand(i))} y={TX.map((_,i)=>yy(i))} size={TS.map((s,i)=>mix(s,s*.86,rise)*(i===0?1.1:1))} hop={TX.map((_,i)=>30*a(TOP+i*.02,.3))} shadow={false}/>
    {t>SLIDE&&<><C who="yang" act={poses(t,[[SLIDE,'happy'],[SLIDE+.75,'dizzy'],[6.1,'eat'],[7,'happy']])} x={yx} y={mix(slope(540)+18,G+22,sl(0)**1.2)} size={TS[0]*1.1} t={t} r={sl(0)<1?-24:0} hop={sl(0)>=1?16*a(SLIDE+.75,.3):0} shadow={sl(0)>=1}/>{sl(0)<1&&seq(4).map(i=><circle key={i} cx={yx+44+i*26} cy={mix(slope(540)+18,G+22,sl(0)**1.2)-14-i*18} r={14-i*2} fill="#fff" stroke="#bfe3f7" strokeWidth="3"/>)}<Puff x={322} y={G+16} k={k(SLIDE+.72,.5)} s={.9} color="#fff" edge="#bfe3f7"/></>}
    {t>TOP&&<Pic name="prop:kingworm-cook" x={540} y={mix(peak+60,peak-22,e(5.55,.3))} size={110*e(5.55,.25)} r={8*sin(t*6)}/>}{seq(20).map(i=>{const v=(t*.32+i*.29)%1;return t>1.6&&<path key={i} d="M-8 0H8M0 -8V8M-6 -6L6 6M-6 6L6 -6" transform={`translate(${(i*137)%860-30+20*sin(t+i)} ${-20+500*v}) rotate(${t*60+i*40})`} stroke="#fff" strokeWidth="3.5" strokeLinecap="round" opacity=".9"/>})}
    <Hearts x={560} y={210} t={t} k={e(5.3,.4)} n={5} w={380}/>{shot([540,190])}
  </View>
}

export const reels:Reel[]=[kingReel('superking','超大魔王',{fall:Fall,merge:Merge,sun:Eat,fight:Fight,small:Tiny,join:Join,stand:Up,push:Push,final:Final,light:Light,sorry:Sorry,hungry:Hungry,last:Last},cheer)]
