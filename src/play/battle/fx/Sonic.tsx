import { nth, type FxProps } from './parts'

/** 音波：出招的人身前的 icon 一震一震，一圈一圈的聲波往對手推過去，最後一圈剛好打到 */
export default function Sonic({ hero }: FxProps) {
  return <>
    {[0, 1, 2, 3].map((k) => <i key={k} className="sonic-ring" style={nth(k)} />)}
    <div className="sonic-source">{hero.icon}</div>
  </>
}
