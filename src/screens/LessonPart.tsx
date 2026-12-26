import { Fragment, useState } from 'react'
import { kanji, lessonByNumber, stations, teachingByNumber } from '../content'
import { lessonId } from '../lib/journey'
import { answerQuiz, firstTryRight, quizFinished, startQuiz, type QuizState } from '../lib/quiz'
import { shuffle } from '../lib/random'
import { getDraft, newId, record, setDraft } from '../lib/store'
import type { Choice, Example, Topic } from '../lib/types'
import { Big, En, go, Help, Ja, Me, Mixed, Options, Tara, Them } from '../ui/parts'
import { Builder, Marked } from '../ui/teach'
import { Frame } from './Frame'

const has = (texts: string[]) => { const all = texts.join('').replace(/\|.+?\}/g, ''); return kanji.map((k, i) => ({ k, i })).filter(({ k }) => all.includes(k.char)) }
/** Kanji to tap. The meaning and readings open below. */
function KanjiRow({ list, title }: { list: ReturnType<typeof has>; title: string }) {
  const [on, setOn] = useState(-1), hit = list.find(x => x.i === on)
  if (!list.length) return null
  return <section className="kanji-row"><h3>{title}</h3><div>{list.map(({ k, i }) => <button key={k.id} type="button" lang="ja" aria-expanded={on === i} aria-label={`${k.char}, ${k.meaning}`} onClick={() => setOn(on === i ? -1 : i)}>{k.char}</button>)}</div>
    {hit && <p role="status"><b lang="ja">{hit.k.char}</b><span>{hit.k.meaning}<small lang="ja">{[...hit.k.kun, ...hit.k.on].join('、')}</small></span><a href={`#kanji-${hit.i + 1}-write`}>Write it</a></p>}</section>
}
function Try({ q }: { q: Choice }) {
  const [picked, setPicked] = useState<string | null>(null), right = picked === q.answer
  return <section className="try"><h3>Your turn</h3><p className="ask-line"><Mixed>{q.prompt}</Mixed></p>
    <Options stack={q.options.some(o => plain(o).length > 9)} items={shuffle(q.options, q.id).map(o => ({ key: o, node: <Mixed>{o}</Mixed> }))} picked={picked} right={q.answer} onPick={setPicked} />
    {picked && <Tara live>{right ? 'Ayos! ' : 'Sayang! '}<Mixed>{q.explanation}</Mixed></Tara>}</section>
}
const plain = (t: string) => t.replace(/\{(.+?)\|.+?\}/g, '$1')
/** Breaks a change such as 会います → 会って only at its arrow, never inside a form. */
const Cell = ({ t }: { t: string }) => t.includes(' → ') && !/[a-z]/i.test(t) ? <>{t.split(/(?<=→|,) /).map((x, i) => <span key={i} className="piece"><Mixed>{x}</Mixed> </span>)}</> : <Mixed>{t}</Mixed>
function Learn({ t }: { t: Topic }) {
  return <div className="teach"><header><h2><Mixed>{t.pattern}</Mixed></h2><p>{t.title}</p></header>
    <Tara><Mixed>{t.idea}</Mixed></Tara>
    {t.build && <Builder {...t.build} />}
    {t.body.map((b, i) => typeof b === 'string' ? <p key={i}><Mixed>{b}</Mixed></p>
      : <div key={i} className="forms" tabIndex={0} role="group" aria-label="Table of forms"><table><thead><tr>{b[0].map((c, j) => <th key={j} scope="col"><Mixed>{c}</Mixed></th>)}</tr></thead><tbody>{b.slice(1).map((r, j) => <tr key={j}>{b[0].map((_, c) => <td key={c} className={c || plain(r[0]).length > 9 ? '' : 'short'}><Cell t={r[c] ?? ''} /></td>)}</tr>)}</tbody></table></div>)}
    {t.slip && <section className="slip"><h3>Watch out</h3><p className="bad"><i aria-label="Wrong">✗</i><Mixed>{t.slip.bad}</Mixed></p><p className="good"><i aria-label="Right">○</i><Mixed>{t.slip.good}</Mixed></p>{t.slip.why && <p><Mixed>{t.slip.why}</Mixed></p>}</section>}
    {t.taglish && <p className="taglish"><b>Sa Tagalog</b> <Mixed>{t.taglish}</Mixed></p>}</div>
}
const Lines = ({ list }: { list: Example[] }) => <ul className="examples">{list.map((e, i) => <li key={i}><Marked>{e.text}</Marked><En>{e.english}</En></li>)}</ul>
function Reads({ list }: { list: Example[] }) {
  const [open, setOpen] = useState<number[]>([])
  return <ul className="reads">{list.map((e, i) => { const on = open.includes(i); return <li key={i} className={on ? '' : 'no-furigana'}><button type="button" aria-expanded={on} onClick={() => setOpen(on ? open.filter(x => x !== i) : [...open, i])}><Ja>{e.text}</Ja><small>{on ? e.english : 'Read it, then tap to check'}</small></button></li> })}</ul>
}

interface Draft { phase: 'start' | 'points' | 'kanji' | 'summary' | 'check' | 'done'; i: number; examples?: boolean; quiz?: QuizState; score?: [number, number] }
/** The lesson proper: overview, then each point (learn, then examples), kanji, summary and ticket check. */
export function LessonPart({ number }: { number: number }) {
  const key = lessonId(number) + '/lesson', full = lessonByNumber(number), { topics, goal, reads, ...T } = teachingByNumber(number)!, checks = full?.lesson.ticketCheck ?? T.checks
  const [d, setD] = useState<Draft>(() => { const s = getDraft<Draft>(key); return s ? { ...s, i: Math.min(s.i, topics.length - 1) } : { phase: 'start', i: 0 } }), [picked, setPicked] = useState<string | null>(null)
  const save = (n: Draft) => { setD(n); setDraft(key, n); setPicked(null) }
  const at = (i: number, examples = false) => save({ ...d, phase: 'points', i, examples })
  const check = (): Draft => ({ ...d, phase: 'check', quiz: d.quiz && !quizFinished(d.quiz) ? d.quiz : startQuiz(checks.map(q => q.id), newId()) })
  const last = d.i + 1 === topics.length, t = topics[d.i]
  const steps = [
    { name: 'Overview', on: d.phase === 'start', go: () => save({ ...d, phase: 'start' }) },
    { name: `Point ${d.i + 1}/${topics.length}`, on: d.phase === 'points', go: () => at(d.i) },
    { name: 'Kanji', on: d.phase === 'kanji', go: () => save({ ...d, phase: 'kanji' }) },
    { name: 'Summary', on: d.phase === 'summary', go: () => save({ ...d, phase: 'summary' }) },
    { name: 'Check', on: d.phase === 'check' || d.phase === 'done', go: () => save(check()) }]
  const frame = { number, part: 'lesson' as const, steps }
  if (d.phase === 'start') return <Frame {...frame} turn="start" top action={<Big onClick={() => at(0)}>Start with point 1</Big>}>
    <Tara><b>After this lesson you can:</b> {goal[0].toLowerCase() + goal.slice(1)}</Tara>
    <ol className="point-list">{topics.map((x, i) => <li key={x.id}><button type="button" onClick={() => at(i)}><b>{i + 1}</b><span><Mixed>{x.pattern}</Mixed><small>{x.title}</small></span></button></li>)}</ol></Frame>
  if (d.phase === 'points') return <Frame {...frame} turn={`${d.i}${d.examples}`} top action={<><Help /><div className="pair">
    <Big plain onClick={() => d.examples ? at(d.i) : d.i ? at(d.i - 1, true) : save({ ...d, phase: 'start' })}>{d.examples ? 'Read it again' : 'Back'}</Big>
    <Big onClick={() => !d.examples ? at(d.i, true) : last ? save({ ...d, phase: 'kanji' }) : at(d.i + 1)}>{!d.examples ? 'See examples' : last ? 'Kanji' : 'Next point'}</Big></div></>}>
    {!d.examples ? <Learn t={t} /> : <Fragment key={t.id}><div className="teach"><header><h2><Mixed>{t.pattern}</Mixed></h2><p>{t.title}</p></header></div><Lines list={t.examples} />
      <KanjiRow title="Kanji in these examples" list={has(t.examples.map(e => e.text))} />{t.tries.map(q => <Try key={q.id} q={q} />)}</Fragment>}</Frame>
  if (d.phase === 'kanji') return <Frame {...frame} turn="kanji" top action={<div className="pair"><Big plain onClick={() => at(topics.length - 1, true)}>Back</Big><Big onClick={() => save({ ...d, phase: 'summary' })}>Summary</Big></div>}>
    <Tara>Kanji check. Tap a kanji for its meaning, then read the sentences without help.</Tara>
    <KanjiRow title={`Kanji for Lesson ${number}`} list={has(T.kanji)} /><Reads key={number} list={reads} /></Frame>
  if (d.phase === 'summary') return <Frame {...frame} turn="s" top action={<Big onClick={() => save(check())}>Start the ticket check</Big>}>
    <Tara>Can you make one sentence for each? If not, tap it and read it again.</Tara>
    <ol className="point-list">{topics.map((x, i) => <li key={x.id}><button type="button" onClick={() => at(i)}><b>{i + 1}</b><span><Mixed>{x.pattern}</Mixed><small>{x.title}</small></span></button></li>)}</ol></Frame>
  const q = d.quiz?.queue[0] && checks.find(c => c.id === d.quiz!.queue[0].id)
  if (d.phase === 'check' && d.quiz && q) {
    const right = picked === q.answer, opts = shuffle(q.options, d.quiz.seed + d.quiz.turn)
    const pick = (o: string) => { setPicked(o); void record('check.answered', q.id, { correct: o === q.answer, choice: o, firstTry: !d.quiz!.missed.includes(q.id) }) }
    const next = () => {
      const quiz = answerQuiz(d.quiz!, right)
      if (!quizFinished(quiz)) return save({ ...d, quiz })
      const score: [number, number] = [firstTryRight(quiz), quiz.total]
      void record('step.finished', key, { right: score[0], total: score[1] }); save({ ...d, quiz, phase: 'done', score })
    }
    return <Frame {...frame} turn={`${d.quiz.turn}${picked}`} action={picked ? <Big onClick={next}>Next</Big> : <Options stack={q.options.some(o => plain(o).length > 9)} items={opts.map(o => ({ key: o, node: <Mixed>{o}</Mixed> }))} picked={picked} right={q.answer} onPick={pick} />}>
      <p className="count">{d.quiz.done.length} of {d.quiz.total} done</p><Tara>Ticket check! Choose the best answer.</Tara><Them><Mixed>{q.prompt}</Mixed></Them>
      {picked && <><Me><Mixed>{picked}</Mixed></Me><Tara live>{right ? 'Ayos! ' : 'Sayang! '}{!right && <>The answer is <Mixed>{q.answer}</Mixed>. </>}<Mixed>{q.explanation}</Mixed></Tara></>}
    </Frame>
  }
  const more = !full && teachingByNumber(number + 1)
  return <Frame {...frame} turn="done" action={full
    ? <div className="pair"><Big plain onClick={() => save({ ...d, phase: 'check', quiz: startQuiz(checks.map(x => x.id), newId()) })}>Check again</Big><Big onClick={() => go(`lesson-${number}-reading`)}>Next: reading</Big></div>
    : <div className="pair"><Big plain onClick={() => go(`listening-${number}`)}>Listening clips</Big><Big onClick={() => go(more ? `lesson-${number + 1}-lesson` : 'route')}>{more ? `Next: Lesson ${number + 1}` : 'See the route'}</Big></div>}>
    <Tara>Your ticket is valid! {d.score && <>You got {d.score[0]} of {d.score[1]} right on the first try.</>} {full ? 'Now let’s read.' : <>Next station: <Ja>{stations[number]?.kana ?? ''}</Ja>.</>}</Tara>
    {!full && <button type="button" className="again" onClick={() => save({ ...d, phase: 'check', quiz: startQuiz(checks.map(x => x.id), newId()) })}>Take the ticket check again</button>}</Frame>
}
