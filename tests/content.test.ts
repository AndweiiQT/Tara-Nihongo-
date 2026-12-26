import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Kanji, Lesson, Question } from '../src/lib/types'
import { kanji, kanjiSets, lessonByNumber, teaching, wordLists } from '../src/content'
import { kanjiOptions, written } from '../src/lib/kanjiQuiz'
import { plain, reading, reading as kana } from '../src/lib/ruby'
import { quizOptions } from '../src/lib/quiz'
const files = (start: string) => readdirSync('src/content').filter(f => f.startsWith(start) && f.endsWith('.json'))
const read = (f: string) => JSON.parse(readFileSync('src/content/' + f, 'utf8'))
const index = readFileSync('src/content/index.ts', 'utf8')
describe.each(files('lesson-'))('%s', file => {
  const l: Lesson = read(file), questions: Question[] = [...l.lesson.ticketCheck, ...l.reading.flatMap(r => r.questions), ...l.listening.flatMap(c => c.questions)]
  it('is switched on in src/content/index.ts', () => expect(index).toContain(`./${file}`))
  it('has the right name and number', () => { expect(file).toBe(`${l.id}.json`); expect(l.id).toBe('lesson-' + String(l.number).padStart(2, '0')) })
  it('uses every id once', () => { const ids = [...l.vocabulary, ...questions, ...l.listening, ...l.reading].map(x => x.id); expect(new Set(ids).size).toBe(ids.length); for (const w of l.vocabulary) expect(w.id.startsWith('l' + l.id.slice(-2) + '-'), w.id).toBe(true) })
  it('has a reading, meaning and sound for every word', () => { for (const w of l.vocabulary) { expect(w.reading && w.english && w.type, w.id).toBeTruthy(); expect(existsSync(`public/audio/${l.id}/${w.audio}`), w.id).toBe(true) } })
  it('never shows two right answers in the word quiz', () => { for (const w of l.vocabulary) for (let i = 0; i < 10; i++) { const o = quizOptions(w, l.vocabulary, 's' + i); expect(o).toHaveLength(4); expect(new Set(o.map(x => x.english)).size, w.id).toBe(4); expect(new Set(o.map(x => plain(x.text))).size, w.id).toBe(4) } })
  it('has an answer inside the options of every question', () => { for (const q of questions) if (q.kind === 'choice') { expect(q.options, q.id).toContain(q.answer); expect(new Set(q.options).size, q.id).toBe(q.options.length) } })
  it('has 3 to 4 reading statements, each with a real proof sentence', () => { for (const r of l.reading) { const ids = r.sentences.map(s => s.id); expect(r.paragraphs.flat()).toEqual(ids); expect(r.questions.length).toBeGreaterThanOrEqual(3); expect(r.questions.length).toBeLessThanOrEqual(4); for (const q of r.questions) expect(ids, q.id).toContain(q.proof) } })
  it('has sound for computer clips and only names for 3A clips', () => { for (const c of l.listening) if (c.source === 'computer') expect(existsSync(`public/audio/${l.id}/${c.audio}`)).toBe(true); else { expect(c.file).toMatch(/^L\d\d-\d\.mp3$/); expect(existsSync(`public/audio/${l.id}/${c.file}`)).toBe(false); expect(c.lines).toBeUndefined() } })
})
it.each(files('kanji-'))('%s has complete strokes and words', f => { for (const k of read(f).kanji as Kanji[]) { expect(k.strokes.length).toBeGreaterThan(0); for (const s of k.strokes) { expect(s.d).toMatch(/^M/i); if (s.points) expect(s.points).toHaveLength(16) } expect(k.words.length).toBeGreaterThan(0); for (const w of k.words) expect(reading(w.text), w.id).toMatch(/^[\u3040-\u30ff]+$/) } })

describe('3A clip questions', () => {
  const all = read('clip-questions.json') as Record<string, { task: string; length: number; questions: Question[] }>
  const counts = [...'4445544444444444443444443' + '4445444444445444346444454'].map(Number), names = counts.flatMap((c, i) => Array.from({ length: c }, (_, j) => `L${String(i + 1).padStart(2, '0')}-${j + 1}`))
  it('covers every clip of lessons 2 to 50', () => expect(Object.keys(all).sort()).toEqual(names.slice(4).sort()))
  it('has a task, unique ids, valid answers and times inside the clip', () => { const ids = new Set<string>(); for (const [n, c] of Object.entries(all)) { expect(c.task, n).toBeTruthy(); expect(c.questions.length, n).toBeGreaterThan(0); for (const q of c.questions) { expect(ids.has(q.id)).toBe(false); ids.add(q.id); expect(q.id.startsWith(n)).toBe(true); expect(q.replay!.end, q.id).toBeLessThanOrEqual(c.length + .1); expect(q.replay!.start).toBeLessThan(q.replay!.end); if (q.kind === 'choice') { expect(q.options).toContain(q.answer); expect(new Set(q.options).size).toBe(q.options.length) } } } })
})

describe('kanji lessons', () => {
  it('has the class lessons in order, with no kanji twice', () => { expect(kanjiSets.map(s => s.kanji.length)).toEqual(Array(31).fill(10)); expect(new Set(kanji.map(k => k.char)).size).toBe(310); expect(kanjiSets.filter(s => s.level === 'N5')).toHaveLength(11); expect(new Set(kanji.map(k => k.id)).size).toBe(310); expect(kanji.every(k => k.words.every(w => w.text.includes(k.char)))).toBe(true) })
  it('gives four different choices for every word', () => { const all = kanji.flatMap(k => k.words); expect(new Set(all.map(w => w.id)).size).toBe(all.length); for (const k of kanji) for (const w of k.words) { const o = kanjiOptions(w, k.words, all, 'x' + w.id); expect(o).toHaveLength(4); expect(o).toContain(w); expect(new Set(o.map(x => kana(x.text))).size, w.id).toBe(4); expect(new Set(o.map(x => written(x.text))).size, w.id).toBe(4) } })
  it('never teaches two readings for the same writing', () => { const m = new Map<string, string>(); for (const w of kanji.flatMap(k => k.words)) { const f = written(w.text); if (m.has(f)) expect(kana(w.text), f).toBe(m.get(f)); m.set(f, kana(w.text)) } })
})

describe.each(teaching.map(t => [t.number, t] as const))('teaching of lesson %i', (n, t) => {
  const all = [...t.topics.flatMap(x => x.tries), ...t.checks]
  it('teaches before it shows examples', () => { expect(t.goal).toBeTruthy(); expect(t.topics.length).toBeGreaterThanOrEqual(4); for (const x of t.topics) { expect(x.idea && x.title && x.pattern, x.id).toBeTruthy(); expect(x.body.length + (x.build ? 1 : 0), x.id).toBeGreaterThanOrEqual(2); expect(x.examples.length, x.id).toBeGreaterThanOrEqual(2); expect(x.tries.length, x.id).toBeGreaterThan(0); for (const e of x.examples) { expect(e.english, e.text).toBeTruthy(); expect(e.text.split('*').length % 2, e.text).toBe(1) } } })
  it('has complete questions', () => { expect(lessonByNumber(n) ? 1 : t.checks.length).toBeGreaterThan(0); expect(new Set(all.map(q => q.id)).size).toBe(all.length); for (const q of all) { expect(q.options.length, q.prompt).toBe(3); expect(new Set(q.options).size, q.prompt).toBe(3); expect(q.explanation, q.prompt).toBeTruthy() } })
  it('has tables with even rows', () => { for (const x of t.topics) for (const b of x.body) if (typeof b !== 'string') for (const r of b) expect(r.length, x.id + r.join('/')).toBe(b[0].length) })
  it('has furigana on every kanji in Japanese sentences', () => { for (const text of [...t.topics.flatMap(x => x.examples), ...t.reads].map(e => e.text)) expect(text.replace(/\{.+?\|.+?\}/g, ''), text).not.toMatch(/[\u3400-\u9fff]/) })
  it('gives kanji that are in the notebook, and uses them in the sentences', () => { expect(t.kanji.length).toBeGreaterThan(0); for (const c of t.kanji) { expect(kanji.some(k => k.char === c), c).toBe(true); expect(t.reads.some(r => r.text.replace(/\|.+?\}/g, '').includes(c)), c).toBe(true) } expect(t.reads.length).toBeGreaterThanOrEqual(3) })
})
it('teaches lessons 1 to 50', () => expect(teaching.map(t => t.number)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1)))

describe('words of lessons 1 to 50', () => {
  const all = wordLists.flatMap(l => l.vocabulary)
  it('has every lesson, unique ids, a meaning, a voice and furigana on every kanji', () => {
    expect(wordLists.map(l => l.number)).toEqual(Array.from({ length: 50 }, (_, i) => i + 1)); expect(new Set(all.map(w => w.id)).size).toBe(all.length); expect(all.length).toBe(1733)
    for (const w of all) { expect(w.english && w.taglish && w.audio, w.id).toBeTruthy(); expect(w.text.replace(/\{.+?\|.+?\}/g, ''), w.id).not.toMatch(/[\u3400-\u9fff]/); if (w.audio!.includes('#')) { const [a, b] = w.audio!.split('#')[1].split('-').map(Number); expect(b - a, w.id).toBeGreaterThan(1500) } }
  })
  it('always has four different choices for every word', () => { for (const l of wordLists) for (const w of l.vocabulary) for (const s of ['a', 'b']) { const o = quizOptions(w, l.vocabulary, s + w.id); expect(o, w.id).toHaveLength(4); expect(o).toContain(w); expect(new Set(o.map(x => x.english)).size, w.id).toBe(4); expect(new Set(o.map(x => x.text)).size, w.id).toBe(4) } })
})
