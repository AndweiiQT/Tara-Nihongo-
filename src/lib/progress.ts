import { PARTS, type Part, type StudyEvent } from './types'

export interface LessonProgress { done: Part[]; stamped: boolean; stampedAt?: string; next: Part | null; scores: Partial<Record<Part, { right: number; total: number }>> }

/** The first score for each part is kept, because it shows what was really known. */
export function lessonProgress(lessonId: string, events: StudyEvent[]): LessonProgress {
  const done = new Set<Part>(), scores: LessonProgress['scores'] = {}
  const first = new Map<Part, string>()
  let stampedAt: string | undefined
  for (const e of events) {
    if (e.type === 'step.finished' && e.itemId.startsWith(lessonId + '/')) {
      const part = e.itemId.slice(lessonId.length + 1) as Part
      if (!PARTS.includes(part)) continue
      done.add(part)
      const before = first.get(part)
      if (typeof e.payload.total === 'number' && (!before || e.happenedAt < before)) { first.set(part, e.happenedAt); scores[part] = { right: Number(e.payload.right), total: e.payload.total } }
    }
    if (e.type === 'lesson.stamped' && e.itemId === lessonId && (!stampedAt || e.happenedAt < stampedAt)) stampedAt = e.happenedAt
  }
  return { done: PARTS.filter(p => done.has(p)), stamped: !!stampedAt, stampedAt, next: PARTS.find(p => !done.has(p)) ?? null, scores }
}
