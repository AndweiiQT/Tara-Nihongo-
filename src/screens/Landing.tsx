import { useEffect, useMemo, useRef, useState } from 'react'
import { kanji, partLink, stations, teaching, wordCount } from '../content'
import { ALL_CLIPS } from '../lib/clips'
import { journey, nextPart } from '../lib/journey'
import { dueNow, reviewList } from '../lib/review'
import { getSetting, useStore } from '../lib/store'
import { checkStroke, pointsOf, type Point } from '../lib/strokes'
import { startTrip } from '../lib/trip'
import type { Kanji } from '../lib/types'
import { PLACES, REGIONS } from './Home'
import face from '../art/tara-face.svg?url'
import wave from '../art/tara-wave.svg?url'
import '../trip.css'

const cap = (t: string) => t[0].toUpperCase() + t.slice(1)
/** What each kanji grew from. It appears behind your strokes when you finish. */
const PICTURE: Record<string, React.ReactNode> = {
  山: <><path d="M4 96L32 46L44 62L56 22L74 60L82 50L106 96Z" fill="#a9d3cd" /><path d="M56 22L74 60L82 50L106 96H60Z" fill="#7ab59f" /><path d="M56 22L64 40L57 36L50 42L49 38Z" fill="#fff" /></>,
  川: <><path d="M14 8Q34 36 20 62T18 102H94Q98 74 88 56T92 8Z" fill="#a5d9ea" /><path d="M38 12Q46 40 38 66T40 98M66 12Q74 40 66 66T68 98" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" /></>,
  木: <><path d="M50 60H60V104H50Z" fill="#c79c76" /><circle cx="54" cy="36" r="28" fill="#a8d5a4" /><circle cx="30" cy="54" r="18" fill="#8fc78f" /><circle cx="80" cy="54" r="18" fill="#8fc78f" /></> }
const TRY = ['山', '川', '木'].map(c => kanji.find(k => k.char === c)!)
function Pad({ k, onDone }: { k: Kanji; onDone: () => void }) {
  const [n, setN] = useState(0), [line, setLine] = useState<Point[]>([]), [note, setNote] = useState(''), pad = useRef<SVGSVGElement>(null), pen = useRef<number | null>(null), pts = useRef<Point[]>([]), model = useMemo(() => k.strokes.map(pointsOf), [k]), full = n === k.strokes.length
  const at = (e: { clientX: number; clientY: number }): Point => { const r = pad.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 109, (e.clientY - r.top) / r.height * 109] }
  const down = (e: React.PointerEvent) => { if (full || pen.current !== null) return; e.preventDefault(); pen.current = e.pointerId; try { pad.current!.setPointerCapture(e.pointerId) } catch { /* left early */ } pts.current = [at(e)]; setLine(pts.current) }
  const move = (e: React.PointerEvent) => { if (e.pointerId !== pen.current) return; pts.current = [...pts.current, at(e)]; setLine(pts.current) }
  const up = (e: React.PointerEvent) => { if (e.pointerId !== pen.current) return; pen.current = null; setLine([]); if (pts.current.length < 2) return
    const r = checkStroke(pts.current, model, n); if (r === 'good') { setN(n + 1); setNote(''); if (n + 1 === k.strokes.length) onDone() } else setNote(r === 'backwards' ? 'Start from the red dot.' : r === 'order' ? 'That one comes later. Follow the yellow line.' : 'Almost. Follow the yellow line.') }
  return <div className="try-pad"><svg ref={pad} className={`pad ${full ? 'full' : ''}`} viewBox="0 0 109 109" role="img" aria-label={`Write ${k.meaning}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { pen.current = null; setLine([]) }}>
    {full && <g className="picture">{PICTURE[k.char]}</g>}{!full && <path className="grid" d="M54.5 0V109M0 54.5H109" />}{!full && k.strokes.map((s, i) => <path key={i} className="ghost" d={s.d} />)}
    {!full && <><path className="guide" d={k.strokes[n].d} /><circle className="start" cx={model[n][0][0]} cy={model[n][0][1]} r="3.6" /></>}{k.strokes.slice(0, n).map((s, i) => <path key={i} className="ink" d={s.d} />)}{line.length > 1 && <path className="ink live" d={'M' + line.map(p => p.map(x => x.toFixed(1)).join(' ')).join('L')} />}</svg>
    <p role="status">{full ? <><b>{cap(k.meaning.split(',')[0])}.</b> <button type="button" className="link" onClick={() => setN(0)}>Write it again</button></> : note || `Stroke ${n + 1} of ${k.strokes.length}. Start at the red dot.`}</p></div>
}

/** How tall each landmark stands. */
const TALL = [1.05, .92, 1.3, .95, 1.3, 1.1, 1.05]
/** Everything that never changes stands still in React, because src/lib/trip.js moves it. */
const Scene = () => <><div className="t-layer" id="t-sky" /><div className="t-layer" id="t-stars" aria-hidden="true" /><div id="t-orb" aria-hidden="true" /><div className="t-layer" id="t-clouds" aria-hidden="true" />
  <svg id="t-hills" viewBox="0 0 4000 200" preserveAspectRatio="none" aria-hidden="true"><path /></svg>
  <div id="t-places" aria-hidden="true">{PLACES.map((p, i) => <div key={p} className="t-place" style={{ height: `calc(var(--L) * ${TALL[i]})` }}><img src={p} alt="" /></div>)}</div>
  <div id="t-poles" aria-hidden="true" /><div id="t-train" aria-hidden="true"><svg viewBox="0 -8 560 112"><path d="M0 14Q0 2 12 2H400C470 4 524 38 552 74Q560 88 544 88H0Z" fill="#fff" /><path d="M0 54H534L546 68H0Z" fill="#23407a" /><path d="M0 78H552Q554 88 544 88H0Z" fill="#dbe5ec" /><path d="M424 18Q466 28 494 48H440Q424 48 422 34Z" fill="#17303a" /><path className="t-win" d="M24 18h34v22H24zM74 18h34v22H74zM124 18h34v22h-34zM174 18h34v22h-34zM224 18h34v22h-34z" fill="#4e8ca8" /><rect x="288" y="8" width="104" height="62" rx="16" fill="#fff0b8" stroke="#23407a" strokeWidth="5" /><svg x="291" y="11" width="98" height="56" viewBox="-49 -148 98 56"><image href={face} x="-38" y="-147" width="76" height="76" /></svg><g id="t-wheels" /></svg></div>
  <div id="t-ground"><div id="t-ties" /><nav id="t-route" aria-label="Regions of the trip"><ol><li id="t-fillbar" aria-hidden="true" />{REGIONS.map(([n], i) => <li key={n}><button type="button" data-i={i} aria-label={n}><i /><span>{n}</span></button></li>)}</ol></nav></div></>
function Draw() {
  const [i, setI] = useState(-1), [done, setDone] = useState<string[]>([]), own = i >= 0, k = TRY[Math.max(0, i)]
  return <section className="t-stop"><div className="t-say"><h2>Draw the mountain</h2><p>Learn a kanji stroke by stroke, then write it five times from memory with your S Pen.</p>
    {own ? <div className="chips" role="group" aria-label="Choose a kanji">{TRY.map((x, n) => <button key={x.id} type="button" lang="ja" aria-pressed={n === i} aria-label={`${x.char}, ${x.meaning}`} className={done.includes(x.char) ? 'done' : ''} onClick={() => setI(n)}>{x.char}</button>)}</div>
      : <button type="button" className="t-btn" onClick={() => setI(0)}>Write it yourself</button>}</div>
    <div className="t-demo"><svg className="t-pad" style={own ? { display: 'none' } : undefined} viewBox="0 0 109 109" role="img" aria-label="The kanji for mountain, drawn in three strokes"><g className="t-pic">{PICTURE['山']}</g><path d="M54.5 6V103M6 54.5H103" stroke="#dbe6ea" strokeDasharray="4 4" /><g className="t-ghost" stroke="#b9c9d2" strokeWidth="6">{TRY[0].strokes.map(s => <path key={s.d} d={s.d} />)}</g><g className="t-ink" stroke="#17303a" strokeWidth="6">{TRY[0].strokes.map(s => <path key={s.d} d={s.d} />)}</g><circle className="t-tip" r="4" fill="#c43c22" /></svg>
      {own && <div className="t-write"><Pad key={k.id} k={k} onDone={() => setDone(d => [...new Set([...d, k.char])])} /></div>}</div></section>
}

/** The front page: a ride across Japan. One scroll or swipe is one station. */
export function Landing() {
  const { events } = useStore(), trip = useRef<HTMLElement>(null), j = journey(events, getSetting('lastLesson', 0)), n = j.current || j.open[j.open.length - 1], due = dueNow(reviewList(events)).length
  const start = '#' + (j.current ? partLink(n, nextPart(n, events) ?? 'lesson') : 'route'), label = `${events.length ? 'Continue' : 'Start'} Lesson ${n}`
  useEffect(() => startTrip(trip.current!), [])
  const boxes = [
    { href: `#lesson-${n}-vocabulary`, num: wordCount.toLocaleString('en'), name: 'Words', text: 'Cards, then a quiz' }, { href: '#route', num: teaching.length, name: 'Grammar', text: `Lessons 1 to ${teaching.length}` },
    { href: '#kanji', num: kanji.length, name: 'Kanji', text: 'Read, write, quiz' }, { href: '#listening', num: ALL_CLIPS.length, name: 'Listening', text: 'Clips with questions' }]
  return <main className="trip" ref={trip}>{REGIONS.map(([r], i) => <i key={r} className="t-snap" style={{ top: `${i * 100}vh` }} />)}<div id="t-stage"><Scene />
    <section className="t-stop t-center"><h1>Learn Japanese,<br />one station at a time</h1><p>From <span lang="ja">{stations[0].kana}</span> to <span lang="ja">{stations[49].kana}</span>, with Tara as your conductor.</p><div className="t-acts"><a className="t-btn" href={start}>{label}</a><a className="t-btn t-plain" href="#today">Open the menu</a></div></section>
    <section className="t-stop"><div className="t-say"><h2>Words first</h2><p>See the word, say it, then turn the card. The ones you miss come back at the end.</p></div><div className="t-demo t-deck"><div className="t-c3"><b lang="ja">学生</b></div><div className="t-c2"><b lang="ja">先生</b><small lang="ja">せんせい</small></div><div className="t-front"><b lang="ja">私</b><small lang="ja">わたし</small></div><div className="t-back"><b>I, me</b><small>ako</small><small lang="ja">私（わたし）</small></div><span className="t-know">I know it</span></div></section>
    <section className="t-stop"><div className="t-say"><h2>Build the sentence</h2><p>Each point is taught before you practice it. Tap the yellow piece to change the meaning.</p></div><div className="t-demo t-sheet"><div className="t-tiles">{[['わたし', 'I'], ['は', 'topic'], ['学生', 'student']].map(([a, b], i) => <div key={a} className={i === 1 ? 't-wa' : ''} data-t><span lang="ja">{a}</span><small>{b}</small></div>)}<hr /><button type="button" className="t-end" data-t aria-label="Change the ending" /></div><p className="t-mean" aria-live="polite" /></div></section>
    <Draw />
    <section className="t-stop t-night"><div className="t-say"><h2>Listen for the answer</h2><p>Real speakers, with a question for every clip. Slow it down or repeat one line.</p></div><div className="t-demo t-sheet"><div className="t-wave" aria-hidden="true" /><p className="t-q">What time does she get up?</p><div className="t-opts"><span>7:30</span><span className="t-o">6:30</span></div></div></section>
    <section className="t-stop"><div className="t-say"><h2>It comes back before you forget</h2><p>Finish a lesson and collect its stamp. Anything you missed returns on these days.</p></div><div className="t-demo t-sheet"><strong>Your next reviews</strong><div className="t-days">{['This evening', '1 day', '3 days', '7 days', '14 days'].map(d => <span key={d}><i>✓</i>{d}</span>)}</div><div /><div className="t-stamp" lang="ja">済</div></div></section>
    <section className="t-stop t-center" id="t-last"><div className="t-hero-row"><img src={wave} alt="Tara, the tarsier conductor" /><div><h2>The train is waiting</h2><p>{due ? `${due} words and questions are ready to review. ` : j.done.size ? `${j.done.size} of ${stations.length} lessons done. ` : ''}{!due && 'It works offline, and your phone and laptop stay in sync.'}</p><div className="t-acts"><a className="t-btn" href={start}>{label}</a>{due > 0 && <a className="t-btn t-plain" href="#mistakes">Review {due}</a>}</div></div></div>
      <ul className="t-boxes">{boxes.map(b => <li key={b.name}><a href={b.href}><b>{b.num}</b><strong>{b.name}</strong>{b.text}</a></li>)}</ul></section>
    <div id="t-more"><span>Scroll to depart</span></div></div></main>
}
