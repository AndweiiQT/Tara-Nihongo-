import Dexie, { type EntityTable } from 'dexie'
import { useSyncExternalStore } from 'react'
import type { StudyEvent } from './types'
import type { Local, Setting } from './sync'

interface SavedEvent extends StudyEvent { synced: 0 | 1 }
const db = new Dexie('tara-nihongo') as Dexie & {
  events: EntityTable<SavedEvent, 'id'>; settings: EntityTable<Setting, 'key'>
  drafts: EntityTable<{ key: string; value: unknown }, 'key'>; files: EntityTable<{ name: string; blob: Blob }, 'name'>; meta: EntityTable<{ key: string; value: unknown }, 'key'>
}
db.version(1).stores({ events: 'id, synced', settings: 'key', drafts: 'key', files: 'name', meta: 'key' })

/** Everything lives in memory for speed and is written to the device straight away. */
interface State { ready: boolean; saved: boolean; events: SavedEvent[]; settings: Setting[]; files: string[] }
let state: State = { ready: false, saved: true, events: [], settings: [], files: [] }
const ids = new Set<string>(), drafts = new Map<string, unknown>(), meta = new Map<string, unknown>(), blobs = new Map<string, Blob>()
const listeners = new Set<() => void>(), onLocal = new Set<() => void>()
const set = (part: Partial<State>) => { state = { ...state, ...part }; listeners.forEach(f => f()) }
const keep = async (work: () => PromiseLike<unknown>) => { try { await work() } catch (e) { console.warn('Not saved on this device', e); if (state.saved) set({ saved: false }) } }
/** The database needs a few milliseconds. This instant copy covers an app that closes right after a tap. */
const PEN = 'tara-pending:'
function hold(name: string, value: unknown) {
  const text = JSON.stringify(value ?? null)
  try { localStorage.setItem(PEN + name, text) } catch { /* full or blocked: the database still has it */ }
  return () => { try { if (localStorage.getItem(PEN + name) === text) localStorage.removeItem(PEN + name) } catch { /* same */ } }
}
async function recover() {
  try {
    for (const k of Object.keys(localStorage).filter(k => k.startsWith(PEN))) {
      const text = localStorage.getItem(k)!, value = JSON.parse(text), name = k.slice(PEN.length)
      if (name.startsWith('event:')) { if (!await db.events.get(value.id)) await db.events.put(value) }
      else if (value === null) await db.drafts.delete(name.slice(6)); else await db.drafts.put({ key: name.slice(6), value })
      if (localStorage.getItem(k) === text) localStorage.removeItem(k)
    }
  } catch (e) { console.warn('Could not read the instant copy', e) }
}
const tabs = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('tara-nihongo')

export const useStore = () => useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f) }, () => state)
export const getState = () => state
export const onLocalChange = (f: () => void) => { onLocal.add(f); return () => { onLocal.delete(f) } }
export const newId = () => crypto.randomUUID()

async function load() {
  const [e, s, d, m, f] = await Promise.all([db.events.toArray(), db.settings.toArray(), db.drafts.toArray(), db.meta.toArray(), db.files.toCollection().primaryKeys()])
  e.forEach(x => ids.add(x.id)); d.forEach(x => { if (!drafts.has(x.key)) drafts.set(x.key, x.value) }); m.forEach(x => meta.set(x.key, x.value))
  return { events: e, settings: s, files: f as string[] }
}
export async function openStore() {
  try { await recover(); set({ ...await load(), ready: true }) } catch (e) { console.warn('No device storage', e); set({ ready: true, saved: false }) }
  if (!meta.has('deviceId')) setMeta('deviceId', newId())
  if (tabs) tabs.onmessage = () => { load().then(set).catch(() => {}) }
}

export async function record(type: string, itemId: string, payload: Record<string, unknown> = {}) {
  const e: SavedEvent = { id: newId(), deviceId: String(meta.get('deviceId')), type, itemId, payload, happenedAt: new Date().toISOString(), synced: 0 }
  ids.add(e.id); set({ events: [...state.events, e] })
  const release = hold('event:' + e.id, e); await keep(() => db.events.put(e).then(release)); tabs?.postMessage(1); onLocal.forEach(f => f())
}
export function getSetting<T>(key: string, fallback: T): T { const s = state.settings.find(x => x.key === key); return s ? s.value as T : fallback }
export async function setSetting(key: string, value: unknown) {
  const s = { key, value, updatedAt: new Date().toISOString() }
  set({ settings: [...state.settings.filter(x => x.key !== key), s] }); await keep(() => db.settings.put(s)); tabs?.postMessage(1); onLocal.forEach(f => f())
}
/** A draft remembers the middle of a quiz, so closing the app loses nothing. */
export const getDraft = <T,>(key: string) => drafts.get(key) as T | undefined
export function setDraft(key: string, value: unknown) {
  const release = hold('draft:' + key, value)
  if (value === undefined) { drafts.delete(key); void keep(() => db.drafts.delete(key).then(release)) } else { drafts.set(key, value); void keep(() => db.drafts.put({ key, value }).then(release)) }
}
export const getMeta = <T,>(key: string) => meta.get(key) as T | undefined
export function setMeta(key: string, value: unknown) { meta.set(key, value); return keep(() => db.meta.put({ key, value })) }

/** Returns false when the device is full. Without device storage, files last until the page closes. */
export async function saveFile(name: string, blob: Blob) {
  try { await db.files.put({ name, blob }) } catch (e) { console.warn('File not saved', e); if (state.saved) return false; blobs.set(name, blob) }
  set({ files: [...new Set([...state.files, name])] }); return true
}
export async function getFile(name: string): Promise<Blob | undefined> { return blobs.get(name) ?? (await db.files.get(name).catch(() => undefined))?.blob }

export const local: Local = {
  unsynced: async () => state.events.filter(e => !e.synced).map(({ synced: _, ...e }) => e),
  markSynced: async list => { const s = new Set(list); set({ events: state.events.map(e => s.has(e.id) ? { ...e, synced: 1 as const } : e) }); await db.events.where('id').anyOf(list).modify({ synced: 1 }) },
  hasEvent: id => ids.has(id),
  addRemote: async list => { const add = list.map(e => ({ ...e, synced: 1 as const })); await db.events.bulkPut(add); add.forEach(e => ids.add(e.id)); set({ events: [...state.events, ...add] }) },
  cursor: async () => Number(meta.get('cursor') ?? 0), setCursor: async n => { await setMeta('cursor', n) },
  settings: () => state.settings,
  applySettings: async list => { set({ settings: [...state.settings.filter(x => !list.some(y => y.key === x.key)), ...list] }); await db.settings.bulkPut(list) }
}
