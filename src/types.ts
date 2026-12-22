export type Prompt = {
  char: string; formatted: string; hash: string; templateVersion: number; appliedFeedback: string[]; feedbackCount: number
  id?: string; provider?: string; requestedModel?: string | null; actualModel?: string | null
  generatedAt?: string; creativeAngle?: string; conceptZh?: string; stale?: boolean
}
export type Attempt = { id: string; char: string; at: string; prompt: Prompt; mediaFile?: string; failedAt?: string }
export type Media = {
  file: string; kind: 'video' | 'image'; addedAt: string
  review?: 'draft' | 'published' | 'paused'
  audioMode?: 'original' | 'narration'
  volume?: number
  prompt?: Prompt
  attemptId?: string
  feedbackCount?: number
}

export type Scene = 'rain' | 'fire' | 'glow' | 'grow' | 'fly' | 'bounce' | 'zap' | 'sparkle'

export type CharWord = { text: string; emoji?: string }

export type CharEntry = {
  char: string
  zhuyin: string
  meaning: string
  emoji: string
  /** 把字放回孩子已經會說的話裡：日 → 生日🎂、日出🌅。每個詞都含這個字。 */
  words?: CharWord[]
  concept: { object: string; morph: string; hook: string }
  /** 字卡背景小動畫用的分類（Viewer 的 Scene）；沒填就是 sparkle */
  scene?: Scene
  status: 'seed' | 'prompted' | 'live'
  priority: number
  media: Media[]
  feedback: { tags: string[]; at: string; mediaFile?: string }[]
  needsRedo?: boolean
  /** 孩子端隱藏。新加入的字預設隱藏，等家長確認教材備齊才開放。 */
  hidden?: boolean
  promptedAt?: string
  /** /api/library 只給摘要；全文用 getPrompt 取 */
  promptVersions?: Pick<Prompt, 'id' | 'provider' | 'conceptZh' | 'generatedAt'>[]
  activePromptId?: string
}

/** 小鎮居民：他描完的字。strokes 是他自己的筆跡，hanzi-writer 內部座標。 */
/** traces 是描過幾次（含憑記憶寫），blind 是其中憑記憶寫的幾次；小鎮長大看 blind（shared/domain.mjs 的 residentLevel） */
export type Resident = { traces: number; blind?: number; first: string; last: string; strokes: number[][] }

/**
 * 孩子的進度（data/progress.json）。新遊戲要記東西就在這裡加一個欄位，
 * 規則寫在 shared/domain.mjs，紀錄種類登記在 shared/play-events.mjs。
 */
export type Recall = { box: number; due: string; last: string; right: number; wrong: number }
export type Puzzle = { char: string; first: string; last: string; count: number; right: number; lastOk?: boolean }
export type BookLine = { char: string; first: string; last: string; count: number; right: number; mine?: boolean }

/** 故事屋：一本故事讀完幾遍、看過哪幾種結果（頁 id:字 → 第一次看到的時間） */
export type StoryLog = { completed?: string; first: string; last: string; count: number; seen: Record<string, string> }
/** 主角館一個名字的紀錄 */
export type NameLog = { first: string; last: string; count: number }

/** after 為原題之後的複習階段，origin 是原題時間。舊版立即題沒有選項。 */
export type StoryAnswer = {
  story: string
  char: string
  picked: string
  at: string
  cards?: string[]
  after?: 1 | 7
  origin?: string
  /** 過三關的考法（src/play/gateRules.ts）；2026-12-23 以前的都是聽音找字，沒有這一欄 */
  ask?: 'listen' | 'picture' | 'fill'
}

export type Progress = {
  battle?: { games:number; wins:number; words:Record<string,{ tries:number; first:number; last:string; picked:string }> }
  /** 檔案格式版本，伺服器載入時自動升級（server/progress.mjs） */
  version?: number
  watched: Record<string, { count: number; first?: string; last: string }>
  town?: Record<string, Resident>
  /** 魔法鍋（2026-10-24 拿掉）變出來過的字 → 第一次發現的時間；舊紀錄照樣算「找到牠的家」那顆星 */
  lab?: Record<string, string>
  /** 字火車：他自己組的詞 → 最後一次組的時間 */
  words?: Record<string, string>
  /** 餵大怪獸：每個字記住的程度（box 0–5）、下次該考的日子（台灣日期）、對錯次數 */
  recall?: Record<string, Recall>
  /** 詞語拼圖：拼好過的詞 → 補的是哪個字、第一次與最後一次拼好的時間、拼了幾次、幾次第一下就對 */
  puzzles?: Record<string, Puzzle>
  /** 指讀小書：讀過的句子 → 指的是哪個字、讀了幾次、幾次第一下就指對 */
  books?: Record<string, BookLine>
  /** 故事屋：哪一本（shared/stories.mjs 的 id）→ 讀完幾遍、看過哪幾種結果 */
  stories?: Record<string, StoryLog>
  /** 部首小劇場：演過的字與第一次看到的時間，不算答對 */
  partScenes?: Record<string, string>
  /** 冒險：哪一個冒險（shared/adventures.mjs 的 id）→ 劇情走到哪、拿過的徽章、從哪裡進來 */
  quests?: Record<string,import('../shared/adventures.mjs').QuestLog>
  familyLast?: string
  townLast?: string
  factory?: Record<string,{seen:number; free:number; writes:number; attempts:number; right:number; days:string[]}>
  /** 搞怪字研究所：開過幾次、玩過的日子、三種結果各幾次；first 是第一次完成操作的時間 */
  gags?: Record<string, { opens: number; days: string[]; counts: number[]; first?: string }>
  /** 故事後聽音找字，每題只留第一下，保留時間供跨日比較。 */
  storyRecall?: StoryAnswer[]
  /** 故事屋的過三關：過了幾次、家長放行幾次、最近一次的時間，以及那時一共讀完幾遍（從那裡再數下一次） */
  gate?: { passes: number; skips: number; last: string; reads: number }
  /** 主角館：哪一個名字（shared/names.mjs 的 id）→ 第一次與最後一次拼好的時間、拼了幾次 */
  names?: Record<string, NameLog>
  /** 部首家族：哪一家（shared/radicals.mjs 的 id）→ 他自己找到的家人 → 第一次找到的時間 */
  radicals?: Record<string, Record<string, string>>
  /** 魔法筆的合體：合出來的詞 → 最近一次合出來的時間（魔法世界裡一直住著它；三天內合過的先不再排、首頁站最近合的） */
  fused?: Record<string, string>
  /** 已經算過的事件編號（防離線重送重複算）；伺服器自己管，畫面只用來過濾還沒送出的紀錄 */
  completedEvents?: Record<string, { char: string; day: string }>
}

export type Library = {
  characters: CharEntry[]
  deletedCharacters?: { char: string; deletedAt: string }[]
  template: any
  progress: Progress
  /** 哪個字裡面有哪個字，以及那個部件佔的筆畫 */
  parts: Record<string, { char: string; strokes: number[]; role?: string }[]>
  queue: string[]
  production: { date: string; limit: number; queue: string[]; attempts: Attempt[] }
  pendingAttempts: Attempt[]
  cliProviders: { id: string; name: string; installed: boolean }[]
  /** 試玩伺服器（npm run play）：Studio 的寫入會被擋，存不下來 */
  sandbox?: boolean
}

export type DailyBatch = {
  date: string
  queue: string[]
  ready: string[]
  pending: string[]
  job: null | {
    active: boolean; date: string; provider: string; total: number; done: number
    current: string | null; startedAt: string; finishedAt?: string; cancelled?: boolean
    results: { char: string; ok: boolean; error?: string; conceptZh?: string }[]
  }
}
