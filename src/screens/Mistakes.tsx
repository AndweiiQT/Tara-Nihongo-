import { useMemo, useState } from 'react'
import { findCheck, findKanjiWord, findWord, kanji } from '../content'
import { play, wordAudio } from '../lib/audio'
import { kanjiOptions, written } from '../lib/kanjiQuiz'
import { quizOptions } from '../lib/quiz'
import { shuffle } from '../lib/random'
import { dueNow, reviewList } from '../lib/review'
import { reading } from '../lib/ruby'
import { newId, record, useStore } from '../lib/store'
import { Big, En, Figure, go, Head, Ja, Line, Mixed, Play, Question } from '../ui/parts'

interface Card { label: string; ask: React.ReactNode; items: { key: string; node: React.ReactNode }[]; right: string; name: React.ReactNode; why: React.ReactNode; sound?: string; stack?: boolean }
function cardFor(id: string, seed: string): Card | null {
  const w = findWord(id)
  if (w) { const back = parseInt(seed.slice(0, 2), 16) % 2 === 0; return { label: back ? 'How do you say it?' : 'What does it mean?', ask: back ? <b className="ask">{w.word.english}</b> : <Ja className="large">{w.word.text}</Ja>, items: quizOptions(w.word, w.lesson.vocabulary, seed).map(o => ({ key: o.id, node: back ? <Ja>{o.text}</Ja> : <En>{o.english}</En> })), right: id, stack: !back, name: <Ja>{w.word.text}</Ja>, why: <><Ja>{w.word.text}</Ja>: {w.word.english}{/[?.!]$/.test(w.word.english) ? '' : '.'}</>, sound: wordAudio(w.lesson.id, w.word.audio!) } }
  const c = findCheck(id)
  if (c) return { label: 'Choose the best answer', ask: <span className="ask"><Mixed>{c.prompt}</Mixed></span>, items: shuffle(c.options, seed).map(o => ({ key: o, node: <Mixed>{o}</Mixed> })), right: c.answer, stack: c.options.some(o => o.length > 16), name: <Mixed>{c.prompt}</Mixed>, why: <Mixed>{c.explanation}</Mixed> }
  const k = findKanjiWord(id)
  if (k) return { label: 'How do you read it?', ask: <span lang="ja" className="ja large">{written(k.word.text)}</span>, items: kanjiOptions(k.word, k.kanji.words, kanji.flatMap(x => x.words), seed).map(x => ({ key: x.id, node: <span lang="ja" className="ja">{reading(x.text)}</span> })), right: id, name: <Ja>{k.word.text}</Ja>, why: <><Ja>{k.word.text}</Ja> means “{k.word.english}”.</> }
  return null
}
export function Mistakes() {
  const { events } = useStore(), list = useMemo(() => reviewList(events).filter(i => cardFor(i.itemId, '00')), [events]), due = dueNow(list)
  const [run, setRun] = useState<{ ids: string[]; i: number; seed: string; right: number } | null>(null)
  if (run && run.i < run.ids.length) {
    const id = run.ids[run.i], c = cardFor(id, run.seed.slice(run.i % 20) + id)!
    return <Play close="mistakes" title="Review" className="over" line={<Line done={run.i} of={run.ids.length} text={`${run.i + 1} of ${run.ids.length}`} />}><Question key={run.i} label={c.label} prompt={c.ask} stack={c.stack} items={c.items} right={c.right} why={() => c.why}
      onAnswer={(_, correct) => { void record('review.answered', id, { correct }); if (c.sound) void play(c.sound) }} onNext={right => setRun({ ...run, i: run.i + 1, right: run.right + (right ? 1 : 0) })} /></Play>
  }
  const begin = (ids: string[]) => setRun({ ids: shuffle(ids, newId()).slice(0, 30), i: 0, seed: newId().replace(/-/g, ''), right: 0 })
  if (!list.length) return <div className="page"><Head title="Review" /><div className="empty"><Figure mood={run ? 'yay' : 'wave'} /><h2>{run ? 'All clear' : 'Nothing to review'}</h2><p>Words and questions you miss wait for you here. They come back the same evening, then after 1, 3, 7 and 14 days.</p><Big onClick={() => go('today')}>Back to Learn</Big></div></div>
  return <div className="page"><Head title="Review" /><section className="lead"><Figure mood={run ? 'yay' : due.length ? 'ask' : 'wave'} /><div><h2>{run ? `${run.right} of ${run.ids.length} right` : due.length ? `${due.length} ready to review now` : 'Nothing is due right now'}</h2><p>{run ? 'Words you know now will wait longer before they come back.' : due.length ? 'Up to 30 at a time.' : `The next one is due ${list[0].due.toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}.`}</p></div>
      {due.length ? <Big onClick={() => begin(due.map(i => i.itemId))}>Review {Math.min(30, due.length)} now</Big> : <Big plain onClick={() => begin(list.map(i => i.itemId))}>Practice anyway</Big>}</section>
    <ul className="mistake-list">{list.map(i => { const c = cardFor(i.itemId, '00')!; return <li key={i.itemId}><span>{c.name}</span><small>{i.due <= new Date() ? 'Now' : i.due.toLocaleDateString([], { month: 'short', day: 'numeric' })}, missed {i.misses}×</small></li> })}</ul></div>
}
