import { useEffect, useRef, useState } from 'react'
import { fileUrl, pause, play, player, wordAudio } from '../lib/audio'
import { needClips, useClips } from '../lib/clips'
import { getDraft, record, setDraft, useStore } from '../lib/store'
import type { Clip, Lesson } from '../lib/types'
import { Big, Foot, go, Icon, Ja, Line, Mixed, Question, Says, Tara } from '../ui/parts'
import { Frame } from './Frame'
import { ImportClips } from './ImportClips'

interface Draft { clip: string | null; i: number; answers: Record<string, boolean>; finished: string[] }
export function ListeningPart({ lesson }: { lesson: Lesson }) {
  const key = lesson.id + '/listening', { files } = useStore(), [d, setD] = useState<Draft>(() => ({ ...(getDraft<Draft>(key) ?? { i: 0, answers: {}, finished: [] }), clip: null }))
  const [src, setSrc] = useState(''), [slow, setSlow] = useState(false), [now, setNow] = useState({ t: 0, d: 0, on: false }), [heard, setHeard] = useState(false), [answered, setAnswered] = useState(false)
  const { online } = useClips()
  useEffect(() => needClips(lesson.listening.flatMap(c => c.file ?? [])), [lesson.id])
  const save = (n: Draft) => { setD(n); setDraft(key, n) }
  const have = (c: Clip) => c.source === 'computer' || files.includes(c.file!)
  const order = [...lesson.listening].sort((a, b) => Number(a.source === 'computer') - Number(b.source === 'computer'))   // real speakers first
  const ready = order.filter(have), clip = lesson.listening.find(c => c.id === d.clip), q = clip?.questions[d.i], started = useRef(false)
  useEffect(() => {
    if (!clip) return; let live = true; started.current = false; setHeard(false); setNow({ t: 0, d: 0, on: false })
    void (clip.source === 'computer' ? Promise.resolve(wordAudio(lesson.id, clip.audio!)) : fileUrl(clip.file!)).then(u => { if (live) setSrc(u) })
    const a = player(), f = () => setNow({ t: started.current ? a.currentTime : 0, d: started.current ? a.duration || 0 : 0, on: started.current && !a.paused }), names = ['timeupdate', 'play', 'pause', 'ended'] as const
    names.forEach(n => a.addEventListener(n, f)); return () => { live = false; names.forEach(n => a.removeEventListener(n, f)); pause() }
  }, [clip?.id])
  const start = (from: number, to = Infinity) => { started.current = true; setHeard(true); void play(src, from, to, slow ? .75 : 1) }
  const steps = [{ name: 'Clips', on: !clip, go: () => save({ ...d, clip: null }) }, { name: clip ? `Question ${Math.min(d.i + 1, clip.questions.length)} of ${clip.questions.length}` : 'Questions', on: !!clip }]

  if (!clip || !q) {
    const total = ready.flatMap(c => c.questions), right = total.filter(x => d.answers[x.id]).length, next = ready.find(c => !d.finished.includes(c.id)), missing = lesson.listening.filter(c => !have(c) && !online.has(c.file!)).length
    const finish = () => { const done = ready.filter(c => d.finished.includes(c.id)).flatMap(c => c.questions); void record('step.finished', key, { right, total: done.length }); void record('lesson.stamped', lesson.id); go(`lesson-${lesson.number}-stamp`) }
    return <Frame number={lesson.number} part="listening" steps={steps} action={next ? <>{!!d.finished.length && <button type="button" className="link" onClick={finish}>Finish with {d.finished.length} of {ready.length} clips</button>}<Big onClick={() => save({ ...d, clip: next.id, i: 0 })}>{d.finished.length ? 'Next clip' : 'Start listening'}</Big></> : <Big onClick={finish}>Get your stamp</Big>}><main className="sheet scroll">
      <Tara>{next ? 'Listen once before you answer. The script opens after your first answer.' : `All clips done. You got ${right} of ${total.length} right.`}</Tara>
      <div className="rows">{order.map(c => <button key={c.id} type="button" disabled={!have(c)} onClick={() => save({ ...d, clip: c.id, i: 0 })}><span>{c.title}<small>{c.source === 'computer' ? 'Extra practice, computer voice (AI)' : have(c) ? `Real speakers, ${c.file}` : online.has(c.file!) ? 'Downloading, or waiting for internet' : `${c.file} is not added yet`}</small></span>{d.finished.includes(c.id) && <Icon name="check" size={20} />}</button>)}</div>
      {missing > 0 && <ImportClips />}
    </main></Frame>
  }
  const correct = q.kind === 'choice' ? q.answer : String(q.answer)
  const pick = (v: string) => { setAnswered(true); void record('listening.answered', q.id, { correct: v === correct, choice: v }); setD(x => { const n = { ...x, answers: { ...x.answers, [q.id]: x.answers[q.id] ?? v === correct } }; setDraft(key, n); return n }) }
  const next = () => { setAnswered(false); save(d.i + 1 < clip.questions.length ? { ...d, i: d.i + 1 } : { ...d, clip: null, i: 0, finished: [...new Set([...d.finished, clip.id])] }) }
  const line = clip.lines?.find(l => now.t >= l.start && now.t < l.end + .4), open = !!clip.lines && (d.i > 0 || answered)
  const total = now.d || clip.length || clip.lines?.at(-1)?.end || 0, mm = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
  const deck = <><section className="player" aria-label="Player"><div className="track"><i style={{ width: `${total ? Math.min(100, now.t / total * 100) : 0}%` }} /></div><div className="times"><span>{mm(now.t)}</span><b>{clip.title}</b><span>{mm(total)}</span></div>
      <div className="controls"><button type="button" disabled={!src} onClick={() => { const l = clip.lines?.filter(l => l.start <= now.t + .05).at(-1) ?? clip.lines?.[0]; if (l) start(l.start, l.end + .1); else start(Math.max(0, now.t - 5)) }}>{clip.lines ? 'Repeat line' : 'Back 5 s'}</button>
        <button type="button" className="go-on" aria-label={now.on ? 'Pause' : 'Play'} disabled={!src} onClick={() => now.on ? pause() : start(now.t && now.t < total - .3 ? now.t : 0)}><Icon name={now.on ? 'pause' : 'play'} size={28} /></button>
        <button type="button" aria-pressed={slow} onClick={() => { setSlow(!slow); player().playbackRate = slow ? 1 : .75 }}>Speed {slow ? '0.75' : '1.0'}</button></div></section>
    {open && <div className="script">{clip.lines!.map(l => <p key={l.id} className={line?.id === l.id ? 'on' : ''}><b>{l.speaker}</b><Ja>{l.text}</Ja></p>)}</div>}</>
  return <Frame number={lesson.number} part="listening" steps={steps} line={<Line done={d.i + (answered ? 1 : 0)} of={clip.questions.length} text={`Question ${d.i + 1} of ${clip.questions.length}`} />}>
    {heard ? <Question key={q.id} above={deck} label={q.kind === 'choice' ? 'Choose the best answer' : 'True or false?'} prompt={<span className="ask"><Mixed>{q.kind === 'choice' ? q.prompt : q.statement}</Mixed></span>} stack={q.kind === 'choice' && q.options.some(o => o.length > 18)} items={(q.kind === 'choice' ? q.options : ['true', 'false']).map(o => ({ key: o, node: q.kind === 'choice' ? <Mixed>{o}</Mixed> : o === 'true' ? 'True' : 'False' }))}
      right={correct} onAnswer={pick} onNext={next} next={d.i + 1 < clip.questions.length ? 'Next question' : 'Finish this clip'} why={() => <><Mixed>{q.explanation}</Mixed>{q.replay && <button type="button" className="again" onClick={() => start(q.replay!.start, q.replay!.end)}>Hear that part</button>}</>} />
      : <><main className="stage with-player">{deck}<Says mood="wave" label="Press play">The question appears while you listen.</Says></main><Foot><Big disabled={!src} onClick={() => start(0)}>Play the clip</Big></Foot></>}
  </Frame>
}
