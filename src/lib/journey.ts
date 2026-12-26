import { lessonByNumber, partsOf, stations } from '../content'
import { lessonProgress } from './progress'
import type { StudyEvent } from './types'
export const lessonId = (n: number) => 'lesson-' + String(n).padStart(2, '0')
export const studied = (n: number, events: StudyEvent[]) => { const p = lessonProgress(lessonId(n), events); return lessonByNumber(n) ? p.stamped : p.done.includes('lesson') }
/** Which lessons are open and finished, and the one to continue. */
export function journey(events: StudyEvent[], last: number) {
  const open = stations.map(s => s.number).filter(n => partsOf(n).length), done = new Set(open.filter(n => studied(n, events))), left = open.filter(n => !done.has(n))
  return { open, done, current: left.includes(last) ? last : left.find(n => n > last) ?? left[0] ?? 0 }
}
/** The next part of a lesson, from the parts it has now. */
export const nextPart = (n: number, events: StudyEvent[]) => { const p = lessonProgress(lessonId(n), events); return partsOf(n).find(x => !p.done.includes(x)) ?? null }
