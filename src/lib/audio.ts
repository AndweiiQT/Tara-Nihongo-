import { getFile } from './store'
let el: HTMLAudioElement | null = null, stopAt = Infinity, link = '', playing = '', word = '', asked = 0
const base = import.meta.env.BASE_URL
export const wordAudio = (lesson: string, file: string) => file.includes('#') ? `${base}audio/${file}` : `${base}audio/${lesson}/${file}`

/** Lessons 2 to 50 keep all their words in one sound file. The part after # says where one word is. */
export const packedAudio = (n: number, from: number, to: number) => `words/${String(n).padStart(2, '0')}.mp3#${from}-${to}`
const packs = new Map<string, Promise<ArrayBuffer>>()
async function cut(src: string) {
  const [file, range] = src.split('#'), [from, to] = range.split('-').map(Number)
  if (!packs.has(file)) packs.set(file, fetch(file).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer() }))
  try { return URL.createObjectURL(new Blob([(await packs.get(file)!).slice(from, to)], { type: 'audio/mpeg' })) } catch { packs.delete(file); return '' }
}
/** One player for the whole app, so two sounds never overlap. */
export function player() {
  if (!el) { el = new Audio(); el.addEventListener('timeupdate', () => { if (el!.currentTime >= stopAt) { el!.pause(); stopAt = Infinity } }) }
  return el
}
export async function play(src: string, from = 0, to = Infinity, rate = 1) {
  const a = player()
  const mine = ++asked
  if (playing !== src) {
    if (src.includes('#')) { const u = await cut(src); if (mine !== asked) return false; if (!u) return false; if (word) URL.revokeObjectURL(word); a.src = word = u } else a.src = src
    playing = src
  }
  stopAt = to; a.playbackRate = rate
  if (a.readyState < 1) await new Promise(r => { a.addEventListener('loadedmetadata', r, { once: true }); a.addEventListener('error', r, { once: true }) })
  a.currentTime = from; a.playbackRate = rate
  try { await a.play(); return true } catch { return false }
}
export function pause() { stopAt = Infinity; el?.pause() }
export async function fileUrl(name: string) {
  const b = await getFile(name); if (!b) return ''
  if (link) URL.revokeObjectURL(link)
  playing = ''; return link = URL.createObjectURL(b)
}
