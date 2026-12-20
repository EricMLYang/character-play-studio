/** 競技場的背景：黃昏的天空、星星、兩道探照燈、觀眾席和擂台。選角色和對戰共用 */
export default function Arena() {
  return (
    <svg className="duel-sky" viewBox="0 0 960 400" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="duel-dusk" x2="0" y2="1">
          <stop stopColor="#1e275e" /><stop offset=".55" stopColor="#8264c9" /><stop offset="1" stopColor="#ffae80" />
        </linearGradient>
        <pattern id="duel-crowd" width="62" height="34" patternUnits="userSpaceOnUse">
          <circle cx="10" cy="8" r="5" fill="#fff2a3" /><circle cx="42" cy="14" r="6" fill="#6ce4ff" /><circle cx="25" cy="28" r="5" fill="#ff9eaf" />
        </pattern>
      </defs>
      <rect width="960" height="400" fill="url(#duel-dusk)" />
      {/* 星星的位置用算的，每次都一樣 */}
      {Array.from({ length: 36 }, (_, i) => <circle key={i} cx={i * 197 % 960} cy={i * i * 11 % 205} r={1 + i % 3} fill="#fff" opacity=".68" />)}
      <path fill="#90e9ff30" d="M30 268L92 268 526 0H342ZM930 268H868L434 0H618Z" />
      <path fill="#39337b" d="M0 195Q480 320 960 195V400H0Z" />
      <path fill="url(#duel-crowd)" d="M0 206Q480 331 960 206V400H0Z" />
      <ellipse cx="480" cy="400" rx="646" ry="121" fill="#393575" stroke="#a090ea" strokeWidth="9" />
      <ellipse cx="480" cy="377" rx="390" ry="86" fill="none" stroke="#7365b7" strokeWidth="5" />
      <path d="M480 284V400M0 359H960" stroke="#7365b7" strokeWidth="5" />
    </svg>
  )
}
