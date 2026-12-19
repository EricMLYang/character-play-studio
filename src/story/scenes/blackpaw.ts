import {storyFilm} from '../films/storyFilm'

// 腳步、落地和燈光都跟著畫面，兩盞燈分開響。
export default storyFilm('blackpaw',{
  dawn:[[.45,'whoosh'],[1.3,'tap'],[2.1,'tap'],[3.7,'slide'],[4.4,'blip']],
  spot:[[.6,'blip'],[1.7,'tap'],[2.7,'tap'],[4.3,'boing']],
  name:[[.7,'bubble'],[2,'blip'],[3.4,'clink'],[4.9,'tap']],
  'copy:跳':[[2.2,'boing'],[3.2,'tap'],[3.6,'boing'],[4.9,'bonk'],[5.4,'boing'],[6.9,'plop']],
  'copy:跑':[[2.2,'whoosh'],[3.1,'tap'],[4.2,'tap'],[5.5,'slide'],[6.3,'blip']],
  race:[[.4,'whoosh'],[1.7,'tap'],[2.3,'tap'],[3.3,'boing'],[4.1,'plop'],[5.1,'bubble']],
  plan:[[.9,'blip'],[2.2,'tap'],[3.1,'tap'],[4.1,'tap'],[5,'clink']],
  'hide:蝶':[[1.1,'blip'],[2.5,'whoosh'],[3.4,'tap'],[5.05,'achoo'],[6.2,'slide']],
  'hide:雲':[[1,'bubble'],[2.2,'whoosh'],[3.7,'poof'],[5.2,'blip']],
  alone:[[.3,'whoosh'],[1.6,'tap'],[2.9,'slide'],[4.3,'deflate']],
  night:[[1.2,'bubble'],[2.5,'blip'],[4.5,'blip']],
  'find:星':[[1,'clink'],[2.8,'clink'],[3.9,'clink'],[5,'clink'],[6.2,'deflate']],
  'find:燈':[[.65,'slide'],[2.75,'clink'],[3.7,'whoosh'],[4.8,'boing'],[5.6,'tap']],
  switch:[[.7,'slide'],[2.7,'clink'],[3.5,'tap'],[4.6,'tap']],
  double:[[1.1,'slide'],[2.4,'clink'],[3.2,'poof'],[4.2,'boing'],[5.2,'tap']],
  'friends:笑':[[2.8,'blip'],[3.6,'boing'],[4.4,'boing'],[5.2,'boing'],[6.4,'cheer']],
  'friends:睡':[[2.7,'slide'],[3.4,'plop'],[4.6,'bubble'],[6.4,'bubble']],
  'friends:飛':[[2.5,'whoosh'],[3.4,'clink'],[4.7,'whoosh'],[5.8,'bonk'],[6.7,'cheer']],
})
