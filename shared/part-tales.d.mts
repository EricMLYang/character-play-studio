export type PartOption = { char: string; part: string; line: string; extra: string }
export type PartFilm = { hero: string; title: string; cover: string; acts: { base: string; prompt: string; next: string; options: PartOption[] }[] }
export const PART_FILMS: PartFilm[]
export const PART_CHARS: string[]
export const PART_HINTS: Record<string, string>
export const PART_LINES: string[]
