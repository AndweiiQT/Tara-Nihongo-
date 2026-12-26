import { meaning } from '../src/screens/Landing'
import { balance, fill, lanes } from '../src/ui/pages'
import { describe, expect, it } from 'vitest'
import lesson from '../src/content/lesson-01.json'
import kanji from '../src/content/kanji-01.json'
import { answerQuiz, firstTryRight, GAP, quizFinished, quizOptions, startQuiz } from '../src/lib/quiz'
import { afterMiss, dueNow, reviewList } from '../src/lib/review'
import { lessonProgress } from '../src/lib/progress'
import { checkStroke, type Point } from '../src/lib/strokes'
import { parseRuby, plain, reading } from '../src/lib/ruby'
import { syncOnce, type Local, type Remote, type RemoteEvent, type Setting } from '../src/lib/sync'
import type { StudyEvent, Word } from '../src/lib/types'

const words = lesson.vocabulary as Word[]
let n = 0
const ev = (type: string, itemId: string, when: string, payload = {}, id = `e${String(++n).padStart(5, '0')}`): StudyEvent => ({ id, deviceId: 'd', type, itemId, payload, happenedAt: new Date(when).toISOString() })

describe('vocabulary quiz', () => {
  it('asks every word and cannot end early', () => {
    let s = startQuiz(words.map(w => w.id), 'a'), turns = 0
    while (!quizFinished(s)) { s = answerQuiz(s, true); turns++ }
    expect(turns).toBe(40); expect(new Set(s.done).size).toBe(40); expect(firstTryRight(s)).toBe(40)
  })
  it('brings a missed word back after three other questions', () => {
    let s = startQuiz(words.map(w => w.id), 'b'); const miss = s.queue[0]
    s = answerQuiz(s, false)
    expect(s.queue[GAP].id).toBe(miss.id); expect(s.queue[GAP].kind).not.toBe(miss.kind); expect(s.missed).toEqual([miss.id])
  })
  it('brings it back as late as possible near the end', () => {
    let s = startQuiz(['x', 'y'], 'c'); const first = s.queue[0].id
    s = answerQuiz(s, false); expect(s.queue[1].id).toBe(first)
    s = answerQuiz(s, true); s = answerQuiz(s, false); expect(quizFinished(s)).toBe(false)
    s = answerQuiz(s, true); expect(quizFinished(s)).toBe(true); expect(firstTryRight(s)).toBe(1)
  })
  it('always offers four different choices with one right answer', () => {
    for (const w of words) for (let i = 0; i < 25; i++) {
      const o = quizOptions(w, words, `s${i}`)
      expect(o).toHaveLength(4); expect(o.filter(x => x.id === w.id)).toHaveLength(1)
      expect(new Set(o.map(x => x.english)).size).toBe(4)
      if (w.group) expect(o.filter(x => x.group === w.group)).toHaveLength(1)
    }
  })
  it('shows the same question after a reload', () => expect(quizOptions(words[3], words, 'z')).toEqual(quizOptions(words[3], words, 'z')))
})

describe('review timing', () => {
  it('is due the same evening, or four hours later in the afternoon', () => {
    expect(afterMiss(new Date(2026, 11, 22, 9))).toEqual(new Date(2026, 11, 22, 18))
    expect(afterMiss(new Date(2026, 11, 22, 15, 30))).toEqual(new Date(2026, 11, 22, 19, 30))
  })
  it('moves to the next morning, 3, 7 and 14 days, then leaves', () => {
    const e = [ev('vocab.answered', 'w', '2026-12-22T09:00', { correct: false })], due: string[] = []
    for (const d of ['2026-12-22T18:30', '2026-12-23T07:00', '2026-12-26T07:00', '2027-01-02T07:00', '2027-01-16T07:00']) {
      e.push(ev('review.answered', 'w', d, { correct: true })); const r = reviewList(e)[0]; due.push(r ? `${r.due.getMonth() + 1}/${r.due.getDate()} ${r.due.getHours()}` : 'gone')
    }
    expect(due).toEqual(['12/23 6', '12/26 6', '1/2 6', '1/16 6', 'gone'])
  })
  it('starts again after another miss, and normal quiz answers do not count as review', () => {
    const e = [ev('vocab.answered', 'w', '2026-12-22T09:00', { correct: false }), ev('vocab.answered', 'w', '2026-12-22T09:05', { correct: true })]
    expect(reviewList(e)[0].stage).toBe(0)
    e.push(ev('review.answered', 'w', '2026-12-22T19:00', { correct: true }), ev('review.answered', 'w', '2026-12-23T07:00', { correct: false }))
    expect(reviewList(e)[0]).toMatchObject({ stage: 0, misses: 2 })
    expect(dueNow(reviewList(e), new Date(2026, 11, 23, 17))).toHaveLength(0)
    expect(dueNow(reviewList(e), new Date(2026, 11, 23, 18))).toHaveLength(1)
  })
})

describe('progress', () => {
  it('knows the next part and keeps the first score', () => {
    const e = [ev('step.finished', 'lesson-01/vocabulary', '2026-12-22T10:00', { right: 30, total: 40 }), ev('step.finished', 'lesson-01/vocabulary', '2026-12-22T12:00', { right: 40, total: 40 })]
    const p = lessonProgress('lesson-01', e)
    expect(p.next).toBe('lesson'); expect(p.scores.vocabulary).toEqual({ right: 30, total: 40 }); expect(p.stamped).toBe(false)
  })
})

describe('kanji strokes', () => {
  const all = kanji.kanji.map(k => ({ c: k.char, m: k.strokes.map(s => s.points as Point[]) }))
  const wobble = (l: Point[], by: number): Point[] => l.map(([x, y], i) => [x + Math.sin(i * 2) * by + 3, y + Math.cos(i * 3) * by - 2])
  it('accepts slightly shaky strokes', () => { for (const k of all) k.m.forEach((l, i) => expect(`${k.c}${i}${checkStroke(wobble(l, 2.5), k.m, i)}`).toBe(`${k.c}${i}good`)) })
  it('notices a backwards stroke', () => { for (const k of all) k.m.forEach((l, i) => { if (Math.hypot(l[0][0] - l[15][0], l[0][1] - l[15][1]) > 30) expect(checkStroke([...l].reverse(), k.m, i)).not.toBe('good') }) })
  it('notices the wrong order and a scribble', () => {
    const river = all[1].m
    expect(checkStroke(river[2], river, 0)).toBe('order'); expect(checkStroke([[5, 5], [100, 8]], river, 0)).toBe('shape')
  })
})

describe('furigana', () => {
  it('separates kanji and reading', () => {
    expect(parseRuby('{私|わたし}は24{歳|さい}')).toEqual([{ base: '私', ruby: 'わたし' }, { base: 'は24' }, { base: '歳', ruby: 'さい' }])
    expect(plain('{学生|がくせい}です')).toBe('学生です'); expect(reading('{学生|がくせい}です')).toBe('がくせいです')
  })
})

describe('automatic sync', () => {
  class Server implements Remote {
    rows: RemoteEvent[] = []; set = new Map<string, Setting>(); seq = 0; loseReply = false
    async push(e: StudyEvent[]) { for (const x of e) if (!this.rows.some(r => r.id === x.id)) this.rows.push({ ...x, serverSeq: ++this.seq }); if (this.loseReply) { this.loseReply = false; throw new Error('connection lost') } }
    async pull(after: number, limit: number) { return this.rows.filter(r => r.serverSeq > after).slice(0, limit) }
    async pushSettings(s: Setting[]) { for (const x of s) { const o = this.set.get(x.key); if (!o || x.updatedAt > o.updatedAt) this.set.set(x.key, x) } }
    async pullSettings() { return [...this.set.values()] }
  }
  class Device implements Local {
    events = new Map<string, StudyEvent>(); wait = new Set<string>(); at = 0; set: Setting[] = []
    add(e: StudyEvent) { this.events.set(e.id, e); this.wait.add(e.id) }
    async unsynced() { return [...this.events.values()].filter(e => this.wait.has(e.id)) }
    async markSynced(ids: string[]) { ids.forEach(i => this.wait.delete(i)) }
    hasEvent(id: string) { return this.events.has(id) }
    async addRemote(e: StudyEvent[]) { e.forEach(x => this.events.set(x.id, x)) }
    async cursor() { return this.at } async setCursor(n: number) { this.at = n }
    settings() { return this.set } async applySettings(s: Setting[]) { this.set = [...this.set.filter(x => !s.some(y => y.key === x.key)), ...s] }
  }
  const work = (d: Device, tag: string, count: number) => { for (let i = 0; i < count; i++) d.add(ev('vocab.answered', `w${i % 40}`, `2026-12-22T${10 + (i % 8)}:0${i % 10}`, { correct: i % 3 > 0 }, `${tag}${String(i).padStart(4, '0')}`)) }
  it.each([[0, 1], [1, 0]])('merges offline work whichever device syncs first', async (a, b) => {
    const s = new Server(), d = [new Device(), new Device()]
    work(d[0], 'p', 730); work(d[1], 'l', 260)
    await syncOnce(d[a], s); await syncOnce(d[b], s); await syncOnce(d[a], s)
    expect(d[0].events.size).toBe(990); expect(d[1].events.size).toBe(990); expect(s.rows).toHaveLength(990)
    expect(reviewList([...d[0].events.values()])).toEqual(reviewList([...d[1].events.values()]))
  })
  it('is safe to repeat when the reply is lost', async () => {
    const s = new Server(), d = new Device(); work(d, 'p', 5); s.loseReply = true
    await expect(syncOnce(d, s)).rejects.toThrow(); expect(d.wait.size).toBe(5)
    await syncOnce(d, s); expect(s.rows).toHaveLength(5); expect(d.wait.size).toBe(0)
  })
  it('keeps events from a device with the wrong clock', async () => {
    const s = new Server(), a = new Device(), b = new Device()
    a.add(ev('vocab.answered', 'w1', '2019-01-01T10:00', { correct: false })); work(b, 'l', 3)
    await syncOnce(b, s); await syncOnce(a, s); await syncOnce(b, s); expect(b.events.size).toBe(4)
  })
  it('keeps the newest setting', async () => {
    const s = new Server(), a = new Device(), b = new Device()
    a.set = [{ key: 'furigana', value: false, updatedAt: '2026-12-22T11:00:00Z' }]; b.set = [{ key: 'furigana', value: true, updatedAt: '2026-12-22T10:00:00Z' }]
    await syncOnce(a, s); await syncOnce(b, s); expect(b.set[0].value).toBe(false); await syncOnce(a, s); expect(a.set[0].value).toBe(false)
  })
})

describe('lesson pages', () => {
  it('fills columns in order and starts a new one where asked', () => { expect(fill([100, 100, 100], [false, false, false], 220)).toEqual([[0, 1], [2]]); expect(fill([50, 50], [false, true], 220)).toEqual([[0], [1]]) })
  it('makes even columns without adding a page', () => expect(balance([100, 100, 100, 100], [false, false, false, false], 400, 2)).toEqual([[0, 1], [2, 3]]))
  it('puts tables on the right and loses nothing', () => { const l = lanes([80, 300, 60, 60], [false, true, false, false], 320); expect(l[0]).toEqual([0, 2, 3]); expect(l[1]).toEqual([1]); expect(l.flat().sort()).toEqual([0, 1, 2, 3]) })
})

describe('the sentence board', () => {
  it('translates every ending', () => { expect(meaning(0, 0, 0)).toEqual({ en: 'I am a student.', tl: 'Estudyante ako.' }); expect(meaning(0, 0, 1)).toEqual({ en: 'I am not a student.', tl: 'Hindi ako estudyante.' }); expect(meaning(1, 3, 1)).toEqual({ en: 'Ana is not Filipino.', tl: 'Hindi Pilipino si Ana.' }); expect(meaning(3, 1, 2)).toEqual({ en: 'Is that person a teacher?', tl: 'Guro ba ang taong iyon?' }) })
})
