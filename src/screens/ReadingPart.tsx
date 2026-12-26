import { useState } from 'react'
import { getDraft, record, setDraft } from '../lib/store'
import type { Lesson } from '../lib/types'
import { Big, End, go, Ja, Line, Mixed } from '../ui/parts'
import { Frame } from './Frame'

interface Draft { i: number; said: boolean | null; proof: string | null; tries: number; right: number; reading: boolean; done: boolean }
const fresh: Draft = { i: 0, said: null, proof: null, tries: 0, right: 0, reading: true, done: false }
export function ReadingPart({ lesson }: { lesson: Lesson }) {
  const key = lesson.id + '/reading', text = lesson.reading[0], [d, setD] = useState<Draft>(() => getDraft<Draft>(key) ?? fresh)
  const save = (n: Draft) => { setD(n); setDraft(key, n) }
  const q = text.questions[d.i], answered = d.said !== null, found = !!d.proof, asking = !d.reading && !d.done
  const tap = (id: string) => {
    if (!asking || !answered || found) return
    if (id === q.proof) { void record('reading.proof', q.id, { tries: d.tries + 1 }); save({ ...d, proof: id }) }
    else save(d.tries >= 1 ? { ...d, tries: d.tries + 1, proof: q.proof! } : { ...d, tries: d.tries + 1 })
  }
  const say = (v: boolean) => { void record('reading.answered', q.id, { correct: v === q.answer, choice: v }); save({ ...d, said: v, right: d.right + (v === q.answer ? 1 : 0) }) }
  const next = () => {
    if (d.i + 1 < text.questions.length) return save({ ...d, i: d.i + 1, said: null, proof: null, tries: 0 })
    void record('step.finished', key, { right: d.right, total: text.questions.length }); save({ ...d, done: true })
  }
  const steps = [{ name: 'Read', on: d.reading, go: () => save({ ...d, reading: true }) }, { name: 'True or false', on: asking, go: () => save(d.done ? { ...fresh, reading: false } : { ...d, reading: false }) }]
  return <Frame number={lesson.number} part="reading" steps={steps} className={asking ? `asking ${found ? 'found' : ''}` : ''} line={asking && <Line done={d.i} of={text.questions.length} text={`${d.i + 1} of ${text.questions.length}`} />} action={
    d.done ? <div className="pair"><Big plain onClick={() => save(fresh)}>Read again</Big><Big onClick={() => go(`lesson-${lesson.number}-listening`)}>Next: listening</Big></div>
      : d.reading ? <Big onClick={() => save({ ...d, reading: false })}>I’ve read it</Big>
        : <div className="ask-box" aria-live="polite"><p className="statement"><Mixed>{q.statement}</Mixed></p>
          {!answered ? <div className="pair"><Big plain onClick={() => say(true)}>True</Big><Big plain onClick={() => say(false)}>False</Big></div>
            : !found ? <p className="note">{d.said === q.answer ? 'Ayos, that is right. ' : `Sayang, it is ${q.answer ? 'true' : 'false'}. `}{d.tries ? 'Not that one. Try once more.' : 'Now tap the sentence that proves it.'}</p>
              : <><p className="note"><Mixed>{q.explanation}</Mixed></p><Big onClick={next}>{d.i + 1 < text.questions.length ? 'Next statement' : 'Finish reading'}</Big></>}
        </div>}>
    {d.done ? <End title="Reading complete" stats={[[`${d.right} of ${text.questions.length}`, 'right']]} note={d.right === text.questions.length ? undefined : 'Read it once more later.'} /> : <main className="sheet scroll"><article className={`passage ${asking && answered && !found ? 'tapping' : ''}`}><h2><Ja>{text.title}</Ja> <small>{text.english}</small></h2>
      {text.paragraphs.map((p, i) => <p key={i}>{p.map(id => { const s = text.sentences.find(x => x.id === id)!, on = asking && d.proof === id; return asking && answered && !found ? <button key={id} type="button" onClick={() => tap(id)}><Ja>{s.text}</Ja></button> : <span key={id} className={on ? 'proof' : ''}><Ja>{s.text}</Ja></span> })}</p>)}
    </article></main>}</Frame>
}
