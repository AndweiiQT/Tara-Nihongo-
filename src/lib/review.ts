import type { StudyEvent } from './types'

/** Answers that can put an item on the review list. */
export const TRACKED = ['vocab.answered', 'vocab.recalled', 'check.answered', 'kanji.answered', 'review.answered']
export interface ReviewItem { itemId: string; due: Date; stage: number; misses: number }

const STEPS_DAYS = [1, 3, 7, 14]
const at = (d: Date, days: number, hour: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, hour, 0, 0, 0)

/** After a miss: 18:00 the same day, or four hours later if it is already past 14:00. */
export function afterMiss(when: Date): Date {
  const evening = at(when, 0, 18)
  return when < at(when, 0, 14) ? evening : new Date(when.getTime() + 4 * 3600_000)
}
/** After a right review: next morning, then 3, 7 and 14 days. Null means finished. */
export function afterRight(stage: number, when: Date): Date | null {
  return stage < STEPS_DAYS.length ? at(when, STEPS_DAYS[stage], 6) : null
}
export const inOrder = (a: StudyEvent, b: StudyEvent) => a.happenedAt < b.happenedAt ? -1 : a.happenedAt > b.happenedAt ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0

/** Works out the whole review list from what happened. Same events in, same list out. */
export function reviewList(events: StudyEvent[]): ReviewItem[] {
  const items = new Map<string, ReviewItem>()
  for (const e of [...events].sort(inOrder)) {
    if (!TRACKED.includes(e.type)) continue
    const when = new Date(e.happenedAt), now = items.get(e.itemId)
    if (e.payload.correct === false) items.set(e.itemId, { itemId: e.itemId, due: afterMiss(when), stage: 0, misses: (now?.misses ?? 0) + 1 })
    else if (now && e.type === 'review.answered') {
      const due = afterRight(now.stage, when)
      if (due) items.set(e.itemId, { ...now, due, stage: now.stage + 1 }); else items.delete(e.itemId)
    }
  }
  return [...items.values()].sort((a, b) => a.due.getTime() - b.due.getTime())
}
export const dueNow = (list: ReviewItem[], now = new Date()) => list.filter(i => i.due <= now)
