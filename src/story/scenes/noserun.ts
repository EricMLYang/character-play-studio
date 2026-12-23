import {storyFilm} from '../films/storyFilm'

// 音效對準 NoseRun.tsx 裡的動作：花湊過來、打噴嚏、鼻子長腳、起跳與落地、鼻子貼回去
export default storyFilm('noserun',{
  'garden':[[1.3,'slide'],[2.55,'blip'],[3.2,'hic'],[5,'boing'],[5.75,'plop']],
  'sneeze':[[.8,'slide'],[1.9,'achoo'],[2.2,'whoosh'],[3.3,'plop']],
  'feet':[[1.8,'tap'],[2.3,'tap'],[3.6,'boing'],[4.55,'plop']],
  'race:跑':[[2.1,'slide'],[2.6,'tap'],[3,'tap'],[3.4,'tap'],[3.8,'tap'],[4.4,'bonk'],[4.7,'poof'],[5.6,'plop']],
  'race:跳':[[2.2,'boing'],[3.55,'whoosh'],[4.9,'plop'],[5.3,'hic']],
  'stop':[[1.5,'slide'],[2.4,'plop'],[3.3,'bubble']],
  'bait:辣':[[1.6,'whoosh'],[2.3,'gulp'],[3.4,'rumble'],[3.75,'whoosh'],[4.2,'poof'],[5.5,'deflate']],
  'bait:花':[[2.3,'blip'],[3.3,'slide'],[4.4,'hic']],
  'lost':[[1.3,'bubble'],[3.1,'plop'],[4.2,'bubble']],
  'boat':[[1.3,'boing'],[2.2,'splash'],[2.45,'boing'],[3.1,'plop'],[3.45,'boing'],[4.1,'plop'],[4.65,'boing'],[5.3,'plop']],
  'paddle:喝':[[2.2,'gulp'],[3,'gulp'],[3.8,'gulp'],[5.2,'hic'],[6.3,'deflate']],
  'paddle:接':[[2.3,'whoosh'],[4.25,'plop'],[4.65,'boing'],[5,'cheer'],[5.75,'boing'],[6.4,'plop']],
  'kiss':[[1,'blip'],[1.6,'boing'],[2.3,'plop'],[3.1,'blip'],[3.4,'boing'],[4.1,'plop'],[5,'boing'],[5.7,'plop']],
  'home':[[1.5,'boing'],[2,'whoosh'],[3.5,'plop'],[3.8,'boing']],
  'wrong':[[1.2,'bonk'],[1.6,'hic'],[3,'toot'],[4.45,'deflate']],
  'new:耳':[[2.1,'slide'],[3.45,'plop'],[3.7,'blip'],[4.25,'boing'],[4.9,'plop'],[5.45,'boing'],[6.1,'plop']],
  'new:腳':[[2.1,'slide'],[3.45,'plop'],[3.9,'rumble'],[5.1,'achoo'],[6.5,'deflate']],
  'new:頭':[[2.1,'slide'],[3.45,'poof'],[3.6,'boing'],[4.3,'plop'],[4.85,'poof'],[5,'boing'],[5.7,'plop']],
})
