import { useEffect, useState } from 'react'
import { practiceFor, stations } from '../content'
import { fileUrl, pause, play, player } from '../lib/audio'
import { ALL_CLIPS, clipsFor, needClips, useClips } from '../lib/clips'
import { shuffle } from '../lib/random'
import { getSetting, newId, record, useStore } from '../lib/store'
import type { StudyEvent } from '../lib/types'
import { Big, End, Foot, go, Head, Icon, LessonNav, Line, Mixed, Play, Question, Says, Tabs } from '../ui/parts'
import { ImportClips } from './ImportClips'

const mm = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
/** All 3A clips, grouped by lesson. */
export function Clips({ number, clip }: { number: number; clip: number }) { return !stations[number - 1] ? <AllLessons /> : clipsFor(number)[clip - 1] ? <Practice key={`${number}-${clip}`} number={number} index={clip} /> : <OneLesson key={number} number={number} /> }
function AllLessons() {
  const { files } = useStore(), { online, busy, left } = useClips(), here = ALL_CLIPS.filter(n => files.includes(n)).length, more = [...online].filter(n => !files.includes(n))
  const [level, setLevel] = useState(getSetting('lastLesson', 1) > 25 ? 'N4' : 'N5')
  const group = (from: number, to: number) => <ol className="stations">{stations.slice(from - 1, to).map(s => { const all = clipsFor(s.number), n = all.filter(c => files.includes(c)).length
    return <li key={s.number}><a href={`#listening-${s.number}`}><b>{s.number}</b><span lang="ja">{s.kana}</span><small>{n === all.length ? `${n} clips` : `${n} of ${all.length} clips`}</small></a></li> })}</ol>
  return <div className="page"><Head title="Listening"><Tabs label="Level" on={level} pick={setLevel} items={[{ key: 'N5', name: 'N5' }, { key: 'N4', name: 'N4' }]} /></Head>
    <div className="lead-row"><p>{here} of {ALL_CLIPS.length} clips are on this device.{busy && ` ${busy === 'uploading' ? 'Uploading' : 'Downloading'}, ${left} left.`}</p>{more.length > 0 && <button type="button" className="link" disabled={busy === 'downloading'} onClick={() => needClips(ALL_CLIPS)}>{busy === 'downloading' ? `Downloading, ${left} left` : `Save all for offline (about ${Math.round(more.length * 1.75)} MB)`}</button>}</div>
    {here + more.length < ALL_CLIPS.length && <ImportClips />}
    {level === 'N5' ? group(1, 25) : group(26, 50)}</div>
}
function OneLesson({ number }: { number: number }) {
  const { files, events } = useStore(), { online } = useClips(), all = clipsFor(number)
  useEffect(() => needClips(all), [number])
  const results = latestAnswers(events)
  return <div className="page"><Head title={<><span className="hidden">Lesson {number} listening, </span><span lang="ja">{stations[number - 1].kana}</span></>}><LessonNav number={number} to={n => `listening-${n}`} /></Head>
    <div className="lead-row"><a className="back" href="#listening"><Icon name="back" size={20} /> All lessons</a><p>{stations[number - 1].topic}</p></div>
    <ol className="clip-list">{all.map((n, i) => { const have = files.includes(n), p = practiceFor(n), done = p.questions.filter(q => results.has(q.id)), right = done.filter(q => results.get(q.id)).length
      return <li key={n}><a href={`#listening-${number}-${i + 1}`}><b>Clip {i + 1}</b><span>{p.task}</span><small>{!have ? online.has(n) ? 'Downloading, or waiting for internet' : 'Not added yet' : done.length === p.questions.length ? `${right} of ${done.length} right` : `${p.questions.length} questions`}</small></a></li> })}</ol>
    {all.some(n => !files.includes(n) && !online.has(n)) && <ImportClips />}</div>
}
/** The newest answer to each listening question. */
function latestAnswers(events: StudyEvent[]) {
  const when = new Map<string, string>(), right = new Map<string, boolean>()
  for (const e of events) if (e.type === 'listening.answered' && e.happenedAt >= (when.get(e.itemId) ?? '')) { when.set(e.itemId, e.happenedAt); right.set(e.itemId, e.payload.correct === true) }
  return right
}
/** Listen to one clip and answer its questions. */
function Practice({ number, index }: { number: number; index: number }) {
  const { files } = useStore(), { online } = useClips(), all = clipsFor(number), name = all[index - 1], have = files.includes(name), p = practiceFor(name)
  const [seed] = useState(newId), [i, setI] = useState(0), [answered, setAnswered] = useState(false), [right, setRight] = useState(0), [src, setSrc] = useState(''), [t, setT] = useState({ at: 0, of: 0, playing: false }), [slow, setSlow] = useState(false), [heard, setHeard] = useState(false), q = p.questions[i]
  useEffect(() => needClips([name]), [name])
  useEffect(() => { let live = true; if (have) void fileUrl(name).then(u => { if (live) setSrc(u) }); return () => { live = false } }, [name, have])
  useEffect(() => { const a = player(), f = () => { if (a.src.startsWith('blob:')) setT({ at: a.currentTime, of: Number.isFinite(a.duration) ? a.duration : 0, playing: !a.paused }) }, names = ['timeupdate', 'play', 'pause', 'ended', 'loadedmetadata'] as const; names.forEach(n => a.addEventListener(n, f)); return () => { names.forEach(n => a.removeEventListener(n, f)); pause() } }, [])
  const listen = (from: number, to = Infinity) => { setHeard(true); void play(src, Math.max(0, from), to, slow ? .75 : 1) }
  const correct = q && (q.kind === 'choice' ? q.answer : String(q.answer)), items = !q ? [] : q.kind === 'choice' ? shuffle(q.options, seed + q.id) : ['true', 'false']
  const show = (v: string) => q?.kind === 'choice' ? <Mixed>{v}</Mixed> : v === 'true' ? 'True' : 'False'
  const pick = (v: string) => { setAnswered(true); if (v === correct) setRight(right + 1); void record('listening.answered', q.id, { correct: v === correct, choice: v }) }
  const total = t.of || p.length || 0
  const deck = have ? <section className="player" aria-label="Player"><input type="range" aria-label="Position" min={0} max={total || 1} step={.1} value={Math.min(t.at, total || 1)} onChange={e => listen(Number(e.target.value))} /><div className="times"><span>{mm(t.at)}</span><b>Clip {index}</b><span>{mm(total)}</span></div>
    <div className="controls"><button type="button" disabled={!src} onClick={() => listen(t.at - 5)}>Back 5 s</button><button type="button" className="go-on" disabled={!src} aria-label={t.playing ? 'Pause' : 'Play'} onClick={() => t.playing ? pause() : listen(t.at < total - .3 ? t.at : 0)}><Icon name={t.playing ? 'pause' : 'play'} size={28} /></button><button type="button" aria-pressed={slow} onClick={() => { setSlow(!slow); player().playbackRate = slow ? 1 : .75 }}>Speed {slow ? '0.75' : '1.0'}</button></div></section>
    : online.has(name) ? <p>This clip is downloading, or waiting for internet.</p> : <ImportClips />
  return <Play close={`listening-${number}`} title={`Lesson ${number}, clip ${index}`} nav={<><b className="here">Clip {index}</b><LessonNav number={number} to={n => `listening-${n}`} /></>} line={<Line done={Math.min(i + (answered ? 1 : 0), p.questions.length)} of={p.questions.length} text={q ? `Question ${i + 1} of ${p.questions.length}` : 'Done'} />}>
    {!q ? <><End title="Clip complete" stats={[[`${right} of ${p.questions.length}`, 'right']]} note={<>You got {right} of {p.questions.length} right.{right < p.questions.length && ' Listen once more, then try again.'}</>} /><Foot><div className="pair"><Big plain onClick={() => { setI(0); setRight(0) }}>Try again</Big>{index < all.length ? <Big onClick={() => go(`listening-${number}-${index + 1}`)}>Next clip</Big> : <Big onClick={() => go(`listening-${number}`)}>All clips</Big>}</div></Foot></>
      : heard ? <Question key={i} above={deck} label={q.kind === 'trueFalse' ? 'True or false?' : p.task} prompt={<span className="ask"><Mixed>{q.kind === 'choice' ? q.prompt : q.statement}</Mixed></span>} stack={items.some(o => o.length > 16)} items={items.map(o => ({ key: o, node: show(o) }))} right={correct!} onAnswer={pick} onNext={() => { setAnswered(false); setI(i + 1) }} next={i + 1 < p.questions.length ? 'Next question' : 'Finish this clip'}
        extra={q.replay && <button type="button" className="link" onClick={() => listen(q.replay!.start, q.replay!.end)}>Play only the part for this question</button>}
        why={() => <>{q.explanation && <Mixed>{q.explanation}</Mixed>}{q.replay && <button type="button" className="again" onClick={() => listen(q.replay!.start, q.replay!.end)}>Hear that part</button>}</>} />
        : <><main className="stage with-player">{deck}<Says mood="wave" label="The clip starts with an example (れい).">{p.task}</Says></main><Foot><Big disabled={!src} onClick={() => listen(0)}>Play the clip</Big></Foot></>}</Play>
}
