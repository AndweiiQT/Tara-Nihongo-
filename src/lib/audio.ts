import { getFile } from './store'
let el: HTMLAudioElement | null = null, stopAt = Infinity, link = '', playing = ''
const base = import.meta.env.BASE_URL
export const wordAudio = (lesson: string, file: string) => `${base}audio/${lesson}/${file}`

/** One player for the whole app, so two sounds never overlap. */
export function player() {
  if (!el) { el = new Audio(); el.addEventListener('timeupdate', () => { if (el!.currentTime >= stopAt) { el!.pause(); stopAt = Infinity } }) }
  return el
}
export async function play(src: string, from = 0, to = Infinity, rate = 1) {
  const a = player()
  if (playing !== src) { a.src = src; playing = src }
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
