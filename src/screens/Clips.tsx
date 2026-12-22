import { useEffect, useState } from 'react'
import { lessonByNumber, stations } from '../content'
import { fileUrl, pause, play, player } from '../lib/audio'
import { ALL_CLIPS, clipsFor, needClips, useClips } from '../lib/clips'
import { useStore } from '../lib/store'
import { Big, Chat, go, Icon, LessonNav, Scene } from '../ui/parts'
import { ImportClips } from './ImportClips'

const mm = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
/** All 3A clips, grouped by lesson. */
export function Clips({ number }: { number: number }) { return stations[number - 1] ? <OneLesson key={number} number={number} /> : <AllLessons /> }
function AllLessons() {
  const { files } = useStore(), { online, busy, left } = useClips(), here = ALL_CLIPS.filter(n => files.includes(n)).length, more = [...online].filter(n => !files.includes(n))
  const group = (from: number, to: number) => <ol className="clip-lessons">{stations.slice(from - 1, to).map(s => { const all = clipsFor(s.number), n = all.filter(c => files.includes(c)).length, cloud = all.filter(c => online.has(c)).length
    return <li key={s.number}><a href={`#listening-${s.number}`}><span><b>Lesson {s.number}</b> <span lang="ja">{s.kana}</span></span><small>{n === all.length ? `${n} clips` : cloud === all.length ? `${n} of ${all.length} on device` : n ? `${n} of ${all.length} clips` : 'Not added'}</small></a></li> })}</ol>
  return <div className="simple"><Scene number={4} menu="listening" small title={<h1>Listening</h1>} /><Chat turn="clips" top>
    <p>{here} of {ALL_CLIPS.length} clips are on this device.{busy && ` ${busy === 'uploading' ? 'Uploading' : 'Downloading'}, ${left} left.`}</p>
    {here + more.length < ALL_CLIPS.length && <ImportClips />}
    <h2>N5, lessons 1 to 25</h2>{group(1, 25)}<h2>N4, lessons 26 to 50</h2>{group(26, 50)}</Chat>
    {more.length > 0 && <div className="action"><Big plain disabled={busy === 'downloading'} onClick={() => needClips(ALL_CLIPS)}>{busy === 'downloading' ? `Downloading, ${left} left` : `Save all for offline (about ${Math.round(more.length * 1.75)} MB)`}</Big></div>}</div>
}
function OneLesson({ number }: { number: number }) {
  const { files } = useStore(), { online } = useClips(), all = clipsFor(number), lesson = lessonByNumber(number), [on, setOn] = useState(''), [src, setSrc] = useState(''), [t, setT] = useState({ at: 0, of: 0, playing: false }), [slow, setSlow] = useState(false)
  useEffect(() => needClips(all), [number])
  useEffect(() => { const a = player(), f = () => setT({ at: a.currentTime, of: a.duration || 0, playing: !a.paused }), names = ['timeupdate', 'play', 'pause', 'ended', 'loadedmetadata'] as const; names.forEach(n => a.addEventListener(n, f)); return () => { names.forEach(n => a.removeEventListener(n, f)); pause() } }, [])
  const open = async (n: string) => { const u = await fileUrl(n); setOn(n); setSrc(u); setT({ at: 0, of: 0, playing: false }); if (u) void play(u, 0, Infinity, slow ? .75 : 1) }
  const seek = (to: number) => void play(src, Math.max(0, to), Infinity, slow ? .75 : 1)
  return <div className="simple"><Scene number={number} menu="listening" small title={<><h1 className="hidden">Lesson {number} listening</h1><LessonNav number={number} to={n => `listening-${n}`} /></>} /><Chat turn={number} top>
    <h2>Listening, <span lang="ja">{stations[number - 1].kana}</span></h2><a className="back" href="#listening"><Icon name="back" size={20} /> All lessons</a>
    <div className="rows">{all.map((n, i) => { const have = files.includes(n); return <button key={n} type="button" disabled={!have} aria-pressed={on === n} onClick={() => void open(n)}><span>Clip {i + 1}<small>{have ? n : online.has(n) ? 'Downloading, or waiting for internet' : 'Not added yet'}</small></span>{have && <Icon name="play" size={20} />}</button> })}</div>
    {all.some(n => !files.includes(n) && !online.has(n)) && <ImportClips />}
    {!lesson && <p>Questions for these clips come when Lesson {number} is added.</p>}</Chat>
    <div className="action">{on && <section className="player" aria-label="Player"><input type="range" aria-label="Position" min={0} max={t.of || 1} step={.1} value={t.at} onChange={e => seek(Number(e.target.value))} /><div className="times"><span>{mm(t.at)}</span><b>Clip {all.indexOf(on) + 1}</b><span>{mm(t.of)}</span></div>
      <div className="controls"><button type="button" onClick={() => seek(t.at - 5)}>Back 5 s</button><button type="button" className="play" aria-label={t.playing ? 'Pause' : 'Play'} onClick={() => t.playing ? pause() : seek(t.at < t.of - .3 ? t.at : 0)}><Icon name={t.playing ? 'pause' : 'play'} size={28} /></button><button type="button" aria-pressed={slow} onClick={() => { setSlow(!slow); player().playbackRate = slow ? 1 : .75 }}>Speed {slow ? '0.75' : '1.0'}</button></div></section>}
      {lesson && <Big plain={!!on} onClick={() => go(`lesson-${number}-listening`)}>Practice with questions</Big>}</div></div>
}
