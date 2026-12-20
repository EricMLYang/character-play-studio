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

export function EggSong({page,c,t,pulse,hits}:Shot){
  const {k,ease:e,span,arc:a}=timing(t)
  const nap=page==='sleep'||page==='lullaby'
  const split=page==='open'?e(1.5,1):Number(nap)
  const noise=page==='loud'?a(1.25,1.8):0
  const bounce=page==='shake'?a(1,.73)+a(3,.73):0
  const jump=page==='shake'?a(1.6,.86)+a(3.6,.86):0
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
      {[0,1,2].map(i=><ellipse key={i} cx={65*(i-1)} cy={i===1?-19:0} rx="62" ry="36" fill="#584185"/>)}
      <path d="M-42 -5l18 8m48 0l18 -8" stroke="white" strokeWidth="7"/>
    </At>}
    {thunder&&<Icon x={432-123*lightning} y={150+65*lightning} s={(1-lightning)*(83+30*sin(19*t))} r={-11}>⚡</Icon>}
    <ellipse cx="303" cy="339" rx="156" ry="29" fill="#36b58a" stroke="#145863" strokeWidth="6"/>
    <ellipse cx="582" cy="340" rx="100" ry="22" fill="#43c59a"/>
    <At x={x} y={y} r={-43*noise-58*sleep} w={1+.13*glow+.09*laugh} h={1-.09*laugh+.04*sin(4*t)}>
      <Actor name="frog" t={t} energy={Math.max(noise,pulse,croak,jump,glow)}/>
      {sleep>.6&&<>
        <rect x="-86" y="-75" width="171" height="50" rx="21" fill="#613386" stroke={ink} strokeWidth="5"/>
        <path d="M-65 -55q20 24 43 0M16 -55q21 24 43 0" stroke="#fff" fill="none" strokeWidth="6"/>
        <ellipse cy="5" rx={33+7*sin(t*4)} ry="23" fill="#5d2543" stroke={ink} strokeWidth="5"/>
      </>}
      {page==='hush'&&<Icon x={0} y={5} s={74*e(1,.5)}>☝️</Icon>}
      {glow>0&&<Icon x={page==='belly'&&t>2&&t<3?-94:0} y={54} s={105*glow}>⚡</Icon>}
      {c==='抱'&&sides.map(s=><At key={s} x={s*65} y={40} w={s} r={60-65*e(1.9,.7)}>
        <path d="M0 0Q-5 32 -54 18" fill="none" stroke="#74cefa" strokeWidth="24" strokeLinecap="round"/>
      </At>)}
      {c==='打'&&<Icon x={112-68*a(2.19,.8)} y={40} s={86*span(1.9,3)}>👋</Icon>}
      {c==='雪'&&seq(6).map(i=><circle key={i} cx={i*27-68} cy={-89+4*sin(i)} r={e(2.7,1.6)*29} fill="white"/>)}
    </At>
    {nap&&<Icon x={163} y={145+18*sin(3*t)} s={74*sleep}>💤</Icon>}
    {pillow>0&&<At x={580} y={eggY+70} s={pillow}>{seq(5).map(i=><ellipse key={i} cx={i*40-80} cy={sin(i*2)*5} rx="45" ry="26" fill="#f8f6ff"/>)}</At>}
    <At x={580+ice*sin(t*44)*8} y={eggY-47*pulse} r={8*sin(6*t)+12*bounce}>
      {split>0&&<At x={0} y={-24*split-44*a(2,1.2)*Number(page==='open')} s={.56*split}><Actor name="frog" t={t} energy={pulse+Number(!!c)*.4}/></At>}
      <Shell t={t} split={split} ice={ice}/>
    </At>
    {noise>0&&<Icon x={468} y={257} s={151*noise}>💨</Icon>}
    {c==='雨'&&seq(22).map(i=><ellipse key={i} cx={312+12*sin(i)} cy={((t*260+i*69)%267)} rx="5" ry="12" fill="#88faff"/>)}
    {c==='雪'&&seq(61).map(i=><circle key={i} cx={i*187%800+sin(t+i)*12} cy={(t*139+i*37)%450} r="6" fill="#fff"/>)}
    {c==='星'&&seq(3).map(i=>{const f=k(2.28+i*1.1,1.12);return <Icon key={i} x={546-f*233} y={111+f*163-75*sin(3.14*f)} r={360*f} s={66*(1-f)}>⭐</Icon>})}
    <Pop x={580} y={eggY} k={k(page==='loud'?1.25:page==='open'?1.65:30)}/>
    {pulse>0&&<Icon x={438} y={216-78*pulse} s={84*pulse}>{hits%3?'🎵':'💨'}</Icon>}
  </>
}

export const reels: Reel[] = [{ id: 'eggsong', Scene: EggSong, hero: '雷蛙', thirdTap: toot }]
