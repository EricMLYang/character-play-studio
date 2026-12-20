import { nth, Trail, type FxProps } from './parts'

/** 一箭穿三星：蓄力時三顆星掛在半空，箭直直飛過去，箭頭穿過一顆、那顆就炸開 */
export default function Arrow({ hero }: FxProps) {
  return <>
    <Trail school={hero.school} />
    {[1, 2, 3].map((k) => <div key={k} className="arrow-star" style={nth(k)}>⭐</div>)}
    <div className="duel-shot">
      <svg className="duel-icon" viewBox="0 0 160 50">
        <path d="M5 24L0 6L29 15H112L105 4L156 25L105 46L112 35H29L0 44Z" fill="#ff9e25" stroke="#861745" strokeWidth="4" />
        <path d="M9 25H144" stroke="#fffda6" strokeWidth="7" />
      </svg>
    </div>
  </>
}
