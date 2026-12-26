import { useEffect, useState } from 'react'
import { play, wordAudio } from '../lib/audio'
import { answerQuiz, firstTryRight, quizFinished, quizOptions, startQuiz, type QuizState } from '../lib/quiz'
import { shuffle } from '../lib/random'
import { getDraft, newId, record, setDraft } from '../lib/store'
import type { Lesson, Word } from '../lib/types'
import { usePages } from '../ui/pages'
import { Big, En, go, Ja, Me, Options, Speak, Tara, Them } from '../ui/parts'
import { Frame } from './Frame'

type Phase = 'list' | 'cards' | 'quiz' | 'recall' | 'done'
/** cards: words still in the flashcard pile. A "Not yet" card comes back a few cards later. */
interface Draft { phase: Phase; seed: string; cards: string[]; quiz?: QuizState; recall: string[]; score?: [number, number] }
const BACK_AFTER = 5

export function Vocabulary({ lesson }: { lesson: Lesson }) {
  const key = lesson.id + '/vocabulary', words = lesson.vocabulary, word = (id: string) => words.find(w => w.id === id)!
  const fresh = (): Draft => ({ phase: 'list', seed: newId(), cards: words.map(w => w.id), recall: [] })
  const [d, setD] = useState<Draft>(() => { const old = getDraft<Draft>(key); return old?.cards ? old : fresh() })
  const [open, setOpen] = useState(false), [picked, setPicked] = useState<string | null>(null)
  const save = (next: Draft) => { setD(next); setDraft(key, next); setOpen(false); setPicked(null) }
  const src = (w: Word) => wordAudio(lesson.id, w.audio!)
  const q = d.quiz?.queue[0], qw = q && word(q.id)
  useEffect(() => { if (d.phase === 'quiz' && q?.kind === 'audio-en' && qw && picked === null) void play(src(qw)) }, [d.phase, q?.id, q?.kind, d.quiz?.turn])

  const toQuiz = (x: Draft): Draft => x.quiz && !quizFinished(x.quiz) ? { ...x, phase: 'quiz' } : { ...x, phase: 'quiz', score: undefined, quiz: startQuiz(words.map(w => w.id), newId()) }
  const toCards = (x: Draft): Draft => ({ ...x, phase: 'cards', cards: x.cards.length ? x.cards : words.map(w => w.id) })
  const steps = [
    { name: 'Word list', on: d.phase === 'list', go: () => save({ ...d, phase: 'list' }) },
    { name: 'Flashcards', on: d.phase === 'cards', go: () => save(toCards(d)) },
    { name: 'Quiz', on: d.phase === 'quiz' || d.phase === 'recall' || d.phase === 'done', go: () => { if (d.phase === 'quiz' || d.phase === 'recall') return; save(d.recall.length ? { ...d, phase: 'recall' } : toQuiz(d)) } }]
  const [page, setPage] = useState(0), list = usePages(`${key}${d.phase}`, () => d.phase !== 'list' ? [] : [{ name: 'words', blocks: words.map(w => ({ key: w.id, node: <div className="word"><Ja>{w.text}</Ja><span className="mean"><b>{w.english}</b>{w.taglish && <small>{w.taglish}</small>}</span><Speak src={src(w)} label={`Hear ${w.reading}`} /></div> })) }]), pages = list.pages.length, here = Math.min(page, Math.max(0, pages - 1))
  const frame = (turn: unknown, chat: React.ReactNode, action: React.ReactNode, top = false) => <Frame number={lesson.number} part="vocabulary" steps={steps} turn={turn} top={top} action={action}>{chat}</Frame>
  const card = (w: Word, show: boolean) => <div className="card">
    <Ja className="huge">{w.text}</Ja><Speak src={src(w)} label={`Hear ${w.reading}`} />
    {show ? <p><b>{w.english}</b>{w.taglish && <span>{w.taglish}</span>}{w.spoken && <small>The sound is an example: <Ja>{w.spoken}</Ja></small>}</p> : <p>Say the meaning, then check.</p>}
  </div>

  if (d.phase === 'list') return <Frame number={lesson.number} part="vocabulary" steps={steps} turn="list" paged action={<div className="turner"><Big plain disabled={!here} onClick={() => setPage(here - 1)}>Back</Big><p>Page {here + 1} of {Math.max(1, pages)}</p>{here + 1 < pages ? <Big onClick={() => setPage(here + 1)}>Next</Big> : <Big onClick={() => save(toCards(d))}>Start flashcards</Big>}</div>}>
    <header className="point-head"><h2>{words.length} words</h2><p>Read them all first. Tap the speaker to listen.</p></header><div className="teach fit words">{list.view(here)}</div></Frame>
  if (d.phase === 'cards') {
    const w = word(d.cards[0]), choose = (known: boolean) => {
      void record('vocab.sorted', w.id, { known })
      const rest = d.cards.slice(1), cards = known ? rest : [...rest.slice(0, BACK_AFTER), w.id, ...rest.slice(BACK_AFTER)]
      save(cards.length ? { ...d, cards } : toQuiz({ ...d, cards }))
    }
    return frame(d.cards.join(), <><p className="count">{words.length - d.cards.length} of {words.length} known</p>{card(w, open)}</>,
      open ? <div className="pair"><Big plain onClick={() => choose(false)}>Not yet</Big><Big onClick={() => choose(true)}>I know it</Big></div> : <Big onClick={() => { setOpen(true); void play(src(w)) }}>Show meaning</Big>, true)
  }
  if (d.phase === 'quiz' && d.quiz && q && qw) {
    const opts = quizOptions(qw, words, `${d.seed}${qw.id}${d.quiz.turn}`), right = picked === qw.id
    const label = (w: Word) => q.kind === 'en-jp' ? <Ja>{w.text}</Ja> : <En>{w.english}</En>
    const pick = (id: string) => { setPicked(id); void record('vocab.answered', qw.id, { correct: id === qw.id, choice: id, questionType: q.kind, firstTry: !d.quiz!.missed.includes(qw.id) }); if (q.kind !== 'audio-en') void play(src(qw)) }
    const next = () => {
      const quiz = answerQuiz(d.quiz!, right)
      if (!quizFinished(quiz)) return save({ ...d, quiz })
      const score: [number, number] = [firstTryRight(quiz), quiz.total]
      if (quiz.missed.length) save({ ...d, quiz, score, phase: 'recall', recall: shuffle(quiz.missed, d.seed) }); else finish({ ...d, quiz, score })
    }
    return frame(`${d.quiz.turn}${picked}`, <><p className="count">{d.quiz.done.length} of {d.quiz.total} done</p>
      <Them>{q.kind === 'jp-en' ? <><Ja className="large">{qw.text}</Ja><small>What does it mean?</small></> : q.kind === 'en-jp' ? <><b className="ask">{qw.english}</b><small>How do you say it?</small></> : <><span className="hear"><Speak src={src(qw)} label="Play again" /> Listen. What does it mean?</span></>}</Them>
      {picked && <><Me>{label(word(picked))}</Me><Tara live>{right ? 'Ayos! ' : 'Sayang! '}<Ja>{qw.text}</Ja>: {qw.english}{/[?.!]$/.test(qw.english) ? '' : '.'}{!right && ' You will see it again soon.'}</Tara></>}</>,
      picked ? <Big onClick={next}>Next</Big> : <Options stack={q.kind !== 'en-jp'} items={opts.map(o => ({ key: o.id, node: label(o) }))} picked={picked} right={qw.id} onPick={pick} />)
  }
  function finish(x: Draft) { void record('step.finished', key, { right: x.score![0], total: x.score![1] }); save({ ...x, phase: 'done' }) }
  if (d.phase === 'recall') {
    const w = word(d.recall[0]), answer = (correct: boolean) => {
      void record('vocab.recalled', w.id, { correct })
      const rest = d.recall.slice(1), recall = correct ? rest : [...rest, w.id]
      if (recall.length) save({ ...d, recall }); else finish({ ...d, recall })
    }
    return frame(d.recall.length + String(open), <><Tara>Say the Japanese out loud, then check. {d.recall.length} left.</Tara><Them><b className="ask">{w.english}</b></Them>{open && card(w, true)}</>,
      open ? <div className="pair"><Big plain onClick={() => answer(false)}>Again</Big><Big onClick={() => answer(true)}>I said it</Big></div> : <Big onClick={() => { setOpen(true); void play(src(w)) }}>Show the answer</Big>)
  }
  return frame('done', <><Tara>Ayos! You finished all {words.length} words. {d.score && <>You got {d.score[0]} of {d.score[1]} right on the first try.</>}</Tara>{!!d.quiz?.missed.length && <Tara>The {d.quiz.missed.length} you missed will come back later in Mistakes.</Tara>}</>,
    <div className="pair"><Big plain onClick={() => save(toQuiz({ ...d, quiz: undefined }))}>Quiz again</Big><Big onClick={() => go(`lesson-${lesson.number}-lesson`)}>Next: lesson</Big></div>)
}
