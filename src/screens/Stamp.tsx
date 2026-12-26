import { stations } from '../content'
import { lessonProgress } from '../lib/progress'
import { reviewList } from '../lib/review'
import { useStore } from '../lib/store'
import { PARTS, type Lesson } from '../lib/types'
import { Big, End, Figure, go, Ja } from '../ui/parts'
import { Frame, PART_NAME } from './Frame'
export function Stamp({ lesson }: { lesson: Lesson }) {
  const { events } = useStore(), p = lessonProgress(lesson.id, events), next = stations[lesson.number], list = reviewList(events), left = PARTS.filter(x => !p.done.includes(x))
  if (!p.stamped) return <Frame number={lesson.number} part="stamp" action={<Big onClick={() => go(`lesson-${lesson.number}-${p.next ?? 'vocabulary'}`)}>Continue</Big>}><main className="finish"><div className="duo"><Figure mood="ask" /><span className="stamp big off" aria-hidden="true"><span lang="ja">済</span></span></div><h2>Your stamp is waiting</h2><p>{left.length === 1 ? '1 part is' : `${left.length} parts are`} left in this lesson.</p></main></Frame>
  return <Frame number={lesson.number} part="stamp" action={left.length ? <Big onClick={() => go(`lesson-${lesson.number}-${left[0]}`)}>Go back to {PART_NAME[left[0]].toLowerCase()}</Big> : <Big onClick={() => go('today')}>Back to Learn</Big>}>
    <End stamp title={left.length ? 'You have the stamp' : `Lesson ${lesson.number} complete`} stats={PARTS.map(x => [p.scores[x] ? `${p.scores[x]!.right} of ${p.scores[x]!.total}` : p.done.includes(x) ? 'Done' : 'Not yet', PART_NAME[x]])}
      note={<>{left.length > 0 && 'A few parts are still open. '}Next station: <Ja>{next.kana}</Ja>.{list.length > 0 && ` ${list.length === 1 ? '1 missed item' : `${list.length} missed items`} will come back. The first is due ${list[0].due.toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}.`}</>} /></Frame>
}
