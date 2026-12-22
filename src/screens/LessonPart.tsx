import { useState } from 'react'
import { answerQuiz, firstTryRight, quizFinished, startQuiz, type QuizState } from '../lib/quiz'
import { shuffle } from '../lib/random'
import { getDraft, newId, record, setDraft } from '../lib/store'
import type { Lesson } from '../lib/types'
import { Big, En, go, Help, Ja, Me, Mixed, Options, Tara, Them } from '../ui/parts'
import { Frame } from './Frame'

interface Draft { phase: 'points' | 'summary' | 'check' | 'done'; i: number; quiz?: QuizState; score?: [number, number] }
export function LessonPart({ lesson }: { lesson: Lesson }) {
  const key = lesson.id + '/lesson', { topics, summary, ticketCheck } = lesson.lesson
  const [d, setD] = useState<Draft>(() => getDraft<Draft>(key) ?? { phase: 'points', i: 0 }), [picked, setPicked] = useState<string | null>(null)
  const save = (n: Draft) => { setD(n); setDraft(key, n); setPicked(null) }
  const check = (): Draft => ({ phase: 'check', i: 0, quiz: d.quiz && !quizFinished(d.quiz) ? d.quiz : startQuiz(ticketCheck.map(q => q.id), newId()) })
  const steps = [
    { name: d.phase === 'points' ? `Point ${d.i + 1} of ${topics.length}` : 'Points', on: d.phase === 'points', go: () => save({ ...d, phase: 'points', i: 0 }) },
    { name: 'Summary', on: d.phase === 'summary', go: () => save({ ...d, phase: 'summary' }) },
    { name: 'Ticket check', on: d.phase === 'check' || d.phase === 'done', go: () => save(check()) }]
  if (d.phase === 'points') {
    const t = topics[d.i]
    return <Frame lesson={lesson} part="lesson" steps={steps} turn={d.i} top action={<><Help /><div className="pair"><Big plain disabled={!d.i} onClick={() => save({ ...d, i: d.i - 1 })}>Back</Big><Big onClick={() => save(d.i + 1 < topics.length ? { ...d, i: d.i + 1 } : { ...d, phase: 'summary' })}>{d.i + 1 < topics.length ? 'Next point' : 'Summary'}</Big></div></>}>
      <div className="pattern"><Ja className="large">{t.pattern}</Ja></div>
      <Tara>{t.point}{t.taglish && <> <i>{t.taglish}</i></>}</Tara>
      {t.examples.map((e, i) => { const B = i % 2 ? Them : Me; return <B key={i}><Ja>{e.text}</Ja><En>{e.english}</En></B> })}
    </Frame>
  }
  if (d.phase === 'summary') return <Frame lesson={lesson} part="lesson" steps={steps} turn="s" top action={<Big onClick={() => save(check())}>Start the ticket check</Big>}>
    <Tara>Six things to remember from this stop:</Tara><ul className="summary">{summary.map(s => <li key={s}>{s}</li>)}</ul></Frame>
  const q = d.quiz?.queue[0] && ticketCheck.find(c => c.id === d.quiz!.queue[0].id)
  if (d.phase === 'check' && d.quiz && q) {
    const right = picked === q.answer, opts = shuffle(q.options, d.quiz.seed + d.quiz.turn)
    const pick = (o: string) => { setPicked(o); void record('check.answered', q.id, { correct: o === q.answer, choice: o, firstTry: !d.quiz!.missed.includes(q.id) }) }
    const next = () => {
      const quiz = answerQuiz(d.quiz!, right)
      if (!quizFinished(quiz)) return save({ ...d, quiz })
      const score: [number, number] = [firstTryRight(quiz), quiz.total]
      void record('step.finished', key, { right: score[0], total: score[1] }); save({ ...d, quiz, phase: 'done', score })
    }
    return <Frame lesson={lesson} part="lesson" steps={steps} turn={`${d.quiz.turn}${picked}`} action={picked ? <Big onClick={next}>Next</Big> : <Options stack={q.options.some(o => o.length > 16)} items={opts.map(o => ({ key: o, node: <Mixed>{o}</Mixed> }))} picked={picked} right={q.answer} onPick={pick} />}>
      <p className="count">{d.quiz.done.length} of {d.quiz.total} done</p><Tara>Ticket check! Choose the best answer.</Tara><Them><Mixed>{q.prompt}</Mixed></Them>
      {picked && <><Me><Mixed>{picked}</Mixed></Me><Tara live>{right ? 'Ayos! ' : 'Sayang! '}{!right && <>The answer is <Mixed>{q.answer}</Mixed>. </>}<Mixed>{q.explanation}</Mixed></Tara></>}
    </Frame>
  }
  return <Frame lesson={lesson} part="lesson" steps={steps} turn="done" action={<div className="pair"><Big plain onClick={() => save({ phase: 'check', i: 0, quiz: startQuiz(ticketCheck.map(x => x.id), newId()) })}>Check again</Big><Big onClick={() => go(`lesson-${lesson.number}-reading`)}>Next: reading</Big></div>}>
    <Tara>Your ticket is valid! {d.score && <>You got {d.score[0]} of {d.score[1]} right on the first try.</>} Now let’s read.</Tara></Frame>
}
