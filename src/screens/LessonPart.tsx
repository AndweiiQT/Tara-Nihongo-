import { useState } from 'react'
import { kanji, lessonByNumber, stations, teachingByNumber } from '../content'
import { lessonId } from '../lib/journey'
import { answerQuiz, firstTryRight, quizFinished, startQuiz, type QuizState } from '../lib/quiz'
import { shuffle } from '../lib/random'
import { getDraft, newId, record, setDraft } from '../lib/store'
import type { Choice, Example, Topic } from '../lib/types'
import { Big, En, go, Ja, Me, Mixed, Options, Tara, Them } from '../ui/parts'
import { usePages, type Block, type Section } from '../ui/pages'
import { Builder, Marked } from '../ui/teach'
import { Frame } from './Frame'

const has = (texts: string[]) => { const all = texts.join('').replace(/\|.+?\}/g, ''); return kanji.map((k, i) => ({ k, i })).filter(({ k }) => all.includes(k.char)) }
/** Kanji to tap. The meaning and readings open below. */
function KanjiRow({ list, title }: { list: ReturnType<typeof has>; title: string }) {
  const [on, setOn] = useState(list[0]?.i ?? -1), hit = list.find(x => x.i === on)
  if (!list.length) return null
  return <section className="kanji-row"><h3>{title}</h3><div>{list.map(({ k, i }) => <button key={k.id} type="button" lang="ja" aria-pressed={on === i} aria-label={`${k.char}, ${k.meaning}`} onClick={() => setOn(i)}>{k.char}</button>)}</div>
    {hit && <p role="status"><b lang="ja">{hit.k.char}</b><span>{hit.k.meaning}<small lang="ja">{[...hit.k.kun, ...hit.k.on].join('、')}</small></span><a href={`#kanji-${hit.i + 1}-write`}>Write it</a></p>}</section>
}
function Try({ q }: { q: Choice }) {
  const [picked, setPicked] = useState<string | null>(null), right = picked === q.answer
  return <section className="try"><h3>Your turn</h3><p className="ask-line"><Mixed>{q.prompt}</Mixed></p>
    <Options stack={q.options.some(o => plain(o).length > 9)} items={shuffle(q.options, q.id).map(o => ({ key: o, node: <Mixed>{o}</Mixed> }))} picked={picked} right={q.answer} onPick={setPicked} />
    <p className={`why ${picked ? '' : 'later'}`} aria-live="polite" aria-hidden={!picked}><b>{right ? 'Ayos!' : 'Sayang!'}</b> <Mixed>{q.explanation}</Mixed></p></section>
}
const plain = (t: string) => t.replace(/\{(.+?)\|.+?\}/g, '$1')
/** Breaks a change such as 会います → 会って only at its arrow, never inside a form. */
const Cell = ({ t }: { t: string }) => t.includes(' → ') && !/[a-z]/i.test(t) ? <>{t.split(/(?<=→|,) /).map((x, i) => <span key={i} className="piece"><Mixed>{x}</Mixed> </span>)}</> : <Mixed>{t}</Mixed>
const Table = ({ rows }: { rows: string[][] }) => <div className="forms" tabIndex={0} role="group" aria-label="Table of forms"><table><thead><tr>{rows[0].map((c, j) => <th key={j} scope="col"><Mixed>{c}</Mixed></th>)}</tr></thead><tbody>{rows.slice(1).map((r, j) => <tr key={j}>{rows[0].map((_, c) => <td key={c} className={c || plain(r[0]).length > 12 ? '' : 'short'}><Cell t={r[c] ?? ''} /></td>)}</tr>)}</tbody></table></div>
/** Cuts a long table into even parts, each with its heading, so every part fits a page. */
const cut = (t: string[][], rows: number) => { const body = t.slice(1), n = Math.ceil(body.length / rows), size = Math.ceil(body.length / n); return Array.from({ length: n }, (_, i) => [t[0], ...body.slice(i * size, (i + 1) * size)]) }
/** A point in two sections: the explanation, then the examples with a question. */
function sectionsOf(t: Topic, rows: number): Section[] {
  const learn: Block[] = [{ key: 'idea', node: <Tara><Mixed>{t.idea}</Mixed></Tara> }]
  if (t.build) learn.push({ key: 'build', node: <Builder {...t.build} /> })
  t.body.forEach((b, i) => { if (typeof b === 'string') learn.push({ key: 'p' + i, node: <p><Mixed>{b}</Mixed></p> }); else cut(b, rows).forEach((h, j) => learn.push({ key: `t${i}${j}`, node: <Table rows={h} />, table: true })) })
  if (t.slip) learn.push({ key: 'slip', node: <section className="slip"><h3>Watch out</h3><p className="bad"><i aria-label="Wrong">✗</i><Mixed>{t.slip.bad}</Mixed></p><p className="good"><i aria-label="Right">○</i><Mixed>{t.slip.good}</Mixed></p>{t.slip.why && <p><Mixed>{t.slip.why}</Mixed></p>}</section> })
  if (t.taglish) learn.push({ key: 'f', node: <p className="taglish"><b>Sa Tagalog</b> <Mixed>{t.taglish}</Mixed></p> })
  return [{ name: 'learn', blocks: learn }, { name: 'examples', blocks: [
    ...t.examples.map((e, i) => ({ key: 'e' + i, node: <div className="example"><Marked>{e.text}</Marked><En>{e.english}</En></div> })),
    ...t.tries.map((q, i) => ({ key: q.id, node: <Try q={q} />, alone: !i })),
    { key: 'k', node: <KanjiRow title="Kanji in these examples" list={has(t.examples.map(e => e.text)).slice(0, 8)} /> }] }]
}
function Read({ e }: { e: Example }) {
  const [on, setOn] = useState(false)
  return <div className={`read ${on ? '' : 'no-furigana'}`}><button type="button" aria-expanded={on} onClick={() => setOn(!on)}><Ja>{e.text}</Ja><small>{on ? e.english : 'Read it, then tap to check'}</small></button></div>
}

interface Draft { phase: 'start' | 'points' | 'kanji' | 'summary' | 'check' | 'done'; i: number; page?: number; quiz?: QuizState; score?: [number, number] }
/** The lesson proper: overview, then each point (learn, then examples), kanji, summary and ticket check. Points turn like slides. */
export function LessonPart({ number }: { number: number }) {
  const key = lessonId(number) + '/lesson', full = lessonByNumber(number), { topics, goal, reads, ...T } = teachingByNumber(number)!, checks = full?.lesson.ticketCheck ?? T.checks
  const [d, setD] = useState<Draft>(() => { const s = getDraft<Draft>(key); return s ? { ...s, i: Math.min(s.i, topics.length - 1) } : { phase: 'start', i: 0 } }), [picked, setPicked] = useState<string | null>(null)
  const save = (n: Draft) => { setD(n); setDraft(key, n); setPicked(null) }
  const at = (i: number, page = 0) => save({ ...d, phase: 'points', i, page })
  const check = (): Draft => ({ ...d, phase: 'check', quiz: d.quiz && !quizFinished(d.quiz) ? d.quiz : startQuiz(checks.map(q => q.id), newId()) })
  const last = d.i + 1 === topics.length, t = topics[d.i]
  const make = (rows: number): Section[] => d.phase === 'points' ? sectionsOf(t, rows)
    : d.phase === 'kanji' ? [{ name: 'kanji', blocks: [{ key: 'row', node: <KanjiRow title={`Kanji for Lesson ${number}. Tap one for its meaning.`} list={has(T.kanji)} /> }, ...reads.map((e, i) => ({ key: 'r' + i, node: <Read e={e} /> }))] }]
    : d.phase === 'summary' ? [{ name: 'summary', blocks: topics.map((x, i) => ({ key: x.id, node: <button type="button" className="recap" onClick={() => at(i)}><b><Mixed>{x.pattern}</Mixed></b><Marked>{x.examples[0].text.split(/(?<=。\*?)/)[0]}</Marked></button> })) }] : []
  const paged = usePages(`${number}${d.phase}${d.i}`, make), count = paged.pages.length, page = Math.min(d.page ?? 0, Math.max(0, count - 1)), here = paged.pages[page], after = paged.pages[page + 1]
  const turn = (n: number) => save({ ...d, page: n })
  const dots = count > 1 && <p className="dots" aria-label={`Page ${page + 1} of ${count}`}>{paged.pages.map((_, i) => <i key={i} className={i === page ? 'on' : ''} />)}</p>
  const steps = [
    { name: 'Overview', on: d.phase === 'start', go: () => save({ ...d, phase: 'start' }) },
    { name: `Point ${d.i + 1}/${topics.length}`, on: d.phase === 'points', go: () => at(d.i) },
    { name: 'Kanji', on: d.phase === 'kanji', go: () => save({ ...d, phase: 'kanji', page: 0 }) },
    { name: 'Summary', on: d.phase === 'summary', go: () => save({ ...d, phase: 'summary', page: 0 }) },
    { name: 'Check', on: d.phase === 'check' || d.phase === 'done', go: () => save(check()) }]
  const frame = { number, part: 'lesson' as const, steps }
  if (d.phase === 'start') return <Frame {...frame} turn="start" top action={<Big onClick={() => at(0)}>Start with point 1</Big>}>
    <Tara><b>After this lesson you can:</b> {goal[0].toLowerCase() + goal.slice(1)}</Tara>
    <ol className="point-list">{topics.map((x, i) => <li key={x.id}><button type="button" onClick={() => at(i)}><b>{i + 1}</b><span><Mixed>{x.pattern}</Mixed><small>{x.title}</small></span></button></li>)}</ol></Frame>
  if (paged.sections.length) {
    const points = d.phase === 'points', kanjiStep = d.phase === 'kanji'
    const back = () => page ? turn(page - 1) : points ? d.i ? at(d.i - 1, 99) : save({ ...d, phase: 'start' }) : kanjiStep ? at(topics.length - 1, 99) : save({ ...d, phase: 'kanji', page: 99 })
    const next = () => after ? turn(page + 1) : points ? last ? save({ ...d, phase: 'kanji', page: 0 }) : at(d.i + 1) : kanjiStep ? save({ ...d, phase: 'summary', page: 0 }) : save(check())
    const label = after ? points && after.section !== here?.section ? 'See examples' : 'Next' : points ? last ? 'Kanji' : 'Next point' : kanjiStep ? 'Summary' : 'Start the ticket check'
    return <Frame {...frame} focus="paged" turn={page} action={<><Big plain onClick={back}>Back</Big>{dots || <span />}<Big onClick={next}>{label}</Big></>}>
      {points ? <header className="point-head"><h2><Mixed>{t.pattern}</Mixed></h2><p>{here?.section ? 'Examples' : t.title}</p></header> : <header className="point-head"><h2>{kanjiStep ? 'Kanji check' : 'Summary'}</h2><p>{kanjiStep ? 'Read without furigana, then check.' : 'Can you make your own sentence for each?'}</p></header>}
      <div className="teach fit">{paged.view(page)}</div></Frame>
  }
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
    return <Frame {...frame} focus="talk" turn={`${d.quiz.turn}${picked}`} action={picked ? <Big onClick={next}>Next</Big> : <Options stack={q.options.some(o => plain(o).length > 9)} items={opts.map(o => ({ key: o, node: <Mixed>{o}</Mixed> }))} picked={picked} right={q.answer} onPick={pick} />}>
      <p className="count">{d.quiz.done.length} of {d.quiz.total} done</p><Tara>Ticket check! Choose the best answer.</Tara><Them><Mixed>{q.prompt}</Mixed></Them>
      {picked && <><Me><Mixed>{picked}</Mixed></Me><Tara live>{right ? 'Ayos! ' : 'Sayang! '}{!right && <>The answer is <Mixed>{q.answer}</Mixed>. </>}<Mixed>{q.explanation}</Mixed></Tara></>}
    </Frame>
  }
  const more = !full && teachingByNumber(number + 1)
  return <Frame {...frame} focus="talk" turn="done" action={full
    ? <div className="pair"><Big plain onClick={() => save({ ...d, phase: 'check', quiz: startQuiz(checks.map(x => x.id), newId()) })}>Check again</Big><Big onClick={() => go(`lesson-${number}-reading`)}>Next: reading</Big></div>
    : <div className="pair"><Big plain onClick={() => go(`listening-${number}`)}>Listening clips</Big><Big onClick={() => go(more ? `lesson-${number + 1}-lesson` : 'route')}>{more ? `Next: Lesson ${number + 1}` : 'See the route'}</Big></div>}>
    <Tara>Your ticket is valid! {d.score && <>You got {d.score[0]} of {d.score[1]} right on the first try.</>} {full ? 'Now let’s read.' : <>Next station: <Ja>{stations[number]?.kana ?? ''}</Ja>.</>}</Tara>
    {!full && <button type="button" className="again" onClick={() => save({ ...d, phase: 'check', quiz: startQuiz(checks.map(x => x.id), newId()) })}>Take the ticket check again</button>}</Frame>
}
