import type { ReactNode } from 'react'
import { lessonTitle, partLink, partsOf, stations } from '../content'
import { lessonId } from '../lib/journey'
import type { Part } from '../lib/types'
import { lessonProgress } from '../lib/progress'
import { useStore } from '../lib/store'
import { Chat, Icon, LessonNav, Menu, TextMenu } from '../ui/parts'

export const PART_NAME: Record<Part, string> = { vocabulary: 'Vocabulary', lesson: 'Lesson', reading: 'Reading', listening: 'Listening' }
export interface Step { name: string; on: boolean; go?: () => void }

/** The lesson screen. `focus` keeps only one slim bar on top, so the lesson gets the space. */
export function Frame({ number, part, steps, children, action, turn, top, focus, paged }: { number: number; part: Part | 'stamp'; steps?: Step[]; children: ReactNode; action?: ReactNode; turn: unknown; top?: boolean; focus?: 'paged' | 'talk'; paged?: boolean }) {
  const { events } = useStore(), p = lessonProgress(lessonId(number), events), parts = partsOf(number), next = parts.find(x => !p.done.includes(x)), nav = <LessonNav number={number} to={n => part === 'stamp' ? `lesson-${n}` : `lesson-${n}-${part}`} />
  const tabs = <div className="steps">{steps?.map(s => <button key={s.name} type="button" aria-current={s.on ? 'step' : undefined} disabled={!s.go} onClick={s.go}>{s.name}</button>)}</div>, title = <h1 className="hidden">Lesson {number}: {lessonTitle(number)}</h1>
  const bar = <header className="slim"><Menu current="" /><b lang="ja">{stations[number - 1].kana}</b>{nav}<TextMenu /></header>, still = paged || focus === 'paged'
  return <div className={`lesson on-${part} ${focus ? 'focus' : 'parts'} ${still ? 'paged' : 'talk'}`}>{title}{bar}{tabs}
    {still ? <main className="chat">{children}</main> : <Chat turn={turn} top={top}>{children}</Chat>}
    <div className="action">{action}</div>
    {!focus && <nav className={`stops n${parts.length}`} aria-label="Parts of this lesson">{parts.map(x => <a key={x} href={`#${partLink(number, x)}`} aria-current={x === part ? 'page' : undefined} className={next === x ? 'next' : ''}>
      <Icon name={x} /><span>{PART_NAME[x]}</span>{p.done.includes(x) && <em aria-label="done"><Icon name="check" size={14} /></em>}</a>)}</nav>}
  </div>
}
