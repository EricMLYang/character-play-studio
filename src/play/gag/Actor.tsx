import { Baby, Thunder } from '../EggStage'
import { eggPose } from '../eggMotion'
import { Mouse } from '../bonus/shows/cake'
import { Pig, type PigMood } from '../bonus/Pig'

const ink = '#352850'
const { sin } = Math
/** sleep 雷蛙和小老鼠會用（閉眼、張嘴呼吸）；hush（閉緊嘴巴忍著）、squint（亮到睜不開眼）只有雷蛙；
 * sad（八字眉、嘴角往下）只有小老鼠；mood 是小豬的臉 */
export function Actor({name,t,energy=0,sleep=false,hush=false,sad=false,squint=false,mood}: {name:'mouse'|'pig'|'frog'|'rex'; t:number; energy?:number; sleep?:boolean; hush?:boolean; sad?:boolean; squint?:boolean; mood?:PigMood}) {
  const age = energy ? .42 * energy : 10
  if (name==='mouse') return <Mouse t={t} crawl={0} run={0} nibble={energy} contact={0} sad={sad} nap={sleep}/>
  if (name==='pig') return <Pig t={t} char="" tapAge={10} hits={0} acting={{gasp:energy>.5,look:-4,stride:0,lift:energy,mood}}/>
  return <g stroke={ink} strokeWidth="5" strokeLinejoin="round" strokeLinecap="round">
    {name==='rex' ? <g transform={`scale(${1.17+energy*.16} 1.17)`}><Baby t={t} join={0}/></g> :
      <Thunder t={t} p={{...eggPose('',false,0),x:0,y:0,leap:energy,tilt:sin(t*6)*4}} fear={age < 1} sleep={sleep} hush={hush} squint={squint}/>}
  </g>
}
