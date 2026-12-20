import { Trail, type FxProps } from './parts'

/** 一箭穿三星：飛出去的是一支箭，沿路三顆星被箭依序穿過、亮一下 */
export default function Arrow({ hero }: FxProps) {
  return <>
    <Trail school={hero.school} />
    {[0, 1, 2].map((i) => <div key={i} className={`arrow-star star${i}`}>⭐</div>)}
    <div className="duel-shot">
      <svg viewBox="0 0 160 50">
        <path d="M5 24L0 6L29 15H112L105 4L156 25L105 46L112 35H29L0 44Z" fill="#ff9e25" stroke="#861745" strokeWidth="4" />
        <path d="M9 25H144" stroke="#fffda6" strokeWidth="7" />
      </svg>
    </div>
  </>
}
