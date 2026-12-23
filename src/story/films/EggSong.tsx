import {Actor} from '../../play/gag/Actor'
import {At,Icon,Pop,World,timing,ink,sin,abs,sides,seq,type Shot,type Reel} from './ReelKit'
import {toot} from '../../lib/sfx'

function Shell({split,t,ice}:{split:number;t:number;ice:number}){
  return <g stroke={ink} strokeWidth="5">
    <At x={-81*split} y={-75*split} r={-75*split} s={1-split}>
      <path d="M-63 14C-62 -105 61 -105 63 14L35 0L20 19L-5 1L-24 16L-42 1Z" fill="#fffbe2"/>
      <path d="M-41 -29L-8 -51L-16 -31L22 -47L-23 -10L-16 -30Z" fill="#ffcf47" stroke="#f39841"/>
    </At>
    <path d="M-63 14L-42 1L-24 16L-5 1L20 19L35 0L63 14C63 100 -63 100 -63 14Z" fill="#fff0b8"/>
    {sides.map(s=><At key={s} x={s*30} y={63+10*ice*sin(19*t)*s} s={ice}>
      <rect x="-21" y="-9" width="42" height="31" rx="7" fill="#a7f3ff"/>
    </At>)}
  </g>
}

/** 夜裡看得清楚的睡覺記號：三個由小到大往上飄的 Z（emoji 的 💤 是深藍色，在夜空上看不見） */
function Zzz({x,y,s,t}:{x:number;y:number;s:number;t:number}){
  return <At x={x} y={y} s={s}>{seq(3).map(i=><text key={i} x={-26*i} y={-30*i+6*sin(3*t+i)} fontSize={26+11*i} fontWeight="900" fill="#fff6c9" stroke={ink} strokeWidth="6" paintOrder="stroke">Z</text>)}</At>
}
/** 雪堆成的白頭髮：先畫外框再疊白球，看起來是一整團 */
const CURLS:[number,number,number][]=[[-70,-82,19],[-42,-103,24],[0,-110,29],[42,-103,24],[70,-82,19]]

export function EggSong({page,c,t,pulse,hits}:Shot){
  const {k,ease:e,span,arc:a}=timing(t)
  const nap=page==='sleep'||page==='lullaby'
  const split=page==='open'?e(1.5,1):Number(nap)
  const noise=page==='loud'?a(1.25,1.8):0
  const bounce=page==='shake'?a(1,.73)+a(3,.73):page==='pond'?.2*(a(2.3,.6)+a(4.8,.6)):0
  // 雷吞下去，肚子鼓起來
  const full=page==='swallow'?a(1.9,1.1)+.6*span(2.8,6.5):0
  const jump=page==='shake'?a(1.6,.86)+a(3.6,.86):page==='pond'?.28*(a(1.5,.7)+a(4,.7)):page==='storm'?.2*(a(1.6,.6)+a(3.6,.6)):0
  const ice=c==='冰'?span(2.1,6.3):0
  const pillow=c==='雲'?e(2,1.35):Number(['swallow','belly','hold','loud','open'].includes(page)||nap)
  const lightning=page==='swallow'?e(1.42,1.48):0
  const thunder=page==='storm'||page==='pillow'||page==='swallow'
  const glow=page==='belly'?abs(sin(t*3)):c==='打'?a(3.48,.5)+a(4.08,.5)+a(4.68,.5):c==='抱'?1-e(2.6,1.5):0
  const laugh=c==='笑'?span(2,5.7)*abs(sin(12*t)):0
  const croak=c==='叫'?a(2,3):0
  const sleep=nap?(page==='sleep'?e(1,1.75):1):0
  const x=309-87*noise+10*laugh+8*glow*sin(44*t), y=229-112*jump-96*noise-35*pulse+44*sleep
  const eggY=263-106*bounce-40*pillow-18*noise+6*sin(t*4)
  return <>
    <World t={t} water night/>
    {seq(9).map(i=><Icon key={i} x={42+i*91} y={54+i%3*32+croak*75*sin(i+7*t)} r={croak*150} s={25+croak*15}>⭐</Icon>)}
    {thunder&&<At x={428} y={67+7*sin(4*t)} s={1+e(1,.6)*.25-lightning}>
      {[0,1,2].map(i=><ellipse key={i} cx={65*(i-1)} cy={i===1?-19:0} rx="62" ry="36" fill="#a99be0"/>)}
      <path d="M-46 -16l22 9m48 0l22 -9" stroke={ink} strokeWidth="7" strokeLinecap="round"/>
      {sides.map(s=><circle key={s} cx={s*30} cy="3" r="6" fill={ink}/>)}
      <path d="M-15 20Q0 7 15 20" fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round"/>
    </At>}
    {thunder&&<Icon x={432-123*lightning} y={150+65*lightning} s={(1-lightning)*(83+30*sin(19*t))} r={-11}>⚡</Icon>}
    {page==='storm'&&<rect width="800" height="450" fill="#fffbe0" opacity={.5*(a(1.5,.3)+a(3.5,.3)+.6*a(3.9,.25))}/>}
    <ellipse cx="303" cy="339" rx="156" ry="29" fill="#36b58a" stroke="#145863" strokeWidth="6"/>
    <ellipse cx="582" cy="340" rx="100" ry="22" fill="#43c59a"/>
    <At x={x} y={y} r={-43*noise-58*sleep} w={1+.13*glow+.09*laugh+.17*full} h={1-.09*laugh+.04*sin(4*t)}>
      <Actor name="frog" t={t} energy={Math.max(noise,pulse,croak,jump,glow,page==='swallow'?a(1.2,1.5):0)} sleep={sleep>.6} hush={page==='hush'&&t>1||c==='笑'&&t<6.2}/>
      {/* 嘴沒有笑，肚子在笑：肚皮上一張笑臉，跟著笑聲抖 */}
      {c==='笑'&&<At x={0} y={59-5*laugh} s={.92*span(1.9,6)} w={1+.12*laugh}>
        {sides.map(s=><path key={s} d={`M${s*20-9} 2q9 -13 18 0`} fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round"/>)}
        <path d="M-18 9Q0 13 18 9Q0 31 -18 9Z" fill="#ff7d88" stroke={ink} strokeWidth="4" strokeLinejoin="round"/>
      </At>}
      {page==='hush'&&<Icon x={0} y={5} s={74*e(1,.5)}>☝️</Icon>}
      {glow>0&&<Icon x={page==='belly'&&t>2&&t<3?-94:0} y={54} s={105*glow}>⚡</Icon>}
      {c==='抱'&&sides.map(s=><At key={s} x={s*65} y={40} w={s} r={60-65*e(1.9,.7)}>
        <path d="M0 0Q-5 32 -54 18" fill="none" stroke="#74cefa" strokeWidth="24" strokeLinecap="round"/>
      </At>)}
      {c==='打'&&<Icon x={112-68*a(2.19,.8)} y={40} s={86*span(1.9,3)}>👋</Icon>}
      {c==='雪'&&['#442544','#fff'].map((fill,layer)=>CURLS.map(([cx,cy,r],i)=><circle key={fill+i} cx={cx} cy={cy} r={e(2.5+.22*i,.8)*(r+(layer?0:5))} fill={fill}/>))}
    </At>
    {nap&&<Zzz x={196} y={196} s={sleep} t={t}/>}
    {page==='hush'&&<Zzz x={560} y={176} s={.9*e(.5,.5)} t={t}/>}
    {/* 蛋一躺上雲就打呼 */}
    {c==='雲'&&<Zzz x={704} y={206} s={.9*e(3.4,.6)} t={t}/>}
    {pillow>0&&<At x={580} y={eggY+70} s={pillow}>{seq(5).map(i=><ellipse key={i} cx={i*40-80} cy={sin(i*2)*5} rx="45" ry="26" fill="#f8f6ff"/>)}</At>}
    <At x={580+ice*sin(t*44)*8} y={eggY-47*pulse} r={8*sin(6*t)+12*bounce}>
      {split>0&&<At x={0} y={-24*split-44*a(2,1.2)*Number(page==='open')} s={.56*split}><Actor name="frog" t={t} energy={pulse+Number(!!c)*.4}/></At>}
      <Shell t={t} split={split} ice={ice}/>
    </At>
    {noise>0&&<Icon x={468} y={257} s={151*noise}>💨</Icon>}
    {c==='雨'&&seq(40).map(i=><ellipse key={'r'+i} cx={(i*187)%800} cy={(t*260+i*61)%450} rx="3" ry="10" fill="#88faff" opacity=".55"/>)}
    {c==='雨'&&seq(22).map(i=><ellipse key={i} cx={306+14*sin(i)} cy={((t*260+i*69)%262)} rx="5" ry="12" fill="#88faff"/>)}
    {c==='雪'&&seq(61).map(i=><circle key={i} cx={i*187%800+sin(t+i)*12} cy={(t*139+i*37)%450} r="6" fill="#fff"/>)}
    {c==='星'&&seq(3).map(i=>{const f=k(2.28+i*1.1,1.12);return <Icon key={i} x={546-f*233} y={111+f*163-75*sin(3.14*f)} r={360*f} s={66*(1-f)}>⭐</Icon>})}
    {/* 飛進去的星星留在爸爸嘴裡，閉著眼一起睡 */}
    {c==='星'&&t>3.3&&<At x={308} y={271} s={e(3.3,.3)*(1+.16*(a(4.45,.35)+a(5.55,.35)))+.05*sin(4*t)} r={-20+6*sin(2*t)}>
      <Icon x={0} y={0} s={62}>⭐</Icon>
      {sides.map(s=><path key={s} d={`M${s*8-5} 0q5 6 10 0`} fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round"/>)}
    </At>}
    <Pop x={580} y={eggY} k={k(page==='loud'?1.25:page==='open'?1.65:30)}/>
    {pulse>0&&<Icon x={438} y={216-78*pulse} s={84*pulse}>{hits%3?'🎵':'💨'}</Icon>}
  </>
}

export const reels: Reel[] = [{ id: 'eggsong', Scene: EggSong, hero: '雷蛙', thirdTap: toot }]
