import { seeded } from './random'
import { reading } from './ruby'
import type { KanjiWord, StudyEvent } from './types'
export const written = (text: string) => text.replace(/\{(.+?)\|.+?\}/g, '$1')
const tail = (text: string) => text.match(/[\u3040-\u309f]*$/)![0]
/** One right answer and three believable wrong ones: the same ending and a similar length come first. */
export function kanjiOptions(word: KanjiWord, near: KanjiWord[], all: KanjiWord[], seed: string): KanjiWord[] {
  const rnd = seeded(seed), end = tail(word.text), size = reading(word.text).length, close = new Set(near.map(w => w.id)), used = new Set([reading(word.text)]), forms = new Set([written(word.text)])
  const others = all.map(w => ({ w, score: (tail(w.text) === end ? 4 : 0) + (close.has(w.id) ? 1.5 : 0) - Math.min(3, Math.abs(reading(w.text).length - size)) + rnd() * 2 })).sort((a, b) => b.score - a.score)
  const out = [word]
  for (const { w } of others) { if (out.length === 4) break; if (used.has(reading(w.text)) || forms.has(written(w.text))) continue; used.add(reading(w.text)); forms.add(written(w.text)); out.push(w) }
  return out.map(w => ({ w, at: rnd() })).sort((a, b) => a.at - b.at).map(x => x.w)
}
/** Kanji written from memory without a slip. */
export const wroteFromMemory = (events: StudyEvent[]) => new Set(events.filter(e => e.type === 'kanji.drawn' && e.payload.level === 'memory' && e.payload.clean).map(e => e.itemId))
