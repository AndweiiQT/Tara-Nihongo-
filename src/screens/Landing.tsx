import { useMemo, useRef, useState } from 'react'
import { kanji, partLink, stations, teaching } from '../content'
import { ALL_CLIPS } from '../lib/clips'
import { journey, nextPart } from '../lib/journey'
import { dueNow, reviewList } from '../lib/review'
import { getSetting, useStore } from '../lib/store'
import { checkStroke, pointsOf, type Point } from '../lib/strokes'
import type { Kanji } from '../lib/types'
import { Icon, Ja, Menu } from '../ui/parts'
import { REGIONS } from './Home'
import { Trip } from './Trip'
import taraArt from '../art/tara.svg?url'

const WHO = [{ ja: 'わたし', en: 'I', tl: 'ako' }, { ja: 'アナさん', en: 'Ana', tl: 'si Ana' }, { ja: 'リーさん', en: 'Mr. Lee', tl: 'si Lee' }, { ja: 'あの{人|ひと}', en: 'that person', tl: 'ang taong iyon' }]
const WHAT = [{ ja: '{学生|がくせい}', en: 'a student', tl: 'estudyante' }, { ja: '{先生|せんせい}', en: 'a teacher', tl: 'guro' }, { ja: '{医者|いしゃ}', en: 'a doctor', tl: 'doktor' }, { ja: 'フィリピン{人|じん}', en: 'Filipino', tl: 'Pilipino' }]
const END = [{ ja: 'です。', name: 'is' }, { ja: 'じゃありません。', name: 'is not' }, { ja: 'ですか。', name: 'question' }]
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)
/** English and Tagalog for one row of the board. */
export function meaning(w: number, x: number, e: number) {
  const a = WHO[w], b = WHAT[x], me = !w, be = me ? 'am' : 'is'
  return { en: e === 2 ? `${cap(be)} ${a.en} ${b.en}?` : `${cap(a.en)} ${be}${e ? ' not' : ''} ${b.en}.`, tl: e === 2 ? `${cap(b.tl)} ba ${a.tl}?` : e ? me ? `Hindi ako ${b.tl}.` : `Hindi ${b.tl} ${a.tl}.` : `${cap(b.tl)} ${a.tl}.` }
}
function Board() {
  const [v, setV] = useState([0, 0, 0]), lists = [WHO, WHAT, END], m = meaning(v[0], v[1], v[2]), set = (i: number) => setV(v.map((x, k) => k === i ? (x + 1) % lists[k].length : x))
  const mixUp = () => { let n = v; while (n.join() === v.join()) n = lists.map(l => Math.floor(Math.random() * l.length)); setV(n) }
  const flap = (i: number, label: string) => <button type="button" className="flap" onClick={() => set(i)} aria-label={`Change ${label}`}><small>{label}</small><span key={v[i]}><Ja>{lists[i][v[i]].ja}</Ja></span></button>
  return <section className="board"><div className="wrap"><div className="board-text"><h2>Make a sentence in three taps</h2><p>Tap any panel to change it. The order never moves, even for a question.</p><button type="button" className="mix" onClick={mixUp}>Surprise me</button></div>
    <div className="panel"><div className="flaps">{flap(0, 'who')}<span className="fixed" lang="ja">は</span>{flap(1, 'what')}{flap(2, 'ending')}</div><p className="out" aria-live="polite"><b>{m.en}</b><span>{m.tl}</span></p></div></div></section>
}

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
function Write() {
  const [i, setI] = useState(0), [done, setDone] = useState<string[]>([])
  return <section className="write-it"><div className="wrap"><Pad key={TRY[i].id} k={TRY[i]} onDone={() => setDone(d => [...new Set([...d, TRY[i].char])])} />
    <div className="write-text"><h2>Now write one</h2><p>Use your finger, mouse or S Pen. Finish the kanji to see the picture it grew from.</p>
      <div className="chips" role="group" aria-label="Choose a kanji">{TRY.map((k, x) => <button key={k.id} type="button" lang="ja" aria-pressed={x === i} aria-label={`${k.char}, ${k.meaning}`} className={done.includes(k.char) ? 'done' : ''} onClick={() => setI(x)}>{k.char}</button>)}</div>
      <a className="more" href="#kanji">All {kanji.length} kanji for N5 and N4 <Icon name="next" size={18} /></a></div></div></section>
}

/** The front page: ride through Japan, build a sentence, write a kanji, then get on. */
export function Landing() {
  const { events } = useStore(), j = journey(events, getSetting('lastLesson', 0)), n = j.current || j.open[j.open.length - 1], due = dueNow(reviewList(events)).length, region = Math.max(0, REGIONS.findIndex(([, a, b]) => n >= a && n <= b))
  const start = '#' + (j.current ? partLink(n, nextPart(n, events) ?? 'lesson') : 'route'), label = `${events.length ? 'Continue' : 'Start'} Lesson ${n}`
  const tickets = [
    { href: '#route', stub: teaching.length, name: 'Grammar', text: `Lessons 1 to ${teaching.length}, explained first` }, { href: '#kanji', stub: kanji.length, name: 'Kanji', text: 'Read, write and quiz' },
    { href: '#listening', stub: ALL_CLIPS.length, name: 'Listening', text: 'Real speakers, with questions' }, { href: '#mistakes', stub: due, name: 'Review', text: due ? 'Waiting for you now' : 'Nothing due now' }]
  return <div className="landing"><Menu current="home" />
    <Trip start={region}><h1>Learn Japanese, one station at a time</h1><p>Your Minna no Nihongo class, as a train trip from Kagoshima to Wakkanai.</p><a className="big-button" href={start}>{label}</a></Trip>
    <main><Board /><Write />
      <section className="board-train"><div className="wrap"><div className="go-text"><h2>Tara na! The train is waiting.</h2><p>{j.done.size ? `${j.done.size} of ${stations.length} lessons done. ` : ''}It works offline, and your phone and laptop stay in sync.</p><a className="big-button" href={start}>{label}</a></div><img src={taraArt} alt="Tara, the tarsier conductor, waving" />
        <ul className="passes">{tickets.map(t => <li key={t.name}><a href={t.href}><b>{t.stub}</b><span><strong>{t.name}</strong><small>{t.text}</small></span></a></li>)}</ul></div></section></main></div>
}
