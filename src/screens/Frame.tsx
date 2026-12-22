import type { ReactNode } from 'react'
import type { Lesson, Part } from '../lib/types'
import { PARTS } from '../lib/types'
import { lessonProgress } from '../lib/progress'
import { useStore } from '../lib/store'
import taraArt from '../art/tara.svg?url'
import { Chat, Icon, LessonNav, Scene, Sign } from '../ui/parts'

export const PART_NAME: Record<Part, string> = { vocabulary: 'Vocabulary', lesson: 'Lesson', reading: 'Reading', listening: 'Listening' }
export interface Step { name: string; on: boolean; go?: () => void }

/** The fixed lesson screen: scene, steps, chat, action, and the four parts at the bottom. */
export function Frame({ lesson, part, steps, children, action, turn, top }: { lesson: Lesson; part: Part | 'stamp'; steps?: Step[]; children: ReactNode; action?: ReactNode; turn: unknown; top?: boolean }) {
  const { events } = useStore(), p = lessonProgress(lesson.id, events)
  return <div className="lesson">
    <Scene number={lesson.number} menu="" title={<LessonNav number={lesson.number} to={n => part === 'stamp' ? `lesson-${n}` : `lesson-${n}-${part}`} />}><h1 className="hidden">Lesson {lesson.number}: {lesson.title}</h1><Sign number={lesson.number} /></Scene>
    <div className="steps">{steps?.map(s => <button key={s.name} type="button" aria-current={s.on ? 'step' : undefined} disabled={!s.go} onClick={s.go}>{s.name}</button>)}</div>
    <Chat turn={turn} top={top}>{children}</Chat>
    <div className="action">{action}</div>
    <nav className="stops" aria-label="At this stop"><h2>At this stop</h2>{PARTS.map(x => <a key={x} href={`#lesson-${lesson.number}-${x}`} aria-current={x === part ? 'page' : undefined} className={p.next === x ? 'next' : ''}>
      <Icon name={x} /><span>{PART_NAME[x]}</span>{p.done.includes(x) && <em aria-label="done"><Icon name="check" size={14} /></em>}</a>)}<img src={taraArt} alt="" /></nav>
  </div>
}
