import { nth, type FxProps } from './parts'

/** 音波：出招的人身前的 icon 每送出一圈就用力震一下，粗的弧形聲波越推越大，到對手面前跟角色一樣高，最後一圈剛好打到 */
export default function Sonic({ hero }: FxProps) {
  return <>
    {[0, 1, 2, 3].map((k) => <i key={k} className="sonic-ring" style={nth(k)} />)}
    <div className="sonic-source duel-icon">{hero.icon}</div>
  </>
}
