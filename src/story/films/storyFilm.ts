import { storyById, isChoice, beatOf } from '../../../shared/stories.mjs'
import type { Cue, Clip } from '../../anim/clip'
import { scene } from '../scene'
import type { Scenes } from '../scenes'

type Sound = Extract<Cue, {sfx:string}>['sfx']
export function storyFilm(id: NonNullable<Clip['film']>['id'], marks: Record<string,[number,Sound][]>) {
  const scenes: Scenes = {}
  function add(beat:string, text:string, hint?:string) {
    scenes[beat]=scene({
      film:{id,beat,hint}, duration:hint?8:6.2,
      bg:{top:'#704399',bottom:'#f9d797',floor:'#cd654e'},actors:[],moves:[],
      cues:[{at:hint?2.9:.46,say:text}, ...marks[beat].map(([at,sfx])=>({at,sfx}))],
    })
  }
  for(const page of storyById(id)!.pages){
    if(isChoice(page))for(const o of page.options)add(beatOf(page,o),o.text,o.hint)
    else add(page.id,page.text)
  }
  return scenes
}
