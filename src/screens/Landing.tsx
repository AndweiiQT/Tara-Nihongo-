import { useMemo, useRef, useState } from 'react'
import { kanji, partLink, stations, teaching } from '../content'
import { ALL_CLIPS } from '../lib/clips'
import { journey, nextPart } from '../lib/journey'
import { dueNow, reviewList } from '../lib/review'
import { getSetting, useStore } from '../lib/store'
import { checkStroke, pointsOf, type Point } from '../lib/strokes'
import type { Kanji } from '../lib/types'
import { Figure, Icon, Ja } from '../ui/parts'
import { Clouds, PLACES, REGIONS, regionOf } from './Home'
import face from '../art/tara-face.svg?url'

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

/** How wide each landmark is, and what its lessons are about. */
const WIDE = [1.25, .8, .9, 1.45, 1.15, 1.2, 1.15], ABOUT = ['Names, prices and getting around.', 'Tell the time and talk about your day.', 'Describe things and ask politely.', 'Join sentences and share what you have done.', 'Say “if”, and explain your reasons.', 'Plans, advice and conditions.', 'Reasons, reports and polite speech.']
function Japan({ start, children }: { start: number; children: React.ReactNode }) {
  const [at, setAt] = useState(start), total = WIDE.reduce((a, b) => a + b, 0), x = 1.5 + (WIDE.slice(0, at).reduce((a, b) => a + b, 0) + WIDE[at] / 2) / total * 97, [name, from, to] = REGIONS[at]
  return <header className="front" style={{ '--m': `calc(50vw - ${at * 150 + 75}px)` } as React.CSSProperties}><Clouds /><section className="hi"><h1>Learn Japanese,<br />one station at a time</h1><p key={at} aria-live="polite"><a href={`#learn-${from}`}>{name}, lessons {from} to {to}</a> {ABOUT[at]}</p>{children}</section>
    <section className="japan" role="group" aria-label="Regions of the trip">{REGIONS.map(([n], i) => <button key={n} type="button" aria-pressed={i === at} aria-label={n} onClick={() => setAt(i)}><img src={PLACES[i]} alt="" /></button>)}</section>
    <section className="tracks"><div aria-hidden="true"><svg style={{ left: `${x}%` }} viewBox="0 0 560 96"><path d="M0 14Q0 2 12 2H400C470 4 524 38 552 74Q560 88 544 88H0Z" fill="#fff" /><path d="M0 54H534L546 68H0Z" fill="#23407a" /><path d="M0 78H552Q554 88 544 88H0Z" fill="#dbe5ec" /><path d="M424 18Q466 28 494 48H440Q424 48 422 34Z" fill="#17303a" /><path d="M24 18h34v22H24zM74 18h34v22H74zM124 18h34v22h-34zM174 18h34v22h-34zM224 18h34v22h-34z" fill="#4e8ca8" /><rect x="288" y="8" width="104" height="62" rx="16" fill="#fff0b8" stroke="#23407a" strokeWidth="5" /><svg x="291" y="11" width="98" height="56" viewBox="-49 -148 98 56"><image href={face} x="-46" y="-148" width="92" height="92" /></svg></svg></div>
      <ol>{REGIONS.map(([n, a, b], i) => <li key={n}><b>{n}</b><span>{i ? '' : 'Lessons '}{a} to {b}</span></li>)}</ol></section></header>
}

/** The front page: see the trip, build a sentence, write a kanji, then get on. */
export function Landing() {
  const { events } = useStore(), j = journey(events, getSetting('lastLesson', 0)), n = j.current || j.open[j.open.length - 1], due = dueNow(reviewList(events)).length
  const start = '#' + (j.current ? partLink(n, nextPart(n, events) ?? 'lesson') : 'route'), label = `${events.length ? 'Continue' : 'Start'} Lesson ${n}`
  const tickets = [
    { href: '#route', stub: teaching.length, name: 'Grammar', text: `Lessons 1 to ${teaching.length}, explained first` }, { href: '#kanji', stub: kanji.length, name: 'Kanji', text: 'Read, write and quiz' },
    { href: '#listening', stub: ALL_CLIPS.length, name: 'Listening', text: 'Real speakers, with questions' }, { href: '#mistakes', stub: due, name: 'Review', text: due ? 'Waiting for you now' : 'Nothing due now' }]
  return <div className="landing"><Japan start={regionOf(n)}><div className="acts"><a className="big-button" href={start}>{label}</a><a className="big-button plain" href="#today">Open the menu</a></div></Japan>
    <main><Board /><Write />
      <section className="board-train"><div className="wrap"><Figure mood="wave" alt="Tara, the tarsier conductor" /><div className="go-text"><h2>The train is waiting</h2><p>{j.done.size ? `${j.done.size} of ${stations.length} lessons done. ` : ''}It works offline, and your phone and laptop stay in sync.</p><a className="big-button" href={start}>{label}</a></div>
        <ul className="tickets">{tickets.map(t => <li key={t.name}><a href={t.href}><b className="num">{t.stub}</b><span><strong>{t.name}</strong><small>{t.text}</small></span></a></li>)}</ul></div></section></main></div>
}
