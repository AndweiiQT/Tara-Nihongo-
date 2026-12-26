import { shuffle } from './random'
import type { Word } from './types'

export type QuizKind = 'jp-en' | 'en-jp' | 'audio-en'
export const KINDS: QuizKind[] = ['jp-en', 'en-jp', 'audio-en']
export interface QuizItem { id: string; kind: QuizKind }
export interface QuizState { seed: string; queue: QuizItem[]; done: string[]; missed: string[]; total: number; turn: number }

/** How many other questions come before a missed word returns. */
export const GAP = 3

/** Every id appears once. The three question types are spread evenly. */
export function startQuiz(ids: string[], seed: string, kinds: QuizKind[] = KINDS): QuizState {
  const queue = shuffle(ids, seed).map((id, i) => ({ id, kind: kinds[i % kinds.length] }))
  return { seed, queue, done: [], missed: [], total: ids.length, turn: 0 }
}

/** Right: the word is finished. Wrong: it comes back later, asked in a different way. */
export function answerQuiz(s: QuizState, correct: boolean, kinds: QuizKind[] = KINDS): QuizState {
  const [now, ...rest] = s.queue
  if (!now) return s
  if (correct) return { ...s, queue: rest, done: [...s.done, now.id], turn: s.turn + 1 }
  const kind = kinds[(kinds.indexOf(now.kind) + 1) % kinds.length] ?? now.kind
  const at = Math.min(GAP, rest.length)
  return {
    ...s, turn: s.turn + 1, missed: s.missed.includes(now.id) ? s.missed : [...s.missed, now.id],
    queue: [...rest.slice(0, at), { id: now.id, kind }, ...rest.slice(at)]
  }
}
export const quizFinished = (s: QuizState) => s.queue.length === 0
export const firstTryRight = (s: QuizState) => s.total - s.missed.length

/** Meanings of a word, without the notes in brackets. "big, large" gives two. */
const senses = (w: Word) => [w.english, w.taglish ?? ''].flatMap(t => t.toLowerCase().replace(/\(.*?\)/g, '').split(/[,/]/)).map(t => t.replace(/[.?!…]/g, '').trim()).filter(Boolean)
const overlap = (a: Word, b: Word) => { const s = new Set(senses(a)); return senses(b).some(x => s.has(x)) }
/** Four choices. Believable ones first, never two answers that could both be right. */
export function quizOptions(word: Word, words: Word[], seed: string, count = 4): Word[] {
  const conflicts = (a: Word, b: Word) => a.id === b.id || a.english === b.english || a.reading === b.reading || (!!a.group && a.group === b.group) || overlap(a, b)
  const near = shuffle(words.filter(w => word.confusedWith?.includes(w.id)), seed + 'n').slice(0, 2)
  const same = shuffle(words.filter(w => w.type === word.type), seed + 's')
  const rest = shuffle(words, seed + 'r')
  const picked: Word[] = []
  for (const w of [...near, ...same, ...rest]) {
    if (picked.length === count - 1) break
    if (!conflicts(w, word) && !picked.some(p => conflicts(p, w))) picked.push(w)
  }
  return shuffle([word, ...picked], seed + 'o')
}
