import { useId } from 'react'
import { Eyes } from '../../play/bonus/Kit'
import type { moonPose } from './moonMotion'

const { sin, cos, PI } = Math
const ink = '#3e2546'
const sides = [-1, 1]
const edge = { stroke: ink, strokeWidth: 5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
type Pose = ReturnType<typeof moonPose>

export function Cake() {
  return <g {...edge}>
    <ellipse cy="15" rx="84" ry="60" fill="#a74626"/>
    {Array.from({length: 14}, (_, i) => <g key={i} transform={`translate(${71*cos(i*PI/7)} ${49*sin(i*PI/7)})`}>
      <rect x="-16" y="-16" width="32" height="46" rx="15" fill="#de7929" stroke="#843b26" strokeWidth="3"/>
      <circle r="16" fill="#ffc358" stroke="none"/>
    </g>)}
    <ellipse rx="79" ry="54" fill="#f4a333" stroke="#ffe19b"/>
    <g transform="scale(1 .68)" stroke="#ac5123" fill="#ffd270">
      {Array.from({length: 8}, (_, i) => <path key={i} transform={`rotate(${45*i})`} d="M0 -8Q-34 -51 0 -67Q34 -51 0 -8Z"/>)}
      <circle r="21" fill="#e66531"/><circle r="10" fill="#ffe584" stroke="none"/>
    </g>
  </g>
}

export function Turtle({ t, show, step, sad, mom = false, feet = 0 }: { t: number; show: number; step: number; sad?: boolean; mom?: boolean; feet?: number }) {
  const green = mom ? '#52c799' : '#a2e557'
  return <g {...edge}>
    {sides.map(s => <g key={s} transform={`translate(${s * 44} 42) rotate(${s * step * 60})`}>
      {feet > 0 && <rect x="-13" y="-2" width="26" height={28 + feet*34} rx="12" fill={green}/>}
      <ellipse cy={23+feet*34} rx={22+feet*6} ry="17" fill={green}/>
      <path transform={`translate(0 ${feet*34})`} d="M-6 31v7M5 31v7" strokeWidth="3"/>
    </g>)}
    {mom ? <ellipse rx="85" ry="71" fill="#198b74"/> : <Cake/>}
    {show > 0 && <g transform={`translate(0 ${44*(1-show) + 3*sin(4*t)}) scale(${show})`}>
      {sides.map(s => <ellipse key={s} cx={s * 72} cy={27 + 12*sin(8*t)*s} rx="25" ry="15" fill={green}/>)}
      <ellipse cy="25" rx="52" ry="46" fill="#ffe695"/>
      <path d="M-35 34H35M-25 52H25" stroke="#e9ab4d"/>
      <ellipse cy="-21" rx="73" ry="58" fill={green}/>
      {mom && <path d="M-2 -75Q-55 -120 -46 -66Q-39 -50 -2 -75Q47 -40 43 -86Q38 -110 -2 -75" fill="#ff719a"/>}
      <g transform="translate(0 -32) scale(.73)"><Eyes look={mom ? -6 : 5*sin(2*t)} blink={t%2.7 > 2.54} small lift={0}/></g>
      {sad ? <g>
        <path d="M-15 13Q0 -7 15 13" fill="none"/>
        {sides.map(s => <path key={s} d="M0 0Q-20 28 0 27Q20 28 0 0" fill="#74e5ff" strokeWidth="2"
          transform={`translate(${s*36} ${-15+((t*62+s*10)%45)})`}/>)}
      </g> : <path d="M-23 -7Q0 2 23 -7Q0 38 -23 -7Z" fill="#fe6578"/>}
    </g>}
  </g>
}

export function Cloud() {
  return <path d="M-143 17C-193 -8 -149 -63 -101 -46C-97 -132 23 -125 31 -72C79 -121 140 -75 118 -43C199 -48 192 21 141 24Z"
    fill="#fffafa" stroke="#d7ddff" strokeWidth="8"/>
}

function Lantern({ t }: { t: number }) {
  return <g transform={`rotate(${sin(t*2)*5})`}>
    <path d="M0 0v137" stroke="#773653" strokeWidth="5"/>
    <ellipse cy="82" rx="39" ry="42" fill="#ff5846" stroke="#802b44" strokeWidth="4"/>
    <ellipse cy="82" rx="25" ry="42" fill="#ff9b40"/><ellipse cy="82" rx="12" ry="42" fill="#ffda70"/>
    <path d="M-16 41H16M-16 123H16M0 137V168" stroke="#ffcd5d" strokeWidth="10"/>
  </g>
}

export function Night({ t, p }: { t: number; p: Pose }) {
  const id = useId()
  return <>
    <defs>
      <linearGradient id={id} x2="0" y2="1">
        <stop stopColor="#17205b"/><stop offset=".5" stopColor="#966bc6"/><stop offset="1" stopColor="#ffb594"/>
      </linearGradient>
      <radialGradient id={id+'m'}><stop offset=".54" stopColor="#fff6bb"/><stop offset=".56" stopColor="#ffd89c" stopOpacity=".45"/><stop offset="1" stopColor="#ffc480" stopOpacity="0"/></radialGradient>
    </defs>
    <rect width="800" height="450" fill={`url(#${id})`}/>
    {Array.from({length: 47}, (_, i) => <path key={i} fill="#fff9cd"
      transform={`translate(${i*173%810} ${(i*89)%278+12}) scale(${.35 + .28*sin(t*3+i)})`} d="M0 -10L3 -3L10 0L3 3L0 10L-3 3L-10 0L-3 -3Z"/>)}
    <g transform={`translate(${p.kitchen ? 404 : 639} ${102 + (p.page === 'moon' ? 149*(1-p.at(0,2.3)) : 0)})`}>
      <circle r="145" fill={`url(#${id}m)`}/>
      <path d="M-51 -14A54 54 0 0 1 26 -45" stroke="#fffdf2" strokeWidth="7" fill="none" strokeLinecap="round"/>
      <g fill="#e8b26c55"><circle cx="32" cy="25" r="12"/><circle cx="45" r="8"/><circle cx="12" cy="39" r="7"/></g>
    </g>
    <g transform={`translate(0 ${p.up*295})`}>
      <path d="M0 221L110 119L206 227L295 141L457 254L678 149L800 200V450H0Z" fill="#514987"/>
      <path d="M0 242Q117 144 292 266Q468 153 592 263Q723 181 800 211V450H0Z" fill="#333361"/>
      {p.kitchen ? <>
        {sides.map(s => <g key={s} transform={`translate(${400+348*s} 0)`}>
          <rect x="-36" width="72" height="348" fill="#622e48"/><rect x="-25" width="15" height="348" fill="#9e4753"/>
          <g transform={`translate(${-75*s} -18)`}><Lantern t={t*s}/></g>
        </g>)}
        <path d="M0 271H800V450H0Z" fill="#b36257"/>
        <path d="M0 301H800M0 355H800M0 429H800" stroke="#713f55" strokeWidth="6"/>
        {Array.from({length: 13},(_,i) => <path key={i} d={`M${i*74-42} 272l${(i-6)*42} 180`} stroke="#814753" strokeWidth="3"/>)}
        <path d="M0 0H800V17Q400 46 0 17Z" fill="#622e48"/>
      </> : <>
        <path d="M0 274Q236 234 334 277T800 257V450H0" fill="#bb805c"/>
        <g opacity={p.wet}>
          <rect y="277" width="800" height="180" fill="#2882aa"/>
          {Array.from({length: 24},(_,i) => <path key={i} d={`M${(i*167+38*t)%900-110} ${291+i*37%160}q30 -6 61 0`} stroke="#8defec" strokeWidth="5" strokeLinecap="round" fill="none"/>)}
        </g>
        <path d="M0 258Q104 207 257 304Q439 363 292 450H0M800 219Q541 186 600 272Q652 346 800 302Z" fill="#39866b" stroke="#8fce7d" strokeWidth="12"/>
        {sides.map(s => <g key={s} transform={`translate(${400+s*370} ${s>0 ? 241 : 335})`}>
          <path d="M0 0Q12 -92 -19 -172" stroke="#38264c" strokeWidth="24" fill="none"/>
          {[0,1,2,3].map(i => <circle key={i} cx={sin(i*2)*53} cy={-142 - 34*cos(i*2)} r="53" fill={i%2 ? '#196365' : '#207571'}/>)}
          <g transform="translate(-18 -162) scale(.72)"><Lantern t={t}/></g>
        </g>)}
      </>}
    </g>
    {p.up > 0 && [0,1,2,3].map(i => <g key={i} opacity={.55*p.up} transform={`translate(${(i*293 - t*17 + 1120)%1120-160} ${120+i*94}) scale(.76)`}><Cloud/></g>)}
  </>
}
