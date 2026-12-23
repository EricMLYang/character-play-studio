import {Pig,type PigMood} from '../../play/bonus/Pig'
import {At,Art,Icon,Pop,World,timing,ink,sin,abs,sides,seq,type Shot,type Reel} from './ReelKit'
import {achoo} from '../../lib/sfx'

const mix=(a:number,b:number,k:number)=>a+(b-a)*k

function Snout({feet,t}:{feet:boolean;t:number}){
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round">
    {feet&&sides.map(s=><At key={s} x={s*18} y={18} r={s*38*sin(t*16)}>
      <path d="M0 0V19" strokeWidth="8"/><ellipse cy="19" cx="4" rx="14" ry="8" fill="#f95c47"/>
    </At>)}
    <rect x="-36" y="-22" width="72" height="46" rx="22" fill="#ff7894"/>
    {sides.map(s=><ellipse key={s} cx={s*13} rx="6" ry={9+2*sin(t*6)} stroke="none" fill={ink}/>)}
    <path d="M-24 -12l8 -2" stroke="white" strokeLinecap="round"/>
  </g>
}
function Bloom({t}:{t:number}){
  return <g stroke="#aa374f" strokeWidth="3">
    {seq(7).map(i=><ellipse key={i} cy="-30" rx="17" ry="24" fill="#ff8195" transform={`rotate(${i*360/7+5*sin(t*3)})`}/>)}
    <circle r="26" fill="#ffdf55"/><path d="M-10 5Q0 18 10 5" fill="none"/>
    {sides.map(s=><circle key={s} cx={s*9} cy="-5" r="2"/>)}
  </g>
}
export function NoseRun({page,c,t,pulse,hits}:Shot){
  const {ease:e,arc:a,k,span}=timing(t)
  const run=c==='跑', jump=c==='跳', race=run||jump
  // 親親：花媽媽先彎下來親小花，小花再跳下去親鼻子
  const mom=page==='kiss'?a(.9,1.5):0, peck=page==='kiss'?a(2.6,1.9):0
  const river=['stop','bait','lost','boat','paddle','kiss'].includes(page)
  const launch=page==='sneeze'?e(1.92,1.37):page==='garden'?0:1
  const rescue=page==='paddle'||page==='kiss'
  const boat=page==='boat'?e(1.24,1):Number(rescue)
  const catchUp=c==='接'?e(2.16,2.15):Number(page==='kiss')
  const puff=c==='喝'?span(2.1,6.1,1.3):0
  const fire=c==='辣'?span(3.68,5.52,.45):0
  const end=page==='new', back=page==='wrong'||end||page==='home'
  const fit=end?e(2,1.5):0
  const fall=run?span(4.05,5.64,.5):0
  const hop=jump?a(2.15,2.78):0
  // 河邊站在字卡（右緣 177）右邊，選字的時候臉才不會被蓋住
  const x=(back?412:river?270:295)+(race?88*sin(t*2):0)+catchUp*50 // 站在岸邊伸手撈，不踩到水上
  const y=(river?219:253)+fall*44-55*pulse-(race?12*abs(sin(t*10)):0)
  let nx=549+13*sin(t*3),ny=302-9*abs(sin(t*9)),angle=0
  if(page==='sneeze'){nx=x+258*launch;ny=y-3+45*launch-182*a(1.92,1.37);angle=720*launch}
  if(page==='feet')ny-=92*a(3.55,1)
  if(run)nx+=126*sin(t*3)
  if(jump){nx+=(x-nx)*hop;ny-=139*hop+125*abs(sin(Math.PI*hop))}
  if(river){nx=432+34*boat+60*catchUp;ny=272+92*boat-131*a(1.24,1)*Number(page==='boat')+7*sin(4*t)}
  if(back){
    const fly=page==='home'?e(1.5,2):1
    nx=566-58*fly+fit*(c==='耳'?-19:c==='腳'?-63:-96)
    ny=239+73*fly-178*sin(Math.PI*fly)+fit*(c==='耳'?-168:c==='腳'?58:-183)
    angle=fly*360+fit*360
  }
  // 這一頁的臉：聞花陶醉、快打噴嚏憋著、摔跤痛、看小花可憐、親親跟著笑
  const mood:PigMood|undefined=page==='garden'?t<1.9?'smile':t<4.8?'bliss':'grin'
    :page==='sneeze'?t<.7?'smile':t<1.9?'ouch':'gasp'
    :page==='feet'?t<1.8?'sad':'gasp'
    :fall>.4?'ouch':race?'gasp'
    :page==='stop'?t<2.6?'grin':'smile'
    :c==='辣'?t<3.2?'smile':t<5.8?'gasp':'smile':page==='bait'?'sad'
    :page==='lost'?t<1.6?'gasp':'sad'
    :page==='boat'?t<2.2?'gasp':'grin'
    :c==='喝'?t<2.2?'gasp':t<5.4?'bliss':'smile':page==='paddle'?t<4.2?'gasp':'grin'
    :page==='kiss'?'grin'
    :page==='home'?t<1.5?'smile':t<3.4?'bliss':'gasp'
    :page==='wrong'?t<1.5?'sad':t<4.4?'gasp':'sad'
    :end?t<2?'sad':t<3.4?'gasp':c==='腳'?'ouch':'grin':undefined
  // 高興就舉手跳兩下、快打噴嚏整個往後仰、屁屁噴氣往前一彈
  const inhale=page==='sneeze'?span(.7,1.92,.5):0
  const joy=page==='boat'?a(2.4,.7)+a(3.4,.7)+a(4.6,.7):page==='kiss'?.6*(a(1.6,.7)+a(3.4,.7)+a(5,.7))
    :c==='接'?a(4.6,.7)+a(5.7,.7):end&&c!=='腳'?a(4.2,.7)+a(5.4,.7):page==='feet'?.5*a(3.55,1):page==='garden'?.5*a(5,.8):0
  const fart=page==='wrong'?a(3,.8):0
  const pig=(scale:number)=><At x={0} y={0} s={scale}><Pig char="" t={t} hits={0} tapAge={10}
    acting={{stride:race?sin(15*t):0,look:page==='wrong'&&t>1.4||page==='lost'||page==='bait'?9:5,lift:Math.min(1.1,pulse+hop+joy+.5*fart),gasp:launch>.2,noNose:launch>0,mood,red:fire}}/></At>
  return <>
    <World t={t} night={false} water={river}/>
    {river&&<path d="M0 295Q418 268 384 344L0 402ZM800 302Q586 273 575 344L800 380Z" fill="#8dc659"/>}
    {page==='wrong'&&<Icon x={593+76*a(3,1.4)} y={315} s={120*a(3,1.4)}>💨</Icon>}
    <At x={x-34*fart} y={y-34*puff-38*joy-22*fart} r={fall*82+5*sin(3*t)-19*fire-15*inhale-14*fart} w={1+.19*puff}>
      {pig(1.03)}
      {puff>0&&<><ellipse cy={72+22*puff} rx={42+84*puff} ry={24+46*puff} fill="#ffc0ac" stroke={ink} strokeWidth="6"/>
        <ellipse cx={-48*puff} cy={62+8*puff} rx={26*puff} ry={11*puff} fill="#ffe3d6" transform="rotate(-24)"/>
        <path d={`M-7 ${88+24*puff}q7 8 14 0`} fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round"/></>}
      {hop>.75&&sides.map(s=><path key={s} transform={`scale(${s} 1)`} d="M44 -83Q110 -66 115 -145Q99 -101 48 -109Z" fill="#fff4ce" stroke={ink} strokeWidth="5"/>)}
    </At>
    {/* 花畫在豬的前面，湊到鼻子旁邊讓他聞 */}
    {page==='garden'&&<At x={474-84*e(.6,2)+8*a(3.1,.7)} y={248} r={14*sin(4*t)} s={.92}><path d="M0 20Q12 70 4 104" fill="none" stroke="#307e48" strokeWidth="9" strokeLinecap="round"/><Bloom t={t}/></At>}
    {/* 一口啃進土裡：一堆土，土塊往外飛 */}
    {fall>0&&<At x={x+116} y={352} s={fall}>
      <path d="M-74 26Q-70 -22 -34 -20Q-22 -52 12 -42Q44 -46 48 -12Q78 -8 80 26Z" fill="#9a5b34" stroke={ink} strokeWidth="5" strokeLinejoin="round"/>
      <path d="M-40 4q9 -9 18 0M8 -14q9 -9 18 0M22 12q9 -9 18 0" fill="none" stroke="#6d3b1f" strokeWidth="5" strokeLinecap="round"/>
      {seq(6).map(i=>{const u=k(4.3+.04*i,.7);return <circle key={i} cx={(i-2.5)*34*u} cy={-26-86*sin(3.14*u)+40*u} r={u>0&&u<1?6+i%3*3:0} fill="#7d4526"/>})}
    </At>}
    {launch>0&&<At x={nx} y={ny-22*pulse} r={angle+12*pulse} s={1+.4*launch+.2*pulse}>
      <Snout feet={!back&&!boat&&page!=='sneeze'&&(page!=='feet'||t>1.8)} t={t}/>
    </At>}
    {c==='辣'&&<Art name="prop:chili" x={560-122*e(1.5,.8)} y={277} size={92*span(1.45,2.26)}/>}
    {fire>0&&seq(6).map(i=><Icon key={i} x={475+i*49} y={262-i*19+12*sin(t*15+i)} s={fire*(68+i*9)} r={67}>🔥</Icon>)}
    {(c==='花'||['lost','boat','paddle','kiss'].includes(page))&&<>
      <At x={542-84*boat+122*catchUp-14*mom-56*peck} y={358-59*boat-61*catchUp+7*sin(t*4)+56*peck} s={.88} r={12*sin(4*t)}><Bloom t={t}/></At>
      {page!=='bait'&&<At x={689-36*mom} y={214+10*mom} r={-16*mom} s={1.34}><path d="M0 0V77" stroke="#307e48" strokeWidth="10"/><Bloom t={t}/></At>}
    </>}
    {mom>0&&<Icon x={612} y={196-34*k(1.2,1.2)} s={64*mom}>❤️</Icon>}
    {peck>0&&<Icon x={562} y={262-44*k(3.1,1.4)} s={64*a(3.1,1.4)}>❤️</Icon>}
    {/* 手從肩膀伸下去撈：有邊線、有手掌，跟本人的手同色 */}
    {c==='接'&&catchUp>0&&<g strokeLinecap="round" fill="none">
      {[[ink,24],['#ffada9',14]].map(([color,w])=><path key={color} d={`M${x+62} ${y+50-38*joy}Q${mix(x+72,x+96,catchUp)} 312 ${mix(x+70,nx-34,catchUp)} ${mix(y+66,322,catchUp)}`} stroke={color as string} strokeWidth={w}/>)}
      <circle cx={mix(x+70,nx-34,catchUp)} cy={mix(y+66,322,catchUp)} r="14" fill="#ffada9" stroke={ink} strokeWidth="5"/>
    </g>}
    {c==='頭'&&[0,1].map(i=><At key={i} x={nx} y={ny-53-48*i-21*a(3.5+i*1.4,.8)}>{pig((.42-i*.2)*e(3.4+i*1.4,.55))}</At>)}
    {c==='腳'&&<Icon x={523} y={337-141*a(5,1.7)} s={98*span(3.65,6.5)}>🤢</Icon>}
    {c==='耳'&&<At x={616+23*sin(t*5)} y={144} s={e(3.4)}><Bloom t={t}/><Icon x={-72} y={-25} s={48}>🎶</Icon></At>}
    <Pop x={nx} y={ny} k={k(page==='sneeze'?2:end?3.4:30)}/>
    {pulse>0&&<Icon x={x-110} y={y-79*pulse} s={76*pulse}>{hits%3?'🌸':'🐽'}</Icon>}
  </>
}

export const reels: Reel[] = [{ id: 'noserun', Scene: NoseRun, hero: '小豬', thirdTap: achoo }]
