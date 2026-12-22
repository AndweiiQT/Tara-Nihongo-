import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import type { Kanji, Lesson, Question } from '../src/lib/types'
import { plain, reading } from '../src/lib/ruby'
import { quizOptions } from '../src/lib/quiz'
const files = (start: string) => readdirSync('src/content').filter(f => f.startsWith(start) && f.endsWith('.json'))
const read = (f: string) => JSON.parse(readFileSync('src/content/' + f, 'utf8'))
const index = readFileSync('src/content/index.ts', 'utf8')
describe.each(files('lesson-'))('%s', file => {
  const l: Lesson = read(file), questions: Question[] = [...l.lesson.ticketCheck, ...l.reading.flatMap(r => r.questions), ...l.listening.flatMap(c => c.questions)]
  it('is switched on in src/content/index.ts', () => expect(index).toContain(`./${file}`))
  it('has the right name and number', () => { expect(file).toBe(`${l.id}.json`); expect(l.id).toBe('lesson-' + String(l.number).padStart(2, '0')) })
  it('uses every id once', () => { const ids = [...l.vocabulary, ...l.lesson.topics, ...questions, ...l.listening, ...l.reading].map(x => x.id); expect(new Set(ids).size).toBe(ids.length); for (const w of l.vocabulary) expect(w.id.startsWith('l' + l.id.slice(-2) + '-'), w.id).toBe(true) })
  it('has a reading, meaning and sound for every word', () => { for (const w of l.vocabulary) { expect(w.reading && w.english && w.type, w.id).toBeTruthy(); expect(existsSync(`public/audio/${l.id}/${w.audio}`), w.id).toBe(true) } })
  it('never shows two right answers in the word quiz', () => { for (const w of l.vocabulary) for (let i = 0; i < 10; i++) { const o = quizOptions(w, l.vocabulary, 's' + i); expect(o).toHaveLength(4); expect(new Set(o.map(x => x.english)).size, w.id).toBe(4); expect(new Set(o.map(x => plain(x.text))).size, w.id).toBe(4) } })
  it('has topics with at most two examples and a short summary', () => { for (const t of l.lesson.topics) { expect(t.examples.length, t.id).toBeGreaterThan(0); expect(t.examples.length, t.id).toBeLessThanOrEqual(2) } expect(l.lesson.summary.length).toBeLessThanOrEqual(6) })
  it('has an answer inside the options of every question', () => { for (const q of questions) if (q.kind === 'choice') { expect(q.options, q.id).toContain(q.answer); expect(new Set(q.options).size, q.id).toBe(q.options.length) } })
  it('has 3 to 4 reading statements, each with a real proof sentence', () => { for (const r of l.reading) { const ids = r.sentences.map(s => s.id); expect(r.paragraphs.flat()).toEqual(ids); expect(r.questions.length).toBeGreaterThanOrEqual(3); expect(r.questions.length).toBeLessThanOrEqual(4); for (const q of r.questions) expect(ids, q.id).toContain(q.proof) } })
  it('has sound for computer clips and only names for 3A clips', () => { for (const c of l.listening) if (c.source === 'computer') expect(existsSync(`public/audio/${l.id}/${c.audio}`)).toBe(true); else { expect(c.file).toMatch(/^L\d\d-\d\.mp3$/); expect(existsSync(`public/audio/${l.id}/${c.file}`)).toBe(false); expect(c.lines).toBeUndefined() } })
})
it.each(files('kanji-'))('%s has complete strokes and words', f => { for (const k of read(f).kanji as Kanji[]) { expect(k.strokes.length).toBeGreaterThan(0); for (const s of k.strokes) expect(s.points).toHaveLength(16); expect(k.words.length).toBeGreaterThan(0); for (const w of k.words) expect(reading(w.text), w.id).toMatch(/^[\u3040-\u30ff]+$/) } })
