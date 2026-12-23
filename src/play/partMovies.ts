import type { Clip, Move, Fx } from '../anim/clip'
import { scene } from '../story/scene'
import { act, actor, move, sound, swap } from '../story/stageMoves'

// 故事屋的 160 × 90 舞台。每一段都能單獨重播，換部首不用等上一段演完。
const sets: Record<string, Clip['bg']> = {
  climbgoat: { top: '#302452', bottom: '#b49be8', floor: '#7362a3', scenery: 'night' },
  hippo: { top: '#65caf7', bottom: '#fff5c2', floor: '#ffcf85', scenery: 'ocean' },
  sleepanda: { top: '#ffb8ae', bottom: '#fff5bd', floor: '#9ac86c', scenery: 'hills' },
}
const heroPose = (hero: string, pose: string) => 'hero:' + hero + '/' + pose

export function partMovie(hero: string, base: string, char: string, again: boolean, preview?: { pose: string; icon: string }): Clip {
  const cast = [actor('star', heroPose(hero, preview?.pose ?? 'ponder'), 48, 60, 39)]
  cast[0].pivot = 'center'
  const moves: Move[] = []
  const fx: Fx[] = []
  const cues: Clip['cues'] = []
  const camera: Clip['camera'] = []
  const lights: Clip['lights'] = []
  const add = (id: string, art: string, x: number, y: number, size: number, at = 0) => {
    cast.push({ ...actor(id, art, x, y, size, at > 0), pivot: 'center', float: y < 48 })
    if (at) moves.push(act(at, id, 'pop', .32))
  }
  const pose = (at: number, name: string) => moves.push(swap(at, 'star', heroPose(hero, name)))
  const hit = (at: number, id: string, kind: Fx['kind'], noise: Parameters<typeof sound>[1], emoji = '✨') => {
    fx.push({ at, actor: id, kind, emoji, n: kind === 'burst' ? 6 : 1 })
    cues.push(sound(at, noise))
  }
  const close = (at: number, x: number, y: number) => camera.push({ at, do: 'punch', dur: .86, amount: .19, to: { x, y } })
  // 笑點在主角身上的那幾段：推近以後停在那裡，等他選下一個
  const stay = (at: number, x: number, y: number) => camera.push({ at, do: 'zoom', dur: .5, amount: 1.6, to: { x, y } })
  const moon = () => add('moon', 'prop:moon-happy', 111, 34, 31)
  const hop = (at: number, height = 9) => act(at, 'star', 'hop', .56, height)
  const roll = (at: number, id: string, dur: number) => act(at, id, 'spin', dur)
  if (preview) {
    add('clue', preview.icon, 91, 45, 24, .12)
    moves.push(act(.1, 'star', 'shake', .8, 1.4), act(.42, 'clue', 'bounce', 1.6, 11), hop(1))
  } else if (!char) {
    const props: Record<string, string> = { 反: 'prop:moon-happy', 登: 'prop:cloud-sleep', 良: 'prop:dk-wave', 少: 'prop:sand-pile', 叚: 'prop:magic-hat', 工: 'prop:cloud-happy' }
    add('prop', props[base], 109, base === '少' ? 66 : 39, 36)
    pose(.1, hero === 'climbgoat' ? 'hungry' : hero === 'hippo' ? 'sit-look' : 'sneak')
    moves.push(act(.4, 'prop', 'bounce', 1.8, 7), hop(2), act(3, 'star', 'tilt', .75, 14))
    pose(2, 'surprised')
    pose(3, 'point')
    hit(2, 'star', 'sweat', 'boing')
  } else if (char === '飯') {
    moon()
    pose(.1, 'chew')
    add('rice', '🍙', 70, 59, 18, .3)
    moves.push(move(.85, 'rice', 53, 56, .48), act(1.2, 'rice', 'vanish', .18), act(1.5, 'star', 'squash', .6, .3))
    pose(2.1, 'bleat')
    hit(2.1, 'star', 'puff', 'hic')
    for (let i = 0; i < 3; i++) {
      const id = 'grain' + i
      add(id, 'prop:rice-grain', 57, 54, 9, 2.1 + i * .14)
      moves.push(move(2.22 + i * .14, id, 102 + i * 8, 40 - (i % 2) * 9, .68, 13))
      if (again) moves.push(act(3.6, id, 'vanish', .15))
    }
    moves.push(swap(3, 'moon', 'prop:moon-shock'), act(3, 'moon', 'shake', .55, 1.4))
    close(3, 110, 34)
    cues.push(sound(3, 'plop'))
    if (again) {
      hit(3.5, 'moon', 'puff', 'achoo')
      moves.push(move(3.5, 'rice', 110, 34, .01), act(3.6, 'rice', 'pop', .2), move(3.8, 'rice', 50, 56, .6, 12), act(4.4, 'rice', 'vanish', .15))
      pose(4.4, 'full')
      cues.push(sound(4.45, 'gulp'))
    }
  } else if (char === '板') {
    moon()
    add('rock', 'prop:rock', 70, 73, 16)
    add('board', 'prop:log', 70, 63, 27)
    moves.push(act(.05, 'board', 'stretchTo', .2, 2.6), move(.35, 'star', 49, 46, .85, 13), act(1.2, 'board', 'rotateTo', .38, -17))
    pose(.4, 'jump')
    pose(1.2, 'perch')
    add('weight', 'prop:rock', 95, 10, 21, 1.3)
    moves.push(move(1.65, 'weight', 95, 57, .48), act(2.1, 'board', 'rotateTo', .2, 15),
      move(2.2, 'star', again ? 111 : 90, again ? 16 : 36, 1.1, again ? 7 : 16), act(2.25, 'star', 'scaleTo', .55, .68))
    pose(2.2, 'surprised')
    hit(2.1, 'board', 'puff', 'boing')
    if (again) moves.push(roll(2.2, 'star', 1.1))
    pose(3.3, again ? 'perch' : 'chew')
    moves.push(swap(3.3, 'moon', 'prop:moon-shock'), act(3.3, 'moon', 'shake', .4, 1))
    hit(3.3, 'moon', 'burst', 'bonk', again ? '⭐' : '💕')
    close(3.4, 103, 30)
  } else if (char === '燈') {
    moon()
    lights.push({ at: .1, dur: .45, level: .82 }, { at: 2, dur: .18, level: 0 })
    add('lamp', 'prop:lamp', 77, 61, 22, 1.3)
    cast[cast.length - 1].top = true
    hit(2, 'lamp', 'burst', 'clink')
    pose(2.1, 'surprised')
    if (again) {
      add('twin', 'prop:lamp', 77, 61, 15, 2.1)
      for (const lamp of cast.slice(-2)) lamp.float = true
      moves.push(act(2.2, 'lamp', 'scaleTo', .5, .7))
      moves.push(move(2.3, 'lamp', 41, 38, .75, 14), move(2.6, 'twin', 55, 38, .75, 14))
      hit(3.35, 'star', 'burst', 'boing', '💡')
      pose(3.35, 'surprised')
      close(3.4, 48, 48)
    } else {
      add('dinner', '🍙', 110, 63, 22, 1)
      moves.push(move(2.3, 'dinner', 111, 39, .65), act(3, 'dinner', 'vanish', .2), swap(3, 'moon', 'prop:moon-bite-happy'), hop(3.3))
      cues.push(sound(3, 'gulp'))
      pose(3.3, 'angry')
      close(3.35, 110, 36)
    }
  } else if (char === '橙') {
    moon()
    add('fruit', '🍊', 137, 67, 25, .3)
    moves.push(move(.7, 'fruit', 65, 62, 1.4), roll(.7, 'fruit', 1.4))
    pose(.6, 'drool')
    if (again) {
      pose(2.1, 'headbutt')
      moves.push(move(2.2, 'fruit', 78, 32, 1.3, 12), roll(2.2, 'fruit', 1.3), swap(3.45, 'moon', 'prop:moon-shock'))
      hit(2.2, 'fruit', 'puff', 'whoosh')
      hit(3.55, 'fruit', 'burst', 'clink')
      pose(3.55, 'ponder')
    } else {
      pose(2.1, 'chew')
      moves.push(act(2.1, 'fruit', 'vanish', .35), act(2.55, 'star', 'shake', .55, 1.2),
        move(3.1, 'star', 114, 60, 1.3, 6), { ...roll(3.1, 'star', 1.3), times: 2 })
      pose(2.5, 'sour')
      hit(2.5, 'star', 'sweat', 'gulp')
      pose(4.4, 'dizzy')
      hit(4.4, 'star', 'dizzy', 'bonk')
    }
  } else if (char === '狼') {
    add('wolf', 'prop:wolf-howl', 112, 60, 37, .3)
    add('bucket', 'prop:bucket', 122, 70, 19)
    pose(.2, 'float')
    if (!again) {
      moves.push(swap(1.8, 'wolf', 'prop:wolf-blow'), move(2.45, 'star', 37, 33, 1.15, 10),
        roll(2.45, 'star', 1.15), move(3.7, 'star', 49, 61, .65))
      fx.push({ at: 2, kind: 'blow', actor: 'wolf', target: 'star', dur: 1 })
      cues.push(sound(2, 'whoosh'))
      pose(2.45, 'fly')
      pose(4.35, 'flat')
      hit(4.35, 'star', 'puff', 'plop')
    } else {
      pose(.8, 'blow')
      fx.push({ at: 1.2, kind: 'blow', actor: 'star', target: 'wolf', dur: 1 })
      moves.push(move(1.8, 'wolf', 122, 52, 1.25, 32), roll(1.8, 'wolf', 1.25),
        act(2.1, 'wolf', 'scaleTo', .9, .55), act(3.05, 'bucket', 'bounce', .7, 5), act(3.1, 'wolf', 'tilt', .5, 16))
      cues.push(sound(1.3, 'whoosh'))
      hit(3.05, 'bucket', 'burst', 'bonk')
      pose(3.2, 'giggle')
      close(3.25, 118, 55)
    }
  } else if (char === '浪') {
    add('crab', 'prop:crab-walk', 105, 65, 22)
    add('wave', 'prop:dk-wave', 173, 63, 50)
    // 浪在背後，才看得出來是誰騎誰。
    cast.unshift(cast.pop()!)
    const top = again ? 'star' : 'crab'
    const bottom = again ? 'crab' : 'star'
    const x = again ? 105 : 48
    const y = again ? 32 : 34
    pose(.1, 'float')
    moves.push(move(.6, 'wave', x, 61, 1.9), move(1.35, top, x, y, 1.15, 21), move(1.35, bottom, x, 56, 1.15))
    cues.push(sound(.7, 'splash'), sound(1.35, 'boing'))
    pose(2.5, again ? 'ride' : 'surprised')
    hit(2.48, bottom, 'sweat', 'plop')
    for (const id of [top, bottom, 'wave']) {
      const h = id === top ? y : id === bottom ? 56 : 61
      moves.push(move(2.55, id, again ? 50 : 107, h, 1.28, 12), move(3.83, id, 82, h, .95, 7))
    }
    hit(3.8, 'wave', 'burst', 'splash', '💦')
    pose(4.65, 'giggle')
  } else if (char === '沙') {
    add('bucket', 'prop:bucket', 116, 63, 30)
    add('sand', 'prop:sand-pile', 48, 74, 40)
    pose(.1, 'sit-sulk')
    if (again) {
      moves.push(move(.6, 'bucket', 54, 20, 1.2, 6), act(1.75, 'bucket', 'rotateTo', .4, 160),
        act(2.15, 'sand', 'scaleTo', 1, 1.56), move(2.15, 'sand', 48, 60, 1), move(2.4, 'bucket', 105, 65, 1.1))
      fx.push({ at: 2, kind: 'rain', emoji: '🟡', x: 49, y: 26, n: 11, dur: 1 })
      pose(2.3, 'gape')
      cues.push(sound(2.1, 'rumble'))
      add('nose', '🐽', 48, 51, 14, 3.25)
      hit(3.4, 'nose', 'puff', 'hic')
      close(3.45, 48, 52)
    } else {
      moves.push(act(1.6, 'star', 'shake', 1.3, 2.4), act(2.6, 'sand', 'vanish', 1))
      pose(1.6, 'sit-yell')
      for (let i = 0; i < 5; i++) {
        const id = 'clod' + i
        const at = 2.55 + .2 * i
        add(id, 'prop:sand-pile', 60, 70, 13, at)
        moves.push(move(at, id, 116, 59, .8, 37), act(at + .8, id, 'vanish', .14))
        cues.push(sound(at + .8, 'plop'))
      }
      add('heap', 'prop:sand-pile', 116, 52, 24, 4.1)
      pose(4.2, 'smug')
    }
  } else if (char === '秒') {
    add('clock', 'prop:alarm-clock', 112, 57, 32)
    add('sand', 'prop:sand-pile', 48, 76, 29)
    cast.unshift(cast.pop()!)
    pose(.1, 'sit-yell')
    const launch = again ? 1.25 : 3.55
    for (const at of again ? [.6] : [1.7, 2.65]) {
      moves.push(act(at, 'clock', 'hop', .5, 8), act(at, 'star', 'squash', .55, .32))
      cues.push(sound(at, 'tap'))
    }
    add('gas', 'prop:fart-cloud', 48, 68, 22, launch)
    moves.push(move(launch, 'star', 49, -26, .78), act(launch + .55, 'gas', 'vanish', .35))
    pose(launch, 'fly')
    hit(launch, 'sand', 'puff', 'deflate')
    if (again) {
      moves.push(move(2.65, 'star', 48, 58, .7), act(3.35, 'star', 'squash', .4, .42))
      pose(3.35, 'flat')
      hit(3.35, 'star', 'dizzy', 'bonk')
      camera.push({ at: 3.35, dur: .32, do: 'shake', amount: 1.2 })
    } else {
      // 從雲端倒掛探頭，停在孩子還看得到河馬的畫面等下一次選字。
      moves.push(act(4.4, 'clock', 'shake', .6, 2), act(4.45, 'star', 'rotateTo', .3, 180),
        move(4.8, 'star', 68, 24, .64))
      pose(4.65, 'peek')
      cues.push(sound(5.25, 'blip'))
    }
  } else if (char === '蝦') {
    add('shrimp', 'prop:shrimp', 113, 64, 15)
    cast[1].float = true
    pose(.1, 'sneak')
    if (again) {
      add('twin', 'prop:shrimp', 140, 63, 10, 1)
      cast[2].float = true
      moves.push(move(.3, 'shrimp', 124, 60, .65, 9), act(1.3, 'shrimp', 'scaleTo', .6, .65),
        move(1.55, 'shrimp', 42, 48, 1.2, 26), move(1.83, 'twin', 54, 48, 1.2, 22))
      pose(1, 'scared')
      cues.push(sound(1.55, 'boing'), sound(1.83, 'boing'))
    } else {
      moves.push(act(.6, 'shrimp', 'bounce', .95, 9), move(1.85, 'shrimp', 49, 63, 1.15, 32), act(1.85, 'shrimp', 'rotateTo', 1.15, 450), act(2, 'shrimp', 'stretchTo', .75, .55))
      cues.push(sound(1.85, 'boing'))
    }
    pose(3, 'smug')
    hit(3, 'star', 'burst', 'clink')
    stay(3.1, 42, 62)
  } else if (char === '假') {
    add('nose', 'prop:carrot-nose', 110, 53, 14)
    moves.push(move(.7, 'nose', 39, 58, .97, 12), act(1.73, 'star', 'shake', .7, 1.1),
      move(2.5, 'nose', 126, 53, .65, 12), roll(2.5, 'nose', .65))
    pose(.1, 'reach')
    pose(1.7, 'sour')
    pose(2.45, 'sneeze')
    hit(2.5, 'star', 'puff', 'achoo')
    if (again) {
      pose(3.18, 'back')
      moves.push(move(3.18, 'nose', 49, 71, .7, 12))
      hit(3.88, 'nose', 'burst', 'bonk')
      stay(3.9, 42, 66)
    } else pose(3.2, 'surprised')
  } else if (char === '紅') {
    add('bow', '🎀', 111, 52, 12)
    cast[1].float = true
    pose(.1, 'walk')
    moves.push(move(.35, 'star', 74, 60, 1.45), act(.35, 'star', 'bounce', 1.45, 5), move(1.85, 'bow', 74, 72, .72, 10))
    cues.push(sound(1.85, 'whoosh'))
    if (again) {
      moves.push(move(2.6, 'bow', 74, 52, 1), act(2.6, 'bow', 'scaleTo', 1, 2.7), act(3.34, 'star', 'vanish', .25))
      pose(2.55, 'scared')
      hit(3.65, 'bow', 'burst', 'poof')
    } else {
      pose(2.55, 'slip')
      moves.push(act(2.65, 'star', 'tilt', .62, 32), act(3.3, 'star', 'squash', .38, .27),
        move(3.1, 'bow', 87, 72, .2))
      pose(3.3, 'flat')
      hit(3.33, 'star', 'dizzy', 'bonk')
      stay(3.36, 74, 68)
    }
  } else if (char === '虹') {
    add('arc', 'prop:rainbow-arch', 86, 40, 100, .25)
    add('cloud', 'prop:cloud-sleep', 127, 28, 30)
    pose(.1, 'pounce')
    // 撲的那張臉朝左，他是往右爬上彩虹，要翻過來
    moves.push({ at: .1, actor: 'star', do: 'flip' }, { at: 2, actor: 'star', do: 'flip' }, move(.7, 'star', 102, 20, 1.25, 6), act(.65, 'star', 'scaleTo', .65, .68),
      move(2, 'star', 116, 65, 1.15), roll(2, 'star', 1.15))
    // 彩虹在熊貓的後面。
    cast.unshift(cast.splice(1, 1)[0])
    pose(2, 'ball')
    cues.push(sound(.7, 'boing'), sound(2, 'slide'))
    if (again) {
      moves.push(move(3.15, 'star', 124, 42, .5), move(3.65, 'star', 131, 61, .65), swap(3.65, 'cloud', 'prop:cloud-scared'))
      pose(4.3, 'dizzy')
      hit(3.65, 'cloud', 'burst', 'bonk')
    } else {
      moves.push(move(3.15, 'star', 131, 61, .8, 10), roll(3.15, 'star', .8))
      hit(3.95, 'star', 'puff', 'plop')
    }
  }
  // 這裡的戲都是主角在左、東西在右，自動取景常常只追其中一個，把另一個切掉。固定一個看得到兩邊的全景。
  camera.unshift({ at: 0, do: 'zoom', dur: .01, amount: 1.18, to: { x: 82, y: 30 } })
  return scene({ bg: sets[hero], duration: 6.2, actors: cast, moves, fx, camera, lights, cues })
}
