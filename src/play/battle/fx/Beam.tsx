import { nth, type FxProps } from './parts'

/** 光束：招式的 icon 在出招的人身前亮起來，射出一道光（水系就是水柱），一路伸到對手身上，命中後再撐一下才收 */
export default function Beam({ hero }: FxProps) {
  return <>
    <div className="beam-ray" />
    {[0, 1, 2].map((k) => <i key={k} className="beam-pulse" style={nth(k)} />)}
    <div className="beam-muzzle duel-icon">{hero.icon}</div>
  </>
}
