import {useId} from 'react'
import {Mouse} from '../../play/bonus/shows/cake'
import {At,Art,Icon,Pop,timing,ink,sin,abs,sides,seq,type Shot,type Reel} from './ReelKit'
import {crack} from '../../lib/sfx'

/** 貓的臉：沒給就是瞪大眼張著嘴；think 想不通、grin 瞇眼大笑、smile 貓嘴笑、stink 被臭到、sad 餓得可憐 */
type CatMood='think'|'grin'|'smile'|'stink'|'sad'
function Cat({t,look,mouth,small=false,mood}:{t:number;look:number;mouth:number;small?:boolean;mood?:CatMood}){
  const shut=mood==='grin'||mood==='stink'
  const coat=small?'#ffbe66':'#f18645'
  return <g transform={`translate(0 ${3*sin(4*t)}) scale(${1-.016*sin(4*t)} ${1+.022*sin(4*t)})`} stroke={ink} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
    <ellipse cy="81" rx="77" ry="58" fill={coat}/>
    {sides.map(s=><At key={s} x={s*61} y={-48} w={s} r={s*5*sin(7*t)}>
      <path d="M-54 -15L21 -68L37 29Z" fill={coat}/>
      <path d="M-29 -9L11 -38L20 18Z" fill="#ff8190" stroke="none"/>
    </At>)}
    <ellipse rx="109" ry="86" fill={coat}/>
    {shut&&sides.map(s=><At key={s} x={s*41} y={-6} w={s}>
      <path d={mood==='grin'?'M-24 10Q0 -26 24 10':'M20 -20L-16 0L22 18'} fill="none" strokeWidth="10"/>
    </At>)}
    {!shut&&sides.map(s=><At key={s} x={s*41} y={-9} h={t%2.8>2.66 ? .09 : 1}>
      <ellipse rx="37" ry="40" fill="#fff"/>
      <ellipse cx={look} cy="6" rx="15" ry="23" fill={ink}/>
      <circle cx={look+5} r="6" fill="white" stroke="none"/>
      {/* 想不通：眼皮半垂；一邊眉毛挑高 */}
      {mood==='think'&&<path d="M-39 -8Q-36 -43 0 -43T39 -8Z" fill={coat}/>}
    </At>)}
    {mood==='think'&&<path d="M-68 -42L-22 -34M20 -50Q42 -70 64 -50" fill="none" strokeWidth="8"/>}
    {mood==='sad'&&<path d="M-64 -44L-24 -60M64 -44L24 -60" fill="none" strokeWidth="8"/>}
    <path d="M-12 25Q0 13 12 25L0 34Z" fill="#fe6084"/>
    {mood==='grin'?<path d="M-34 42Q0 54 34 42Q30 82 0 82Q-30 82 -34 42Z" fill="#932c55"/>
      :mood==='smile'?<path d="M-26 44Q-24 60 -11 58Q0 56 0 40Q0 56 11 58Q24 60 26 44" fill="none"/>
      :mood==='stink'?<path d={`M-26 56q9 ${-12+3*sin(20*t)} 18 0t18 0t18 0`} fill="none"/>
      :mood==='think'?<path d="M-6 56Q8 48 22 54" fill="none"/>
      :mood==='sad'?<path d="M-20 62Q0 44 20 62" fill="none"/>
      :<ellipse cy="53" rx={23+9*mouth} ry={4+18*mouth} fill="#932c55"/>}
    {sides.map(s=><At key={s} x={s*58} y={39} w={s}><path d="M0 0L66 -9M0 7L64 22" fill="none" strokeWidth="4"/>
      <ellipse cy={69+6*sin(7*t+s)} rx="28" ry="19" fill="#fff4ca"/></At>)}
  </g>
}

function Wrapper({jaw=0,feet=0,t}:{jaw?:number;feet?:number;t:number}){
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round">
    {sides.map(s=><At key={s} x={s*36} y={44} s={feet} r={s*34*sin(t*15)}>
      <rect x="-9" y="0" width="18" height="31" rx="9" fill="#785b9a"/><ellipse cx="3" cy="29" rx="23" ry="10" fill="#ff98a4"/>
    </At>)}
    <path d="M-102 26Q-120 -4 -87 -21Q-96 -55 -55 -55Q-36 -88 -7 -69Q23 -89 47 -57Q87 -57 83 -27Q124 -10 102 29Q0 85 -102 26Z" fill="#fff2bf"/>
    <path d="M-85 -20L-71 -10M-55 -53L-42 -32M-7 -67V-42M45 -53L36 -32M80 -23L67 -11" stroke="#da8947" strokeLinecap="round"/>
    <path d="M-92 24Q0 62 92 24" fill="none" stroke="#f7ba63" strokeWidth="13"/>
    {jaw>0&&<At x={0} y={10} h={jaw}>
      <ellipse rx="65" ry="42" fill="#832345"/>
      {seq(5).map(i=><rect key={i} x={i*21-52} y={-38+3*(i-2)**2} width="20" height="28" rx="5" fill="#fff" strokeWidth="3"/>)}
    </At>}
  </g>
}

export function BunThief({page,c,t,pulse,hits}:Shot){
  const id=useId()
  const {ease:e,k,arc:a,span}=timing(t)
  const front=['table','peek','wrap'].includes(page)
  const family=['share','filling'].includes(page)
  const blast=page==='blast'?e(1.1,1.2):0
  const lift=c==='豆'?e(4.49,1.5)*(1+.07*sin(4*t)):0
  const flight=page==='share'?1-e(1,1.1):blast+lift
  const sniff=c==='鼻'?a(1.85,3):0
  const bite=page==='bite'?a(1.38,2.7):0
  const wrap=page==='wrap'?span(2.1,5.6,.8):0
  const folded=page==='dough'?e(1.4,1.25):page==='blast'?1-e(1.25,1.7):Number(['count','sniff'].includes(page))
  const reveal=page==='reveal'?e(2.1,1.4):Number(page==='hungry'||family)
  const jaw=c==='牙'||page==='reveal'?(.3+.7*abs(sin(4*t)))*(1-reveal)*(c?e(2,.6):1):0
  const foot=c==='腳'?span(3.35,5.48):0
  const paw=c==='腳'?span(1.5,3.3,.4):0,tap=abs(sin(5.4*(t-1.9)))
  // 桌下那頁踮腳偷看桌上；咬到石頭痛得直抖
  const ouch=c==='石'?span(2.9,5.9,.2):0
  const x=(front?353:family?233:309+114*bite-62*jaw)+5*ouch*sin(38*t)
  const y=(front?337:247)-pulse*36-120*lift-(page==='table'?30*(a(1.3,.5)+a(2,.5)+a(4,.5)+a(4.7,.5)):0)-(c==='石'?14*(a(1,.4)+a(6.4,.45)):0)
  const sticky=c==='糖'?e(3.3,.58):0
  // 大貓：找不到老鼠在想、數餃子想不通才嚇一跳、聞到屁臭得擠眼、最後大家一起吃笑開
  const big:CatMood|undefined=page==='wrap'?t>2.6&&t<5.5?'think':undefined
    :page==='count'?t<4.3?'think':undefined
    :c==='腳'?t<3.4?'think':undefined
    :c==='鼻'?t<2?'think':t<4.5?'smile':'stink'
    :page==='blast'?'stink'
    :page==='share'?t>3.4?'grin':undefined
    :c==='蝦'?t<2?'smile':t>5.2?'grin':undefined
    :c==='糖'?t<3.3?'grin':undefined
    :c==='豆'?t<4.4?'grin':t>6?'grin':undefined:undefined
  const kitten:CatMood|undefined=page==='reveal'?t>3.7?'smile':undefined
    :page==='hungry'?t<4?'sad':'smile'
    :page==='share'?t>1&&t<3?undefined:'grin':big
  return <>
    <defs><linearGradient id={id} x2="0" y2="1"><stop stopColor="#dd6471"/><stop offset="1" stopColor="#ffdc84"/></linearGradient></defs>
    <rect width="800" height="450" fill={`url(#${id})`}/>
    {seq(16).map(i=><path key={i} d={`M${i*54} 0v450`} stroke="#ffe69733" strokeWidth="22"/>)}
    <rect x="466" y="24" width="256" height="205" rx="57" fill="#a0e8f8" stroke="#ffedb9" strokeWidth="17"/>
    <path d="M594 24V220M470 114H718" stroke="#ffedb9" strokeWidth="10"/>
    <At x={0} y={front?190:326}>
      <path d="M100 0V287M663 0V282" stroke="#794157" strokeWidth="48"/>
      <rect x="15" width="770" height="37" rx="12" fill="#bd5843" stroke={ink} strokeWidth="6"/>
      <rect x="7" y="-7" width="786" height="23" rx="10" fill="#ffd78f" stroke={ink} strokeWidth="5"/>
      <ellipse cx={front?460:430} cy="-14" rx={front?152:261} ry="22" fill="#ecfcff" stroke="#366692" strokeWidth="7"/>
    </At>
    {['peek','wrap','count','sniff','blast','share','filling'].includes(page)&&
      <At x={front?636+282*(page==='peek'?1-e(1.3,1):0):family?432:395-46*sniff}
        y={(front?278:family?136:120)+48*sniff-(c==='豆'?26:345)*flight} s={front ? 1.16 : family ? .87 : 1} r={flight*360-8*sniff}>
        <Cat t={t} look={front?-13:page==='count'?12*sin((t-2)*3):0} mouth={sticky?0:abs(sin(4*t))} mood={big}/>
      </At>}
    {folded<1&&<At x={x} y={y-35*folded} r={360*folded+12*bite-9*jaw} s={(1-folded)*(front ? .88 : .82)}>
      <Mouse t={t} run={pulse} crawl={0} nibble={bite} contact={wrap} sad={page==='bite'&&t>2.67&&t<5.4||c==='石'&&t>2.9&&t<6.2}/>
    </At>}
    {wrap>0&&<At x={x} y={y+(c==='葉'?23:-26)} s={wrap}>
      {sides.map(s=><At key={s} x={s*26} y={0} r={s*33}><ellipse rx="56" ry="81" fill={c==='葉'?'#8acd5a':'#52b572'} stroke={ink} strokeWidth="5"/><path d="M0 -65V69M0 0L-32 -42M0 35L29 -8" stroke="#dfff91" strokeWidth="6"/></At>)}
      {c==='菜'&&<At x={0} y={86} r={8*sin(t*18)}>{sides.map(s=><circle key={s} cx={s*17} r="23" fill="#ffa298" stroke={ink} strokeWidth="4"/>)}</At>}
    </At>}
    {folded>0&&<At x={x} y={251-33*foot-45*a(2.1,1)*Number(page==='dough')} s={folded}><Wrapper feet={foot} t={t}/></At>}
    {!family&&<At x={front?460:520} y={front?119:243-14*abs(sin(t*6))*jaw}>
      {reveal>0&&<At x={0} y={-64*a(2.42,1.4)*Number(page==='reveal')} s={.68*reveal}><Cat t={t} look={-9} mouth={abs(sin(4*t))} small mood={kitten}/></At>}
      <At x={0} y={49*reveal} s={1-reveal}><Wrapper t={t} jaw={jaw}/></At>
    </At>}
    {/* 貓掌伸過來，在左邊的餃子上拍三下；餃子的腳就被摸出來了 */}
    {c==='腳'&&paw>0&&<g stroke={ink} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
      <path d={`M300 158Q${300-72*paw} ${150-34*paw} ${300-46*paw} ${150+28*paw-20*tap}`} fill="none" strokeWidth={42*paw}/>
      <path d={`M300 158Q${300-72*paw} ${150-34*paw} ${300-46*paw} ${150+28*paw-20*tap}`} fill="none" stroke="#f18645" strokeWidth={31*paw}/>
      <At x={300-46*paw} y={152+36*paw-20*tap} s={paw}>
        <ellipse rx="32" ry="24" fill="#fff4ca"/><path d="M-10 8V20M10 8V20" fill="none" strokeWidth="5"/>
      </At>
    </g>}
    {family&&<At x={634} y={222-112*lift} s={.75}><Cat t={t} look={-8} mouth={1-sticky} small mood={kitten}/></At>}
    {family&&<At x={427+(c==='蝦'?220*sin(3*t)*span(2,5):0)} y={270-(c==='蝦'?174*abs(sin(3*t))*span(2,5):0)} s={.67*(c&&c!=='蝦'?1-e(2.4,1):1)}><Wrapper t={t}/>{c==='蝦'?<Art name="prop:shrimp" x={0} y={-36} size={88}/>:c&&<Icon x={0} y={-36} s={71}>{c==='糖'?'🍬':'🫘'}</Icon>}</At>}
    {sticky>0&&<path d="M234 247Q339 356 432 181Q531 337 636 262" fill="none" stroke="#ff81b0" strokeWidth={16*sticky} strokeLinecap="round"/>}
    {c==='石'&&<><Art name="prop:rock" x={424} y={234} size={96*span(2,5.6)}/>{sides.map(s=><Icon key={s} x={x+s*60} y={195-112*abs(sin(4*t+s))} s={53*span(3,5.8)} r={360*t}>🦷</Icon>)}</>}
    {page==='hungry'&&sides.map(s=><Icon key={s} x={407+s*108} y={277} s={60*a(s===1?1.4:2.9,1)}>⚡</Icon>)}
    {(c==='鼻'||page==='blast'||lift>0)&&<Icon x={345} y={206+118*lift} s={130*(c==='鼻'?a(4.55,1.72):page==='blast'?a(1,1.6):lift)}>💨</Icon>}
    {page==='bite'&&<Icon x={x-8+46*k(2.75,1.5)} y={y-20-118*a(2.75,1.9)+58*k(2.75,1.9)} s={50*span(2.7,4.8)} r={400*k(2.75,1.9)}>🦷</Icon>}
    <Pop x={x} y={y} k={k(page==='bite'?2.67:page==='dough'?2.49:30)}/>
    {pulse>0&&<Icon x={x+85} y={y-134*pulse} s={84*pulse}>{hits%3?'🥟':'🐾'}</Icon>}
  </>
}

export const reels: Reel[] = [{ id: 'bunthief', Scene: BunThief, hero: '小老鼠', thirdTap: crack }]
