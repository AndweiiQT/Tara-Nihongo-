import { useMemo, useRef, useState } from 'react'
import { kanji } from '../content'
import { reading } from '../lib/ruby'
import { getMeta, record, setMeta } from '../lib/store'
import { judge, pointsOf, type Point, type Verdict } from '../lib/strokes'
import type { Kanji } from '../lib/types'
import { Big } from '../ui/parts'

const path = (l: Point[]) => 'M' + l.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')
const WHY = { backwards: 'goes the other way', order: 'comes later', shape: 'is not in the right place', missing: '', other: '' }
interface Box { ink: Point[][]; verdict: Verdict | null }
const empty = (): Box[] => Array.from({ length: 5 }, () => ({ ink: [], verdict: null }))

/** Five empty boxes: write the kanji from memory, five times. Nothing is shown until a box is finished. */
export function FiveTimes({ k, onNext, nextLabel }: { k: Kanji; onNext: () => void; nextLabel: string }) {
  const [boxes, setBoxes] = useState(empty), [last, setLast] = useState(0), [live, setLive] = useState<{ i: number; line: Point[] } | null>(null), [peek, setPeek] = useState(false), [slips, setSlips] = useState(0), [penOnly, setPenOnly] = useState(getMeta<boolean>('penSeen') ?? false), [hint, setHint] = useState('')
  const model = useMemo(() => k.strokes.map(pointsOf), [k]), others = useMemo(() => kanji.filter(o => o !== k && o.strokes.length === k.strokes.length).map(o => ({ char: o.char, lines: o.strokes.map(pointsOf) })), [k]), pen = useRef<number | null>(null), pts = useRef<Point[]>([]), timer = useRef(0), right = boxes.filter(b => b.verdict?.right).length, all = right === 5
  const place = (e: React.PointerEvent): Point => { const r = e.currentTarget.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 109, (e.clientY - r.top) / r.height * 109] }
  const change = (i: number, b: Box) => setBoxes(boxes.map((x, n) => n === i ? b : x))
  const finish = (i: number, ink: Point[][]) => {
    const verdict = judge(ink, model, others.map(o => o.lines)), now = boxes.map((x, n) => n === i ? { ink, verdict } : x); setBoxes(now); if (!verdict.right) setSlips(slips + 1)
    if (now.every(b => b.verdict?.right)) void record('kanji.drawn', k.id, { level: 'memory', slips, clean: true, times: 5 })
  }
  const down = (i: number) => (e: React.PointerEvent) => {
    if (pen.current !== null || boxes[i].verdict?.right || (e.pointerType === 'mouse' && e.button)) return
    if (e.pointerType === 'pen' && !penOnly) { setPenOnly(true); void setMeta('penSeen', true) }
    if (e.pointerType === 'touch' && penOnly) return setHint('pen')
    e.preventDefault(); setHint(''); setLast(i); if (boxes[i].verdict) return change(i, { ink: [], verdict: null })
    pen.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* left early */ } pts.current = [place(e)]; setLive({ i, line: pts.current })
  }
  const move = (e: React.PointerEvent) => { if (e.pointerId !== pen.current || !live) return; pts.current = [...pts.current, place(e)]; setLive({ i: live.i, line: pts.current }) }
  const up = (e: React.PointerEvent) => {
    if (e.pointerId !== pen.current || !live) return; const i = live.i; pen.current = null; setLive(null); if (pts.current.length < 2) return
    const ink = [...boxes[i].ink, pts.current]; if (ink.length === model.length) finish(i, ink); else change(i, { ink, verdict: null })
  }
  const show = () => { setPeek(true); clearTimeout(timer.current); timer.current = window.setTimeout(() => setPeek(false), 1600) }
  const b = boxes[last], v = b.verdict, open = b.ink.length > 0 && !v
  const note = hint ? 'Finger drawing is off because you used the S Pen.' : all ? slips ? `All five done, with ${slips} ${slips === 1 ? 'slip' : 'slips'}.` : 'Ayos! Five of five, with no slips.' : v && !v.right ? `Box ${last + 1}: ${v.why === 'missing' ? `you wrote ${b.ink.length} of ${k.strokes.length} strokes` : v.why === 'other' ? `this looks like ${others[v.as!].char}` : `stroke ${v.stroke} ${WHY[v.why!]}`}. Tap the box to try again.` : right ? `${right} of 5 right` : `Write it in any box. ${k.strokes.length} ${k.strokes.length === 1 ? 'stroke' : 'strokes'}.`
  return <><div className="five-ask"><p><b>From memory</b><span lang="ja">{k.words.slice(0, 2).map(w => reading(w.text)).join('、')}</span></p><button type="button" onClick={show} aria-label="Show the kanji for a moment">{peek ? <span lang="ja">{k.char}</span> : 'Peek'}</button></div>
    <main className="five"><div>{boxes.map((x, i) => <svg key={i} viewBox="0 0 109 109" role="img" aria-label={`Box ${i + 1}${x.verdict ? x.verdict.right ? ', right' : ', not right yet' : ''}`} className={`pad ${x.verdict ? x.verdict.right ? 'good' : 'bad' : ''} ${k.strokes.length > 11 ? 'dense' : ''}`} onPointerDown={down(i)} onPointerMove={move} onPointerUp={up} onPointerCancel={() => { pen.current = null; setLive(null) }} onContextMenu={e => e.preventDefault()}>
      <path className="grid" d="M54.5 0V109M0 54.5H109" />{x.verdict && !x.verdict.right && k.strokes.map((s, n) => <path key={n} className="guide" d={s.d} />)}{x.ink.map((l, n) => <path key={n} className="ink" d={path(l)} />)}{live?.i === i && live.line.length > 1 && <path className="ink live" d={path(live.line)} />}{x.verdict?.right && <g className="tick"><circle cx="95" cy="14" r="9" /><path d="M90.5 14l3.4 3.4L100 11" /></g>}</svg>)}</div></main>
    <p className="five-note" role="status">{note}{hint && <button type="button" className="link" onClick={() => { setPenOnly(false); setHint(''); void setMeta('penSeen', false) }}>Allow finger</button>}</p>
    <div className="action"><div className="pair">{all ? <><Big plain onClick={() => { setBoxes(empty()); setSlips(0); setLast(0) }}>Five more</Big><Big onClick={onNext}>{nextLabel}</Big></>
      : <><Big plain disabled={!open} onClick={() => change(last, { ink: b.ink.slice(0, -1), verdict: null })}>Undo stroke</Big><Big disabled={!open} onClick={() => finish(last, b.ink)}>Check box {last + 1}</Big></>}</div></div></>
}
