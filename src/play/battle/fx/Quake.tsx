import { nth, type FxProps } from './parts'

/** 地震：出招的人一跺腳，地上裂開一道縫，腳印（招式的 icon）沿著地面一個接一個蓋過去，最後一個剛好踩在對手腳下 */
export default function Quake({ hero }: FxProps) {
  return <>
    <svg className="quake-crack" viewBox="0 0 100 10" preserveAspectRatio="none">
      <path className="halo" d="M0 5L9 2L17 8L28 3L37 7L49 2L60 8L71 3L82 7L91 3L100 5" />
      <path d="M0 5L9 2L17 8L28 3L37 7L49 2L60 8L71 3L82 7L91 3L100 5" />
    </svg>
    {[1, 2, 3].map((k) => (
      <div key={k} className="quake-step" style={nth(k)}>
        <i />
        <span>{hero.icon}</span>
      </div>
    ))}
  </>
}
