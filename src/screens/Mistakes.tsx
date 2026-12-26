import { useMemo, useState } from 'react'
import { findCheck, findKanjiWord, findWord, kanji } from '../content'
import { play, wordAudio } from '../lib/audio'
import { kanjiOptions, written } from '../lib/kanjiQuiz'
import taraArt from '../art/tara.svg?url'
import { quizOptions } from '../lib/quiz'
import { shuffle } from '../lib/random'
import { dueNow, reviewList } from '../lib/review'
import { reading } from '../lib/ruby'
import { newId, record, useStore } from '../lib/store'
import { Big, Chat, En, go, Ja, Me, Mixed, Options, Scene, Tara, Them } from '../ui/parts'

interface Card { ask: React.ReactNode; items: { key: string; node: React.ReactNode }[]; right: string; name: React.ReactNode; why: React.ReactNode; sound?: string; stack?: boolean }
function cardFor(id: string, seed: string): Card | null {
  const w = findWord(id)
  if (w) { const back = parseInt(seed.slice(0, 2), 16) % 2 === 0; return { ask: back ? <><b className="ask">{w.word.english}</b><small>How do you say it?</small></> : <><Ja className="large">{w.word.text}</Ja><small>What does it mean?</small></>, items: quizOptions(w.word, w.lesson.vocabulary, seed).map(o => ({ key: o.id, node: back ? <Ja>{o.text}</Ja> : <En>{o.english}</En> })), right: id, stack: !back, name: <Ja>{w.word.text}</Ja>, why: <><Ja>{w.word.text}</Ja>: {w.word.english}{/[?.!]$/.test(w.word.english) ? '' : '.'}</>, sound: wordAudio(w.lesson.id, w.word.audio!) } }
  const c = findCheck(id)
  if (c) return { ask: <Mixed>{c.prompt}</Mixed>, items: shuffle(c.options, seed).map(o => ({ key: o, node: <Mixed>{o}</Mixed> })), right: c.answer, stack: c.options.some(o => o.length > 16), name: <Mixed>{c.prompt}</Mixed>, why: <Mixed>{c.explanation}</Mixed> }
  const k = findKanjiWord(id)
  if (k) return { ask: <><span lang="ja" className="ja large">{written(k.word.text)}</span><small>How do you read it?</small></>, items: kanjiOptions(k.word, k.kanji.words, kanji.flatMap(x => x.words), seed).map(x => ({ key: x.id, node: <span lang="ja" className="ja">{reading(x.text)}</span> })), right: id, name: <Ja>{k.word.text}</Ja>, why: <><Ja>{k.word.text}</Ja> means “{k.word.english}”.</> }
  return null
}
export function Mistakes() {
  const { events } = useStore(), list = useMemo(() => reviewList(events).filter(i => cardFor(i.itemId, '00')), [events]), due = dueNow(list)
  const [run, setRun] = useState<{ ids: string[]; i: number; seed: string; right: number } | null>(null), [picked, setPicked] = useState<string | null>(null)
  if (run && run.i < run.ids.length) {
    const id = run.ids[run.i], c = cardFor(id, run.seed.slice(run.i % 20) + id)!, right = picked === c.right
    return <div className="simple quiz"><Scene number={1} menu="mistakes" small title={<h1>Review</h1>} /><Chat turn={`${run.i}${picked}`}><p className="count">{run.i + 1} of {run.ids.length}</p><Them>{c.ask}</Them>{picked && <><Me>{c.items.find(x => x.key === picked)!.node}</Me><Tara live>{right ? 'Ayos! ' : 'Sayang! '}{c.why}</Tara></>}</Chat>
      <div className="action">{picked ? <Big onClick={() => { setPicked(null); setRun({ ...run, i: run.i + 1, right: run.right + (right ? 1 : 0) }) }}>Next</Big> : <Options stack={c.stack} items={c.items} picked={picked} right={c.right} onPick={k => { setPicked(k); void record('review.answered', id, { correct: k === c.right }); if (c.sound) void play(c.sound) }} />}</div></div>
  }
  const begin = (ids: string[]) => { setPicked(null); setRun({ ids: shuffle(ids, newId()).slice(0, 30), i: 0, seed: newId().replace(/-/g, ''), right: 0 }) }
  if (!list.length) return <div className="simple"><Scene number={1} menu="mistakes" small title={<h1>Mistakes</h1>} /><main className="empty"><img src={taraArt} alt="" /><h2>{run ? 'All clear!' : 'Nothing to review'}</h2><p>Words and questions you miss wait for you here. They come back the same evening, then after 1, 3, 7 and 14 days.</p><Big onClick={() => go('today')}>Back to today</Big></main></div>
  return <div className="simple"><Scene number={1} menu="mistakes" small title={<h1>Mistakes</h1>} /><Chat turn="list" top>
    <Tara>{run ? `Done! ${run.right} of ${run.ids.length} right. Words you know now will wait longer before they come back.` : !list.length ? 'Nothing here yet. Words and questions you miss will wait for you here.' : due.length ? `${due.length} ready to review now.` : `Nothing is due right now. The next one is due ${list[0].due.toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}.`}</Tara>
    {list.length > 0 && <ul className="mistake-list">{list.map(i => { const c = cardFor(i.itemId, '00')!; return <li key={i.itemId}><span>{c.name}</span><small>{i.due <= new Date() ? 'Now' : i.due.toLocaleDateString([], { month: 'short', day: 'numeric' })}, missed {i.misses}×</small></li> })}</ul>}</Chat>
    <div className="action">{due.length ? <Big onClick={() => begin(due.map(i => i.itemId))}>Review {Math.min(30, due.length)} now</Big> : list.length ? <Big plain onClick={() => begin(list.map(i => i.itemId))}>Practice anyway</Big> : <Big onClick={() => go('today')}>Back to today</Big>}</div></div>
}
