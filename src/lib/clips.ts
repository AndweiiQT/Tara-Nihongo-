import { useSyncExternalStore } from 'react'
import { lessons } from '../content'
import { cloudClips, onSynced } from './cloud'
import { getState, saveFile } from './store'

/** How many 3A clips each lesson has, lessons 1 to 50. Clip names look like L04-2.mp3. */
const COUNTS = '4445544444444444443444443' + '4445444444445444346444454'
export const clipsFor = (lesson: number) => Array.from({ length: Number(COUNTS[lesson - 1]) }, (_, i) => `L${String(lesson).padStart(2, '0')}-${i + 1}.mp3`)
export const ALL_CLIPS = Array.from({ length: 50 }, (_, i) => clipsFor(i + 1)).flat()
const known = new Map(ALL_CLIPS.map(n => [n.toLowerCase(), n]))

/** online: clips in private storage. busy: what is moving now. */
interface State { online: Set<string>; busy: '' | 'uploading' | 'downloading'; left: number; error: string }
let state: State = { online: new Set(), busy: '', left: 0, error: '' }
const listeners = new Set<() => void>(), set = (x: Partial<State>) => { state = { ...state, ...x }; listeners.forEach(f => f()) }
export const useClips = () => useSyncExternalStore(f => { listeners.add(f); return () => listeners.delete(f) }, () => state)

/** Saves every clip in the chosen zips or MP3 files. The lesson comes from the file name. */
export async function importClips(files: File[], tell: (text: string) => void): Promise<number> {
  let found = 0
  const name = (p: string) => known.get(p.split(/[\\/]/).pop()!.toLowerCase())
  const save = async (as: string, blob: Blob) => {
    if (!await saveFile(as, new Blob([blob], { type: 'audio/mpeg' }))) throw new Error('storage')
    tell(`Saved ${++found} clips`)
  }
  for (const f of files) {
    if (/\.zip$/i.test(f.name)) {
      const { ZipReader, BlobReader, BlobWriter } = await import('@zip.js/zip.js')
      const zip = new ZipReader(new BlobReader(f)); tell('Reading the zip')
      for (const e of (await zip.getEntries()).sort((a, b) => a.filename < b.filename ? -1 : 1)) { const as = name(e.filename); if (as && !e.directory && e.getData) await save(as, await e.getData(new BlobWriter('audio/mpeg'))) }
      await zip.close()
    } else { const as = name(f.name); if (as) await save(as, f) }
  }
  void moveClips()
  return found
}

const wanted = new Set<string>()   // clips that this device should have
let running = false, again = false
/** Asks for clips to be on this device, for example when a lesson opens. */
export function needClips(names: string[]) {
  const add = names.filter(n => !wanted.has(n)); add.forEach(n => wanted.add(n))
  if (add.length) void moveClips()
}
/** Sends new clips to private storage, then gets the ones this device needs. Safe to repeat. */
export async function moveClips() {
  const box = cloudClips(); if (!box || !navigator.onLine) return
  if (running) { again = true; return }
  running = true
  try {
    const online = new Set((await box.list()).filter(n => known.has(n.toLowerCase()))); set({ online, error: '' })
    const up = getState().files.filter(n => known.has(n.toLowerCase()) && !online.has(n)).sort()
    for (const [i, n] of up.entries()) { set({ busy: 'uploading', left: up.length - i }); await box.send(n); set({ online: new Set([...state.online, n]) }) }
    for (;;) {
      const down = [...wanted].filter(n => state.online.has(n) && !getState().files.includes(n)).sort(); if (!down.length) break
      set({ busy: 'downloading', left: down.length }); if (!await saveFile(down[0], await box.get(down[0]))) throw new Error('This device has no free space for more clips.')
    }
  } catch (e) { console.warn('Clips will try again', e); set({ error: (e as Error).message || 'The clips could not be moved.' }) }
  running = false; set({ busy: '', left: 0 })
  if (again) { again = false; void moveClips() }
}
for (const l of lessons) for (const c of l.listening) if (c.file) wanted.add(c.file)
onSynced(() => void moveClips())
