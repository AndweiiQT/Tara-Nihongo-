import { packedAudio } from './audio'
import type { Word } from './types'
const plain = (t: string) => t.replace(/\{(.+?)\|.+?\}/g, '$1'), kana = (t: string) => t.replace(/\{.+?\|(.+?)\}/g, '$1')
/** The kind of word. A quiz takes wrong answers of the same kind first. */
export function kindOf(text: string, english: string) {
  const t = plain(text).replace(/[[\]]/g, '')
  if (/。$/.test(t) || /[.!?]$/.test(english)) return 'phrase'
  if (/ます$/.test(t)) return 'verb'
  if (/\[な\]$/.test(text) || /[かきさしたないるろわ悪近速遅多少軽若暗眠強弱濃薄厚太細怖汚硬苦甘辛重狭広欲赤青白黒安高低古長短早]い$/.test(t)) return 'adjective'
  return /^[－～…]/.test(t) || /…/.test(english) ? 'counter' : 'noun'
}
/** One line is one word: `07 = {本|ほん} = book = libro`. */
export function parseWords(n: number, text: string, voices: number[]): Word[] {
  return text.trim().split('\n').map((line, i) => {
    const [num, jp, english, taglish] = line.split(' = ')
    return { id: `v${String(n).padStart(2, '0')}-${num}`, text: jp, reading: kana(jp).replace(/[[\]]/g, ''), english, taglish, type: kindOf(jp, english), audio: packedAudio(n, voices[i], voices[i + 1]) }
  })
}
