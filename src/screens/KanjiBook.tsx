import { useEffect, useRef, useState } from 'react'
import { kanji } from '../content'
import { shuffle } from '../lib/random'
import { reading } from '../lib/ruby'
import { getMeta, newId, record, setMeta, useStore } from '../lib/store'
import { checkStroke, type Point } from '../lib/strokes'
import type { Kanji } from '../lib/types'
import { Big, Chat, go, Ja, Me, Options, Scene, Tara, Them } from '../ui/parts'

const base = (text: string) => text.replace(/\{(.+?)\|.+?\}/g, '$1')
export function KanjiBook({ view }: { view: string }) {
  const [, name, mode] = view.split('-'), k = kanji[Number(name) - 1]
  if (name === 'quiz') return <Quiz />
  if (k && mode === 'write') return <Write key={k.id} k={k} />
  if (k) return <Learn k={k} />
  return <List />
}
const Head = ({ children }: { children: string }) => <Scene number={15} menu="kanji" small title={<h1>{children}</h1>} />
function List() {
  const { events } = useStore(), wrote = new Set(events.filter(e => e.type === 'kanji.drawn' && e.payload.level === 'memory' && e.payload.clean).map(e => e.itemId))
  return <div className="simple"><Head>Kanji notebook</Head><Chat turn="list" top><Tara>Tap a kanji to learn it and write it with your S Pen.</Tara>
    <div className="kanji-grid">{kanji.map(k => <a key={k.id} href={`#kanji-${kanji.indexOf(k) + 1}`} className={wrote.has(k.id) ? 'known' : ''}><b lang="ja">{k.char}</b><small>{k.meaning}{wrote.has(k.id) ? ', written' : ''}</small></a>)}</div></Chat>
    <div className="action"><Big onClick={() => go('kanji-quiz')}>Quiz the readings</Big></div></div>
}
function Drawing({ k, shown, className = '' }: { k: Kanji; shown: number; className?: string }) {
  return <svg viewBox="0 0 109 109" className={className} aria-hidden="true">{k.strokes.slice(0, shown).map((s, i) => <path key={i} d={s.d} />)}</svg>
}
function Learn({ k }: { k: Kanji }) {
  const [n, setN] = useState(k.strokes.length), at = kanji.indexOf(k), next = kanji[(at + 1) % kanji.length]
  useEffect(() => setN(k.strokes.length), [k])
  useEffect(() => { if (n >= k.strokes.length) return; const t = setTimeout(() => setN(n + 1), 550); return () => clearTimeout(t) }, [n, k])
  return <div className="simple"><Head>{`${k.meaning[0].toUpperCase()}${k.meaning.slice(1)}`}</Head><Chat turn={k.id} top>
    <div className="kanji-card"><button type="button" onClick={() => setN(0)} aria-label="Show the stroke order"><Drawing k={k} shown={n} /><small>{k.strokes.length} strokes. Tap to see the order.</small></button>
      <dl><div><dt>Kun</dt><dd lang="ja">{k.kun.join('、') || 'None here'}</dd></div><div><dt>On</dt><dd lang="ja">{k.on.join('、') || 'None here'}</dd></div></dl></div>
    <div className="rows">{k.words.map(w => <div key={w.id}><Ja>{w.text}</Ja><span>{w.english}</span></div>)}</div></Chat>
    <div className="action"><div className="pair"><Big plain onClick={() => go(`kanji-${kanji.indexOf(next) + 1}`)}>Next: {next.char}</Big><Big onClick={() => go(`kanji-${at + 1}-write`)}>Write it</Big></div></div></div>
}
type Level = 'trace' | 'hint' | 'memory'
const LEVELS: Record<Level, string> = { trace: 'Trace', hint: 'First stroke', memory: 'From memory' }
function Write({ k }: { k: Kanji }) {
  const [penOnly, setPenOnly] = useState(getMeta<boolean>('penSeen') ?? false), penSeen = (v: boolean) => { setPenOnly(v); void setMeta('penSeen', v) }  // only for this device
  const [level, setLevel] = useState<Level>('trace'), [done, setDone] = useState<Point[][]>([]), [line, setLine] = useState<Point[]>([]), [note, setNote] = useState(''), [slips, setSlips] = useState(0)
  const pad = useRef<SVGSVGElement>(null), active = useRef<number | null>(null), points = useRef<Point[]>([]), finished = done.length === k.strokes.length
  const reset = (l = level) => { setLevel(l); setDone([]); setLine([]); setNote(''); setSlips(0) }
  const place = (e: { clientX: number; clientY: number }): Point => { const r = pad.current!.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 109, (e.clientY - r.top) / r.height * 109] }
  const down = (e: React.PointerEvent) => {
    if (finished || active.current !== null || (e.pointerType === 'mouse' && e.button !== 0)) return
    if (e.pointerType === 'pen' && !penOnly) penSeen(true)
    if (e.pointerType === 'touch' && penOnly) return setNote('Finger drawing is off because you used the S Pen.')
    e.preventDefault(); active.current = e.pointerId; try { pad.current!.setPointerCapture(e.pointerId) } catch { /* pen left early */ } points.current = [place(e)]; setLine(points.current)
  }
  const move = (e: React.PointerEvent) => {
    if (e.pointerId !== active.current) return
    const list = e.nativeEvent.getCoalescedEvents?.() ?? []; points.current = [...points.current, ...(list.length ? list : [e.nativeEvent]).map(place)]; setLine(points.current)
  }
  const up = (e: React.PointerEvent) => {
    if (e.pointerId !== active.current) return
    active.current = null; setLine([]); const drawn = points.current; if (drawn.length < 2) return
    const result = checkStroke(drawn, k.strokes.map(s => s.points), done.length)
    if (result === 'good') {
      const now = [...done, drawn]; setDone(now); setNote('')
      if (now.length === k.strokes.length) { void record('kanji.drawn', k.id, { level, slips, clean: slips === 0 }); setNote(slips ? `Written, with ${slips} ${slips === 1 ? 'slip' : 'slips'}. Try once more.` : 'Ayos! Every stroke was right.') }
    } else { setSlips(slips + 1); setNote({ backwards: 'Right stroke, but start from the other end.', order: `That is a later stroke. Draw stroke ${done.length + 1} first.`, shape: 'Not quite. Watch where the stroke starts and ends.' }[result]) }
  }
  const cancel = () => { active.current = null; setLine([]) }
  const guide = level === 'trace' || (level === 'hint' && done.length === 0) || slips - done.length > 2, next = k.strokes[done.length], d = (l: Point[]) => 'M' + l.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L')
  const levels = Object.keys(LEVELS) as Level[], after = levels[levels.indexOf(level) + 1]
  return <div className="simple write"><Head>{`Write “${k.meaning}”`}</Head>
    <div className="steps">{levels.map(l => <button key={l} type="button" aria-current={l === level ? 'step' : undefined} onClick={() => reset(l)}>{LEVELS[l]}</button>)}</div>
    <main className="pad-area"><svg ref={pad} className="pad" viewBox="0 0 109 109" role="img" aria-label={`Writing area for ${k.meaning}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onContextMenu={e => e.preventDefault()}>
      <path className="grid" d="M54.5 0V109M0 54.5H109" />{level === 'trace' && k.strokes.map((s, i) => <path key={i} className="ghost" d={s.d} />)}
      {!finished && guide && next && <><path className="guide" d={next.d} /><circle className="start" cx={next.points[0][0]} cy={next.points[0][1]} r="3" /></>}
      {done.map((_, i) => <path key={i} className="ink" d={k.strokes[i].d} />)}{line.length > 1 && <path className="ink live" d={d(line)} />}</svg>
      <p role="status">{note || `Stroke ${Math.min(done.length + 1, k.strokes.length)} of ${k.strokes.length}`}</p>
      {penOnly && <button type="button" className="link" onClick={() => { penSeen(false); setNote('') }}>Allow finger drawing</button>}</main>
    <div className="action">{finished ? <div className="pair"><Big plain onClick={() => reset()}>Again</Big>{after && !slips ? <Big onClick={() => reset(after)}>{LEVELS[after]}</Big> : <Big onClick={() => go(`kanji-${(kanji.indexOf(k) + 1) % kanji.length + 1}`)}>Next kanji</Big>}</div>
      : <div className="pair"><Big plain disabled={!done.length} onClick={() => setDone(done.slice(0, -1))}>Undo</Big><Big plain disabled={!done.length} onClick={() => reset()}>Clear</Big></div>}</div></div>
}
function Quiz() {
  const all = kanji.flatMap(k => k.words), make = () => { const seed = newId(); return { seed, ids: shuffle(all, seed).slice(0, 10), i: 0, right: 0 } }
  const [q, setQ] = useState(make), [picked, setPicked] = useState<string | null>(null), w = q.ids[q.i]
  if (!w) return <div className="simple"><Head>Kanji quiz</Head><Chat turn="end"><Tara>{q.right} of {q.ids.length} right. Missed readings wait in Mistakes.</Tara></Chat><div className="action"><div className="pair"><Big plain onClick={() => go('kanji')}>Kanji list</Big><Big onClick={() => setQ(make())}>Another 10</Big></div></div></div>
  const others = shuffle(all.filter(x => reading(x.text) !== reading(w.text)), q.seed + w.id).filter((x, i, a) => a.findIndex(y => reading(y.text) === reading(x.text)) === i).slice(0, 3), right = picked === w.id
  return <div className="simple"><Head>Kanji quiz</Head><Chat turn={`${q.i}${picked}`}><p className="count">{q.i + 1} of {q.ids.length}</p><Them><span lang="ja" className="ja large">{base(w.text)}</span><small>How do you read it?</small></Them>
    {picked && <><Me><span lang="ja" className="ja">{reading(all.find(x => x.id === picked)!.text)}</span></Me><Tara live>{right ? 'Ayos! ' : 'Sayang! '}<Ja>{w.text}</Ja> means “{w.english}”.</Tara></>}</Chat>
    <div className="action">{picked ? <Big onClick={() => { setPicked(null); setQ({ ...q, i: q.i + 1, right: q.right + (right ? 1 : 0) }) }}>Next</Big>
      : <Options items={shuffle([w, ...others], q.seed + q.i).map(x => ({ key: x.id, node: <span lang="ja" className="ja">{reading(x.text)}</span> }))} picked={picked} right={w.id} onPick={x => { setPicked(x); void record('kanji.answered', w.id, { correct: x === w.id, choice: x }) }} />}</div></div>
}
