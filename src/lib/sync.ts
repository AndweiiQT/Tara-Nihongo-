import type { StudyEvent } from './types'

export interface RemoteEvent extends StudyEvent { serverSeq: number }
export interface Setting { key: string; value: unknown; updatedAt: string }
/** Anything that can hold events. Supabase in the app, a fake one in the tests. */
export interface Remote {
  push(events: StudyEvent[]): Promise<void>
  pull(after: number, limit: number): Promise<RemoteEvent[]>
  pushSettings(s: Setting[]): Promise<void>
  pullSettings(): Promise<Setting[]>
}
export interface Local {
  unsynced(): Promise<StudyEvent[]>; markSynced(ids: string[]): Promise<void>
  hasEvent(id: string): boolean; addRemote(events: StudyEvent[]): Promise<void>
  cursor(): Promise<number>; setCursor(n: number): Promise<void>
  settings(): Setting[]; applySettings(s: Setting[]): Promise<void>
}
const BATCH = 100, PAGE = 500
/** Server numbers can appear slightly out of order, so the last ones are read again. */
export const OVERLAP = 200

export async function syncOnce(local: Local, remote: Remote): Promise<{ pushed: number; pulled: number }> {
  let pushed = 0, pulled = 0
  const waiting = await local.unsynced()
  for (let i = 0; i < waiting.length; i += BATCH) {
    const part = waiting.slice(i, i + BATCH)
    await remote.push(part)                       // may be repeated safely: the id decides
    await local.markSynced(part.map(e => e.id)); pushed += part.length
  }
  const known = await local.cursor()
  let from = Math.max(0, known - OVERLAP), top = known
  for (;;) {
    const page = await remote.pull(from, PAGE)
    const fresh = page.filter(e => !local.hasEvent(e.id))
    if (fresh.length) { await local.addRemote(fresh.map(({ serverSeq: _, ...e }) => e)); pulled += fresh.length }
    for (const e of page) top = Math.max(top, e.serverSeq)
    if (page.length < PAGE) break
    from = page[page.length - 1].serverSeq
  }
  if (top > known) await local.setCursor(top)
  const theirs = await remote.pullSettings(), mine = local.settings()
  const newer = theirs.filter(t => { const m = mine.find(x => x.key === t.key); return !m || t.updatedAt > m.updatedAt })
  if (newer.length) await local.applySettings(newer)
  const send = mine.filter(m => { const t = theirs.find(x => x.key === m.key); return !t || m.updatedAt > t.updatedAt })
  if (send.length) await remote.pushSettings(send)
  return { pushed, pulled }
}
