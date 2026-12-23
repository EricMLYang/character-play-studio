import {useId} from 'react'
import {Art,At,Pop,seq,sin,cos,PI,abs,timing,ink,type Shot,type Reel,type Point} from './ReelKit'
import {rumble,clink} from '../../lib/sfx'

const mix=(a:number,b:number,u:number)=>a+(b-a)*u
const hill=(u:number)=>4*u*(1-u)
const skySpot:Record<string,Point>={蛙:[213,334],兔:[170,330],星:[429,98],球:[251,95],米:[363,226],傘:[372,253],花:[258,376],雲:[260,380],頭:[603,180]}
const partySpot:Record<string,Point>={糖:[471,218],花:[452,245],冰:[469,207],火:[450,206],大:[456,210],小:[452,210],嘴:[220,296],腳:[229,385],頭:[193,186]}
// 頭說的是「左邊豆」
const pieces={頭:[[0,1,2,3,4,5,6]]}
function Yard({t,party=false}:{t:number;party?:boolean}){
  const id=useId()
  return <>
    <defs><linearGradient id={id} x2="0" y2="1">
      <stop stopColor={party?'#322468':'#2268c8'}/><stop offset=".67" stopColor={party?'#bd72a0':'#81defa'}/><stop offset="1" stopColor="#fff3ae"/>
    </linearGradient></defs>
    <rect width="800" height="450" fill={`url(#${id})`}/>
    {seq(28).map(i=><At key={i} x={i*129%800} y={18+i*67%244} s={.5+.32*sin(i+3*t)}>
      <path fill="#fffcde" d="M0 -10L2 -2L9 0L2 2L0 10L-2 2L-9 0L-2 -2Z"/>
    </At>)}
    {party?<g>
      <path d="M-10 14Q400 128 810 14" stroke="#3d265f" strokeWidth="5" fill="none"/>
      {seq(13).map(i=><At key={i} x={40+i*60} y={71-45*((i-6)/6)**2} r={12-2*i+4*sin(t*3+i)}>
        <path d="M-23 0H23L0 45Z" fill={['#ff647b','#ffd152','#6ce4e0'][i%3]} stroke="#fff6d5" strokeWidth="3"/>
        <circle cy="13" r="5" fill="white"/>
      </At>)}
    </g>:seq(4).map(i=><At key={i} x={i*247+25+20*sin(i+t*.5)} y={112+(i*73)%123} s={i%2?.85:.6}>
      <path d="M-96 0Q-97 -54 -48 -44Q-2 -125 48 -46Q94 -53 100 0Z" fill="#ffffff96"/>
    </At>)}
    {[0,1].map(i=><At key={i} x={0} y={i*40}>
      <path d="M-10 310Q100 180 290 290T600 280T810 245V460H-10Z" fill={(party?['#624379','#403568']:['#3997ac','#208793'])[i]}/>
    </At>)}
    <path d="M0 359Q370 301 800 350V450H0Z" fill={party?'#ffcc97':'#9add74'}/>
    <path d="M0 403Q350 351 800 390V450H0Z" fill={party?'#f5ab77':'#70c877'}/>
    {seq(20).map(i=><ellipse key={i} cx={i*127%800} cy={420+11*sin(i*37)} rx="9" ry="3" fill="#fffbcc" opacity=".65"/>)}
  </>
}
function Glow({x,y,r,t}:{x:number;y:number;r:number;t:number}){
  return <At x={x} y={y} s={r/30}>
    <circle r="43" fill="#ffe54e55"/><circle r="27" fill="#fff8a4" stroke="#ffab14" strokeWidth="5"/>
    <circle r="18" fill="white"/>
    {seq(6).map(i=><At key={i} x={0} y={0} r={60*i+t*125}>
      <path d={`M0 -31L-5 -42L3 -44L0 ${-56-8*sin(i+t*12)}`} stroke="#fff681" strokeWidth="5" fill="none"/>
    </At>)}
  </At>
}
// 放手前把雷光扣在皮筋上，之後沿拋物線飛行。拖尾也取同一條路徑的舊位置。
function King({t,pulse,hits,pose='idle',x=635,y=282,to,fire=2.2,high=false,charge=0,power=1}:Pick<Shot,'t'|'pulse'|'hits'>&{
  pose?:string;x?:number;y?:number;to?:Point;fire?:number;high?:boolean;charge?:number;power?:number
}){
  const {k,arc,ease}=timing(t)
  const u=k(fire,.7),draw=to&&t<fire
  const pullPose=high?'aim':power>1?'power':power<1?'gentle':'draw'
  const state=draw?pullPose:to&&t<fire+1?(high?'release':'fire'):pose
  const recoil=to?arc(fire,.29)*power:0
  const hop=pulse*24
  const sx=x+recoil*16,sy=y-hop+sin(t*4)*2
  const ax=x-(high?82:99),ay=y-(high?83:power===1?46:25)-hop
  const path=(q:number):Point=>[mix(ax,to![0],q),mix(ay,to![1],q)-hill(q)*34]
  const r=draw?power*(9+12*ease(0,1.9)):charge
  return <>
    <ellipse cx={x} cy="394" rx="107" ry="13" fill="#31163644"/>
    <Art name={'boltking/'+state} x={sx} y={sy} size={268} r={6*recoil}/>
    {r>0&&<Glow x={ax} y={ay} r={r} t={t}/>}
    {to&&u>0&&u<1&&seq(9).reverse().map(i=>{
      const [px,py]=path(Math.max(0,u-i*.032))
      return i?<circle key={i} cx={px} cy={py} r={(18-i*2)*power} fill={i%2?'#ffcd32':'#fff9b9'}/>:<Glow key={i} x={px} y={py} t={t} r={19*power}/>
    })}
    {to&&<Pop x={to[0]} y={to[1]} k={k(fire+.68,.46)}/>}
    {pulse>0&&<At x={sx} y={sy-12} s={pulse*(hits%3===0?1.25:.8)}>
      {seq(hits%3===0?9:3).map(i=><At key={i} x={0} y={0} r={i*40-45+t*33}><Art name="⚡" x={0} y={-117} size={48}/></At>)}
    </At>}
  </>
}
function Balloon({x,y,t}:{x:number;y:number;t:number}){
  return <At x={x} y={y} r={5*sin(t*3)}>
    <path d="M0 46Q-16 68 7 96" stroke={ink} strokeWidth="4" fill="none"/>
    <path d="M0 48C-83 5 -51 -58 0 -58C56 -58 78 5 0 48L8 59H-8Z" fill="#da2549" stroke="#762248" strokeWidth="5"/>
    <ellipse cx="-5" cy="-12" rx="39" ry="40" fill="#ff4953"/>
    <path d="M-33 -10Q-31 -34 -14 -37" stroke="#fff1d0" strokeWidth="10" strokeLinecap="round" fill="none"/>
  </At>
}
function Star({x,y,s=1,r=0}:{x:number;y:number;s?:number;r?:number}){
  return <At x={x} y={y} s={s} r={r}>
    <path d="M0 -44L14 -15L45 -12L22 10L27 42L0 26L-28 42L-22 10L-45 -12L-14 -15Z" fill="#ff4948" stroke="#ffe681" strokeWidth="6" strokeLinejoin="round"/>
    <path d="M-8 -11L0 -26" stroke="white" strokeWidth="5" strokeLinecap="round"/>
  </At>
}
export function SkyPig(p:Shot){
  const {page,c,t}=p,{ease:e,arc:a,span,k}=timing(t)
  const before=['gift','rise','help','leap','rush','aim','target'].includes(page)
  const land=page==='land',slow=page==='slow',target=page==='target',leap=page==='leap'
  const star=target&&c==='星',hit=target&&c==='球'&&t>=2.9
  const umbrella=slow&&c==='傘'&&t>=2.9||['sail','catch'].includes(page)||land&&t<2.9
  const up=page==='gift'?0:page==='rise'?e(.9,2.3):1
  const seat=c==='頭',drop=e(2.9,1.5),bounce=a(4.4,.72)+.55*a(5.12,.65)
  let x=250+8*sin(t*2),y=mix(330,214,up)+6*sin(t*3),pose=up>.5?'scared':'happy',r=6*sin(t*3)
  if(star)y-=25*span(3,5,.75)
  if(hit||!before){
    x=250+20*sin(t*2)
    y=hit?210+35*e(3,2)-51*a(3.15,2.4):245+10*sin(4*t)
    if(hit){r+=360*e(3.4,1.7);x+=68*a(4.8,2.7)}
    pose=hit&&t<4?'surprised':'dash'
  }
  if(page==='fall'){x+=72*a(1,4);r+=360*e(3.4,1)}
  if(slow&&c==='米')pose=t<2.9?'hungry':t<4?'eat':t<6?'full':'dash'
  if(umbrella){
    pose='hold'
    y=slow?245-68*a(2.9,1.45)+40*e(4,3):page==='sail'?285-94*e(.7,3):191
    x=slow?250:page==='sail'?250+155*a(.8,4.6):250+10*sin(t*4)
    r=12*sin(t*3)
  }
  if(land){
    x=mix(250,seat?606:260,drop)
    y=mix(191,seat?132:298,drop)-(seat?52:0)*hill(drop)-bounce*38
    pose=t<2.9?'hold':t<4.4?'surprised':c==='雲'?'sleep':'happy'
    r=sin(t*4)*6+360*drop
  }
  // 起頭跟著小豬走，朋友從左邊跳到腳尖，留出看臉的空間。
  const intro=['gift','rise','help'].includes(page)
  if(intro)x+=page==='help'?103*(1-e(3.7,2)):103
  // 紅球從天上飄下來，小豬伸手、一跳抓住，抓到了開心得蹦蹦跳
  const grab=page==='gift'?e(.1,1.5):1
  if(page==='gift'){
    y-=30*a(1.25,.7)+24*(a(2.9,.6)+a(3.6,.6))+14*a(5,.5)
    pose=t<1.2?'reach':t<2?'jump':t<4.4?'laugh':'happy'
  }
  if(page==='rise'&&t>.9&&t<2.4)pose='surprised'
  if(page==='help'){r+=14*sin(t*10);if(t>2.5&&t<4.1)pose='cry'}
  // 起頭兩頁貼近小豬，他飛上去的時候鏡頭跟著退開
  const near=page==='gift'?1.25:page==='rise'?1.25-.25*up:1
  const starY=98+152*(near-1)
  const call=page==='catch'
  if(call){r+=9*sin(t*9);y-=10*(a(1,.6)+a(4.1,.6))}
  if(leap){x+=27*a(2.15,1.75);y-=12*a(2.15,1.75)}
  if(land&&seat)y+=13*drop
  y-=18*p.pulse
  // 接人：雷弓王追著小豬左右跑，停下來回到原位
  const chase=call?span(.7,5.3,.6)*sin((t-.7)*2.6):0
  const tx=(seat?625:635)-95*abs(chase)
  const shot:Point|undefined=target?(star?[429,98]:[250,95]):slow?(c==='米'?[287,245]:[250,151]):land&&!seat?[260,351]:undefined
  const approach=page==='rush'?e(0,1.6):1
  const aiming=['aim','idea'].includes(page)
  return <At x={353*(1-near)} y={400*(1-near)} s={near}>
    <Yard t={t}/>
    {before&&(!star||t<2.9||t>6.4)&&<Star x={intro?429+x-250:429} y={starY} r={10*sin(t*2)} s={star&&t>6?e(6.4,.5):1}/>}
    {star&&t>=2.9&&t<6.4&&seq(8).map(i=>{
      const q=k(2.9,3.5),angle=i*PI/4
      return <Star key={i} x={429+160*cos(angle)*q} y={98+sin(angle)*85*q+200*q*q} s={.36*(1-q*q)} r={t*190+i*20}/>
    })}
    {before&&!hit&&<Balloon x={x+330*(1-grab)+42*sin(grab*PI*2)*(1-grab)} y={y-120-230*(1-grab)} t={t}/>}
    {page==='rise'&&seq(5).map(i=>{const q=k(1+i*.22,.8);return <path key={i} d={`M${x-92+i*46} ${330-150*q}v${46*sin(PI*q)}`} stroke="#ffffffc0" strokeWidth="6" strokeLinecap="round" opacity={sin(PI*q)}/>})}
    <ellipse cx={x} cy="395" rx={65-32*up} ry="8" fill="#19345844"/>
    {leap&&<At x={mix(163,213,a(2.15,1.75))-300*e(5.1,1.4)} y={334-(c==='蛙'?34:21)*a(2.15,1.75)-27*a(1.8,.38)} r={c==='兔'?30*a(4.1,.6):0}>
      <Art name={(c==='蛙'?'boomfrog':'bunny')+'/'+(t<2.15?'ready':t<3.9?'jump':t<5?'dizzy':'dash')} x={0} y={0} size={144} flip={t<5}/>
      <Pop x={0} y={-36} k={k(c==='蛙'?3:4.3,.38)}/>
    </At>}
    {approach>0&&!['gift','rise','help','leap'].includes(page)&&<King {...p} x={mix(933,tx,approach)} to={shot} high={before||slow&&c==='傘'}
      pose={approach<1?'dash':aiming&&t>1.5?(before?'aim':'draw'):seat&&t>4.35?'dizzy':land&&t>4?'show'
        :hit||star||page==='catch'?'surprised':page==='fall'?'scared':aiming?'think':page==='rush'?'smug':'idle'}
      charge={aiming?22*e(1.6,2):0}/>}
    {land&&!seat&&<Art name={c==='花'?'🌸':'☁'} x={260} y={354} size={t<2.9?98:100+106*e(2.9,1)} r={c==='花'?t*28:0}/>}
    {umbrella&&<Art name="☂" x={x+18} y={y-90} size={167} r={r}/>}
    {slow&&t<2.9&&<Art name={c==='米'?'🍚':'☂'} x={mix(368,250,e(2.2,.7))} y={mix(226,c==='米'?245:151,e(2.2,.7))} size={87}/>}
    {/* 小鳥飛過來看一看，拉不動，又飛走了 */}
    {page==='help'&&t<4.3&&<Art name="prop:bird" x={x+118+420*(1-e(.5,1.1))+440*e(3.3,1)} y={y-14-60*a(.5,1.1)+7*sin(t*14)} size={76} r={10*sin(t*14)-16*span(1.8,3,.3)} flip={t>3.3}/>}
    <Art name={'pig/'+pose} x={x} y={y} size={155+(c==='米'?54*span(3,5,.65):0)} r={r} flip/>
    {leap&&c==='蛙'&&<Art name="✨" x={228} y={254-68*e(3,1)} size={49*a(3,1)}/>}
    {(page==='help'||call)&&(call?[1,4.1]:[1,2.6,4.2]).map(at=><Pop key={at} x={x} y={y} k={k(at,.5)}/>)}
    {page==='sail'&&seq(6).map(i=><path key={i} d={`M${(t*340+i*57)%990-180} ${155+26*i}q80 -16 142 0`} fill="none" stroke="#ffffffbd" strokeWidth="6" strokeLinecap="round"/>)}
    {land&&<Pop x={x} y={y} k={k(4.4,.52)}/>}
    {land&&c==='雲'&&t>5&&seq(3).map(i=><circle key={i} cx={320+i*13} cy={267-i*20-7*sin(t*3+i)} r={6+i*3} fill="#c7f6ff" stroke="white" strokeWidth="3"/>)}
  </At>
}

// 蛋糕和火分開畫，火苗的根固定在燈芯上。
export function Cake({x,y,s=1,candle=false,flame=0,t=0,r=0}:{x:number;y:number;s?:number;candle?:boolean;flame?:number;t?:number;r?:number}){
  return <At x={x} y={y} s={s} r={r}>
    <g stroke={ink} strokeWidth="5" strokeLinejoin="round">
      <ellipse cy="38" rx="103" ry="19" fill="#7ed2f9"/>
      <path d="M-86 -30H86V33Q0 61 -86 33Z" fill="#ff9a67"/>
      <path d="M-86 0Q0 24 86 0V17Q0 42 -86 17Z" fill="#ef507d"/>
      <path d="M-86 -30H86V-7Q70 9 56 -4Q39 25 18 0Q0 31 -21 0Q-40 24 -57 -4Q-73 10 -86 -7Z" fill="#fff1d8"/>
      <ellipse cy="-30" rx="86" ry="20" fill="#fff9d9"/>
      {candle&&<g>
        <path d="M-11 -31V-93H11V-31Z" fill="#7edfff"/>
        <path d="M-8 -42L8 -54M-8 -65L8 -77" stroke="#fff" strokeWidth="8"/>
        <path d="M0 -93V-103"/>
      </g>}
    </g>
    {flame>0&&<At x={0} y={-103} s={flame} r={6*sin(t*8)}>
      <circle cy="-25" r="43" fill="#ffcd4944"/>
      <path d="M0 0Q-36 -9 -13 -39L-10 -26Q5 -40 0 -63Q43 -15 0 0" fill="#ff642b" stroke="#ae3129" strokeWidth="3"/>
      <path d="M0 -3Q-16 -9 2 -36Q17 -13 0 -3" fill="#fff17c"/>
    </At>}
  </At>
}
export function TinySpark(p:Shot){
  const {t,page,c}=p,{k,arc:a,ease:e,span}=timing(t)
  const top=page==='top',light=page==='light',pull=page==='pull',end=page==='where'
  const ice=c==='冰',big=c==='大',small=c==='小',sugar=c==='糖'
  const ready=page==='ready'||page==='again'
  const blow=page==='blow',night=page==='dark',flash=page==='flash'
  const cake=page!=='party'&&!end&&!flash
  const candle=!['cake','bare','top'].includes(page)
  const dark=night?1:small?e(5.35,.6):flash?1-e(.8,.8):0
  // 燈一滅就看見兩雙眼睛，接著左邊那雙慢慢摸到蛋糕旁。
  const eyeTime=small?t-6:flash?6.2+t:t
  const cold=ice?span(3.05,5.5,.58):0
  const launch=big?k(2.9,2.1):0
  const flight=blow?span(1.8,3.15,1.2):0
  const approach=page==='cake'?e(.2,1.4):1
  const dance=page==='party'?abs(sin(t*PI/2))*46:end&&t>3.1?24*abs(sin((t-3.1)*PI/.9)):0
  const bx=176-75*flight+(big?136*span(3.4,5.15,1.25):0)+(page==='cake'?46*span(3.4,5.3,.5):0)+(c==='腳'?92*e(3.1,3.6):0)
  const by=296-(page==='cake'?34*a(1.35,.5)+20*(a(2.3,.45)+a(2.8,.45)):0)-dance-18*p.pulse-(blow?110*a(1.8,1.3):0)+cold*4*sin(52*t)
  const bunny=cold>.2?'cold':blow&&t>1.75&&t<4?'dizzy':big&&t>3&&t<6.4?'lift':small&&t>4.15&&t<5.6||blow&&t<1.8?'blow'
    :sugar&&t>4.6&&t<5.6||c==='嘴'&&t>3||c==='腳'&&t>6.5?'eat':end||page==='party'?'happy':page==='bare'||page==='wish'?'point'
    :page==='cake'&&t>1.1?t<2.2?'surprised':t<3.4?'laugh':t<5.4?'drool':'idle':light&&t>2.9||flash?'surprised':night?'hungry':'idle'
  // 蛋糕「咚」一聲落地：小兔嚇一跳，再湊過去流口水；雷弓王得意地招手
  const gift=page==='cake'
  const cx=385-(big?42*span(3.5,5.15,1.25):0)
  // 蛋糕落在舉起的手上，等小兔退回去才放回盤子。
  const caught=big?launch*(1-e(5.42,.96)):0
  const cy=336-91*hill(launch)-185*caught-420*(1-approach)+6*a(1.6,.5)*(page==='cake'?1:0)
  const flame=light&&!ice?2.45*e(2.9,.68):blow?2.45*(1-e(1.75,.55)):small?.7*span(2.9,4.8,.55):0
  const shoot=top||light||pull
  const king=page==='party'?'wave':gift&&t>1.5?t<3?'laugh':t<5.4?'smug':'idle':ready&&t>1.2?'draw':page==='bare'||page==='wish'||page==='again'?'think'
    :ice&&t>3||blow||big&&t>3?'scared':flash?'surprised':end&&t>3?'laugh':small&&t>4?'smug':'idle'
  const pop=top||light||pull||end?k(2.9,.5):0
  return <>
    <Yard party t={t}/>
    {page==='party'&&seq(18).map(i=><At key={i} x={45+i*41+14*sin(t*3+i)} y={(t*117+i*91)%445} r={t*120+i*30}>
      <rect width="9" height="23" rx="3" fill={['#ffdb48','#ff6480','#6ae4f5'][i%3]}/>
    </At>)}
    <King {...p} pose={king} x={646} y={282-(page==='party'?dance*.8:gift?22*(a(1.5,.5)+a(2.1,.5)):0)}
      charge={ready?18*e(1.2,2):flash?30*a(.2,1.4):0}
      power={big?1.6:small?.54:1} to={shoot?[385,top?299:233]:undefined}/>
    <ellipse cx={bx} cy="392" rx="77" ry="11" fill="#32133944"/>
    <Art name={'bunny/'+bunny} x={bx} y={by} r={blow?-360*e(1.8,1.3):big?8*a(5,.5):0} size={224} flip/>
    {ice&&cold>0&&<At x={bx} y={by} s={cold}>
      <rect x="-102" y="-120" width="204" height="232" rx="28" fill="#64ddff88" stroke="#cfffff" strokeWidth="9"/>
      <path d="M-78 -25L-20 -88M-76 2L-41 -35M38 62L80 20" stroke="white" strokeWidth="10" strokeLinecap="round"/>
    </At>}
    {cake&&<Cake x={cx} y={cy} t={t} candle={candle&&(page!=='wish'||t>=1.1)} flame={flame} r={360*launch+6*a(5,.4)*(big?1:0)}/>}
    {(page==='bare'||page==='wish')&&seq(3).map(i=><Pop key={i} x={385} y={page==='bare'?293:226} k={k(1+i*1.75,.48)}/>)}
    {shoot&&t<2.9&&<At x={mix(450,385,e(2.2,.7))} y={mix(210,top?295:226,e(2.2,.7))}>
      {pull?<Glow x={0} y={0} r={big?32:11} t={t}/>:<Art name={top?sugar?'🍬':'🌸':ice?'🧊':'🔥'} x={0} y={0} size={74}/>}
    </At>}
    {top&&t>=2.9&&sugar&&t<5&&<Art name="🍬" x={mix(385,204,k(2.9,2.1)**2)} y={273-118*abs(sin((t-2.9)*PI/.7))} r={t*295} size={64}/>}
    {top&&t>=2.9&&!sugar&&<Art name="🌸" x={mix(385,155,e(2.9,1.1))} y={mix(284,208,e(2.9,1.1))-112*a(2.9,1.1)} size={52+43*e(4,.7)} r={t*87}/>}
    {ice&&t>=2.9&&t<5.6&&<Art name="🧊" x={385} y={205} size={65}/>}
    {(blow||small)&&seq(4).map(i=>{
      const q=k((blow?1.6:4.55)+i*.1,.72)
      return <path key={i} d={`M${232+105*q} ${286+i*12-86*q}q40 -28 80 -35`} stroke="white" strokeWidth="6" strokeLinecap="round" fill="none" opacity={sin(PI*q)}/>
    })}
    {dark>0&&<rect width="800" height="450" opacity={dark} fill="#1d143b"/>}
    {(night||flash&&t<1||small&&t>=5.94)&&[186,625].map((x,i)=><At key={x} x={x+(i?0:170*timing(eyeTime).ease(0,3))} y={257+13*sin(eyeTime*6+i)} h={.95-.8*timing(eyeTime).arc(1.8+i,.28)}>
      {[-1,1].map(d=><At key={d} x={21*d} y={0}><ellipse rx="17" ry="23" fill="white"/><circle cx={7*sin(eyeTime*4+i)} r="10" fill={ink}/></At>)}
    </At>)}
    {/* 摸黑偷吃：左邊那雙眼睛底下一口白牙，咬兩口、掉碎屑（對著 1.4、2.8 秒的吞聲） */}
    {night&&[1,2.4].map((at,n)=>{
      const mx=186+170*e(0,3),bite=a(at,.42)+a(at+.42,.42)
      return <g key={at}>
        {t>=at&&t<at+.9&&<At x={mx} y={316} h={.18+.82*bite}>
          <path d="M-34 -17Q0 -27 34 -17Q38 20 0 26Q-38 20 -34 -17Z" fill="#8c2747" stroke="#fff" strokeWidth="4"/>
          {seq(4).map(i=><g key={i}><rect x={-27+i*14} y={-21} width="12" height="15" rx="4" fill="#fff"/><rect x={-21+i*11} y={9} width="9" height="12" rx="4" fill="#fff"/></g>)}
        </At>}
        {seq(5).map(i=>{const q=k(at+.35+.05*i,.8);return q>0&&q<1&&<circle key={i} cx={mx+(i-2)*22*q+(n?8:-6)} cy={322+70*q*q-26*hill(q)} r={6-q*3} fill={i%2?'#fff1d8':'#ff9a67'}/>})}
      </g>
    })}
    {flash&&<Pop x={395} y={245} k={k(.8,.86)}/>}
    {end&&c==='頭'&&[-1,1].map(d=><At key={d} x={bx+d*22} y={by-94} r={d*(12+21*abs(sin(t*3.5)))}>
      <ellipse cy="-20" rx="14" ry="33" fill="white" stroke={ink} strokeWidth="4"/>
      <ellipse cy="-23" rx="6" ry="20" fill="#ff9eb1"/>
    </At>)}
    {end&&<>
      {c==='嘴'&&<Cake x={bx+31} y={by+14} s={.45-.18*e(4,2)} r={12*sin(t*5)}/>}
      {c==='腳'&&[-1,1].map(d=><Cake key={d} x={bx+30*d} y={by+85+7*d*sin(t*7)} s={.35} r={12*d*sin(t*7)}/>)}
      {c==='頭'&&<Cake x={bx} y={by-75} s={.66} r={9*sin(t*5)}/>}
    </>}
    <Pop x={end?bx:385} y={end?by:248} k={pop}/>
  </>
}

export const reels: Reel[] = [
  { id: 'skypig', Scene: SkyPig, hero: '雷弓王', thirdTap: rumble, spots: skySpot, pieces },
  { id: 'tinyspark', Scene: TinySpark, hero: '雷弓王', thirdTap: clink, spots: partySpot, pieces },
]
