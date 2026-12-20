import { Trail, type FxProps } from './parts'

/** 家族的預設特效：飛行物沿著家族的軌跡飛過去（旋風、葉片飛高一點，跟著弧線） */
export default function Shot({ hero }: FxProps) {
  return <>
    <Trail school={hero.school} />
    <div className="duel-shot">{hero.icon}</div>
  </>
}
