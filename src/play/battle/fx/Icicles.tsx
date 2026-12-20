/** 地面三連冰柱：不飛東西，冰柱沿著地面一根比一根高、一根比一根晚地冒出來 */
export default function Icicles() {
  return <>
    {[0, 1, 2].map((i) => <span key={i} className={`icicle ice${i}`}>❄</span>)}
  </>
}
