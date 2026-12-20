/** 一部番外篇：禮物上的名字、三幕各一句旁白 */
export type Extra = { title: string; lines: [string, string, string] }
export const EXTRAS: Record<string, Extra>
export const SHELF_VOICE:Record<'all'|'recent'|'hearts'|'last'|'gifts'|'like'|'unlike'|'resume'|'restart'|'missing'|'collection'|'ready'|'locked'|'empty'|'none'|'review'|'failed',string>
