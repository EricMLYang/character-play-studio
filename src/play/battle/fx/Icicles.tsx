import { nth } from './parts'

/** 地面三連冰柱：不飛東西，冰柱沿著地面一根比一根高、一根比一根晚地冒出來，最後一根剛好頂到對手 */
export default function Icicles() {
  return <>
    {[0, 1, 2].map((k) => <span key={k} className="icicle" style={nth(k)}>❄</span>)}
  </>
}
