import { stations } from '../content'
import { lessonProgress } from '../lib/progress'
import { reviewList } from '../lib/review'
import { useStore } from '../lib/store'
import { PARTS, type Lesson } from '../lib/types'
import { Big, go, Ja, Tara } from '../ui/parts'
import { Frame, PART_NAME } from './Frame'
export function Stamp({ lesson }: { lesson: Lesson }) {
  const { events } = useStore(), p = lessonProgress(lesson.id, events), next = stations[lesson.number], list = reviewList(events), left = PARTS.filter(x => !p.done.includes(x))
  if (!p.stamped) return <Frame number={lesson.number} part="stamp" turn="no" action={<Big onClick={() => go(`lesson-${lesson.number}-${p.next ?? 'vocabulary'}`)}>Continue</Big>}><div className="stamp big off" aria-hidden="true"><span lang="ja">済</span></div><Tara>Finish the {PARTS.length} parts to get this stamp. {left.length} {left.length === 1 ? 'part is' : 'parts are'} left.</Tara></Frame>
  return <Frame number={lesson.number} part="stamp" turn="stamp" top action={left.length ? <Big onClick={() => go(`lesson-${lesson.number}-${left[0]}`)}>Go back to {PART_NAME[left[0]].toLowerCase()}</Big> : <Big onClick={() => go('today')}>Back to today</Big>}>
    <div className="stamp big" role="img" aria-label="Lesson stamp"><span lang="ja">済</span></div><Tara>{left.length ? 'You have the stamp. A few parts are still open.' : 'Ayos! Lesson done.'} Next station: <Ja>{next.kana}</Ja>.</Tara>
    <dl className="scores">{PARTS.map(x => <div key={x}><dt>{PART_NAME[x]}</dt><dd>{p.scores[x] ? `${p.scores[x]!.right} of ${p.scores[x]!.total}` : p.done.includes(x) ? 'Done' : 'Not yet'}</dd></div>)}</dl>
    {list.length > 0 && <Tara>{list.length === 1 ? '1 missed item' : `${list.length} missed items`} will come back. The first is due {list[0].due.toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}.</Tara>}
  </Frame>
}
