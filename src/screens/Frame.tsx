import type { ReactNode } from 'react'
import { lessonTitle, partLink } from '../content'
import type { Part } from '../lib/types'
import { Foot, LessonNav, Play, TextMenu, type Step } from '../ui/parts'

export const PART_NAME: Record<Part, string> = { vocabulary: 'Vocabulary', lesson: 'Lesson', reading: 'Reading', listening: 'Listening' }
/** The lesson screen. Without `action` the children bring their own footer, as a question does. */
export function Frame({ number, part, steps, children, action, line, className = '' }: { number: number; part: Part | 'stamp'; steps?: Step[]; children: ReactNode; action?: ReactNode; line?: ReactNode; className?: string }) {
  return <Play close={`learn-${number}`} title={`Lesson ${number}: ${lessonTitle(number)}`} steps={steps} line={line} className={`on-${part} ${className}`} nav={<><LessonNav number={number} to={n => part === 'stamp' ? `lesson-${n}` : partLink(n, part)} /><TextMenu /></>}>
    {action ? <>{children}<Foot>{action}</Foot></> : children}</Play>
}
